// Checks who can read and change what, using the real migrations in an in-memory Postgres.
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'

const migrations = new URL('../migrations/', import.meta.url)
const id = (n) => `00000000-0000-0000-0000-00000000000${n}`
const ASHA = id(1), RAVI = id(2), PARENT = id(3), STRANGER = id(4), ADMIN = id(5), UNCONFIRMED = id(6)
let db

/** Runs one statement as a signed-in user, or as an anonymous visitor when who is null. */
async function as(who, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [who ?? ''])
    await tx.exec(`set local role ${who ? 'authenticated' : 'anon'}`)
    return (await tx.query(sql, params)).rows
  })
}
const refused = (who, sql, params) => assert.rejects(as(who, sql, params), undefined, sql)

const addSession = (who, student, hoursAgo, minutes, outcome = 'COMPLETED') =>
  as(who, `insert into study_sessions (id, student_id, subject, started_at, planned_ms, studied_ms, outcome)
    values (gen_random_uuid(), $1, 'Maths', now() - $2 * interval '1 hour', 3600000, $3 * 60000, $4)`,
  [student, hoursAgo, minutes, outcome])

before(async () => {
  db = await PGlite.create({ extensions: { btree_gist } })
  await db.exec(`
    create schema extensions; create schema auth;
    create role anon; create role authenticated; create role service_role bypassrls;
    create table auth.users (id uuid primary key, email text, phone text, phone_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public, extensions to anon, authenticated, service_role;`)
  for (const file of readdirSync(migrations).sort()) await db.exec(readFileSync(new URL(file, migrations), 'utf8'))
  await db.exec(`
    insert into auth.users values
      ('${ASHA}', 'asha@example.com', null, null), ('${RAVI}', 'ravi@example.com', null, null),
      ('${PARENT}', null, '919876543210', now()), ('${STRANGER}', null, '919876500000', now()),
      ('${ADMIN}', 'admin@example.com', null, null), ('${UNCONFIRMED}', null, '919876543210', null);
    insert into profiles values ('${ADMIN}', 'admin', 'Admin');
    select create_student('${ASHA}', 'Asha Rao', 'Lakshmi Rao', '919876543210', 'Class 10', '');
    select create_student('${RAVI}', 'Ravi Kumar', 'Suresh Kumar', '919812345678', '', '');`)
})

test('visitors who are not signed in can read nothing', async () => {
  for (const table of ['profiles', 'students', 'resources', 'opportunities', 'study_sessions', 'parent_links', 'admin_audit_logs']) {
    await refused(null, `select * from ${table}`)
  }
  await refused(null, 'select * from ranks(null)')
})

test('account functions are only for the server', async () => {
  await refused(ASHA, "select email_for_user_code('EN00000000')")
  await refused(ASHA, `select create_student('${ASHA}', 'x', 'x', 'x', '', '')`)
  await refused(ASHA, "select allow_attempt('x', 1, '1 hour')")
})

test('a student gets a user ID and sees only their own record', async () => {
  const rows = await as(ASHA, 'select * from students')
  assert.equal(rows.length, 1)
  assert.match(rows[0].user_code, /^EN\d{8}$/)
  assert.equal((await as(ASHA, 'select * from profiles')).length, 1)
})

test('a student cannot change role, parent phone or user ID', async () => {
  await refused(ASHA, "update profiles set role = 'admin'")
  await refused(ASHA, "update students set parent_phone = '919999999999'")
  await refused(ASHA, 'update students set on_leaderboard = true')
  await refused(ASHA, `insert into profiles values ('${STRANGER}', 'admin', 'Me')`)
  await as(ASHA, "update students set class_level = 'Class 9'")
  assert.equal((await as(RAVI, 'select class_level from students'))[0].class_level, null)
})

test('study times are own only and cannot be changed', async () => {
  const add = (who, student, minutes, start = 'now()') =>
    as(who, `insert into study_times values (gen_random_uuid(), $1, ${start}, $2, true)`, [student, minutes])
  await add(ASHA, ASHA, 25)
  await assert.rejects(add(ASHA, RAVI, 25), 'for someone else')
  await assert.rejects(add(ASHA, ASHA, 14), 'too short')
  await assert.rejects(add(ASHA, ASHA, 181), 'too long')
  await assert.rejects(add(ASHA, ASHA, 25, "now() + interval '1 hour'"), 'in the future')
  await refused(ASHA, 'update study_times set ended_early = false')
  await refused(ASHA, 'delete from study_times')
  assert.equal((await as(ASHA, 'select * from study_times')).length, 1)
  assert.equal((await as(RAVI, 'select * from study_times')).length, 0)
  assert.equal((await as(PARENT, 'select * from study_times')).length, 0)
  await refused(null, 'select * from study_times')
})

test('study sessions: own only, no overlap, no future, no edits', async () => {
  await addSession(ASHA, ASHA, 5, 30)
  await refused(ASHA, `insert into study_sessions values (gen_random_uuid(), '${RAVI}', 'Maths', now() - interval '9 hours', 100, 100, 'COMPLETED')`)
  await assert.rejects(addSession(ASHA, ASHA, 4.8, 30), 'overlapping')
  await assert.rejects(addSession(ASHA, ASHA, -2, 30), 'in the future')
  await refused(ASHA, 'update study_sessions set studied_ms = 3600000')
  await refused(ASHA, 'delete from study_sessions')
  assert.equal((await as(RAVI, 'select * from study_sessions')).length, 0)
})

test('a parent sees a report only after approving, and only for their own child', async () => {
  let children = await as(PARENT, 'select * from my_children()')
  assert.deepEqual(children.map((c) => [c.name, c.approved, c.report]), [['Asha', false, null]])
  await refused(PARENT, 'select approve_child($1)', [RAVI])
  await as(PARENT, 'select approve_child($1)', [ASHA])
  children = await as(PARENT, 'select * from my_children()')
  assert.equal(children.length, 1)
  assert.equal(children[0].name, 'Asha Rao')
  assert.equal(Number(children[0].report.studied_ms), 30 * 60000)
  assert.equal(children[0].report.days.length, 7)
  assert.equal((await as(PARENT, 'select * from students')).length, 0)
  assert.equal((await as(PARENT, 'select * from study_sessions')).length, 0)
})

test('other phone numbers, and numbers not confirmed by OTP, see no children', async () => {
  assert.equal((await as(STRANGER, 'select * from my_children()')).length, 0)
  assert.equal((await as(UNCONFIRMED, 'select * from my_children()')).length, 0)
  await refused(STRANGER, 'select approve_child($1)', [ASHA])
  await refused(PARENT, 'select my_progress()')
})

test('a nickname needs parent approval', async () => {
  await refused(RAVI, "select set_leaderboard_name('Tiger')")
  await as(ASHA, "select set_leaderboard_name('Peacock')")
})

test('only admins manage content, drafts stay hidden and changes are logged', async () => {
  const draft = `insert into opportunities (kind, title, organisation, url, source_name, checked_on)
    values ('job', 'Draft job', 'Org', 'https://example.com', 'Org', current_date) returning id`
  await refused(ASHA, draft)
  await as(ADMIN, draft)
  assert.equal((await as(ASHA, "select * from opportunities where title = 'Draft job'")).length, 0)
  assert.ok((await as(ASHA, 'select * from opportunities')).length >= 3)
  assert.equal((await as(ASHA, "update opportunities set title = 'Hacked' returning id")).length, 0)
  assert.equal((await as(ASHA, 'delete from resources returning id')).length, 0)
  assert.equal((await as(ASHA, 'select * from admin_audit_logs')).length, 0)
  const log = await as(ADMIN, 'select * from admin_audit_logs')
  assert.deepEqual(log.map((l) => [l.action, l.table_name]), [['INSERT', 'opportunities']])
})

test('students can report content and only admins resolve it', async () => {
  const [resource] = await as(ASHA, 'select id from resources limit 1')
  await as(ASHA, "insert into content_reports (resource_id, reason) values ($1, 'Link is broken')", [resource.id])
  assert.equal((await as(RAVI, 'select * from content_reports')).length, 0)
  assert.equal((await as(ASHA, 'update content_reports set resolved = true returning id')).length, 0)
  assert.equal((await as(ADMIN, 'update content_reports set resolved = true returning id')).length, 1)
})

test('changing the parent phone removes the old parent', async () => {
  await refused(ASHA, "select admin_change_parent_phone($1, '919876500000')", [ASHA])
  await as(ADMIN, "select admin_change_parent_phone($1, '919876500000')", [ASHA])
  assert.equal((await as(PARENT, 'select * from my_children()')).length, 0)
  assert.equal((await as(STRANGER, 'select * from my_children()'))[0].approved, false)
})

test('attempts are limited', async () => {
  const tryOnce = async () => (await db.query("select allow_attempt('k', 2, '1 hour') as ok")).rows[0].ok
  assert.deepEqual([await tryOnce(), await tryOnce(), await tryOnce()], [true, true, false])
})

test('students see lessons and questions but never the answers before a try', async () => {
  const [lesson] = await as(RAVI, "select id from lessons where course_id = 'maths-10-quadratics' order by position limit 1")
  assert.equal((await as(RAVI, 'select * from questions')).length, 0)
  const questions = await as(RAVI, 'select * from lesson_questions($1)', [lesson.id])
  assert.equal(questions.length, 3)
  assert.deepEqual(Object.keys(questions[0]), ['id', 'prompt', 'options'])
  await refused(RAVI, `insert into quiz_attempts (student_id, lesson_id, score, total) values ('${RAVI}', '${lesson.id}', 3, 3)`)

  const keys = (await db.query('select id, answer from questions where lesson_id = $1', [lesson.id])).rows
  const answers = Object.fromEntries(keys.map((q, i) => [q.id, i === 0 ? (q.answer + 1) % 4 : q.answer]))
  const [{ submit_quiz: marked }] = await as(RAVI, 'select submit_quiz($1, $2)', [lesson.id, answers])
  assert.equal(marked.score, 2)
  assert.equal(marked.results.filter((r) => r.correct).length, 2)
  const [{ submit_quiz: blank }] = await as(RAVI, 'select submit_quiz($1, $2)', [lesson.id, {}])
  assert.equal(blank.score, 0)
  await refused(PARENT, 'select submit_quiz($1, $2)', [lesson.id, {}])

  await as(RAVI, `insert into completed_lessons (student_id, lesson_id) values ('${RAVI}', $1)`, [lesson.id])
  const [{ my_progress: report }] = await as(RAVI, 'select my_progress()')
  assert.equal(report.quiz_percent, 67, 'the best attempt counts')
  assert.equal(report.lessons_completed, 1)
  assert.deepEqual(report.courses, [{ title: 'Quadratic equations', done: 1, total: 3 }])
})

test('hidden courses and private notes stay private', async () => {
  await as(ADMIN, "update courses set published = false where id = 'computers-python'")
  assert.equal((await as(RAVI, "select * from lessons where course_id = 'computers-python'")).length, 0)
  assert.equal((await as(RAVI, "select * from lesson_questions('python-loops')")).length, 0)
  await as(RAVI, `insert into lesson_notes (student_id, lesson_id, body) values ('${RAVI}', 'ap-sum', 'Pair the ends')`)
  assert.equal((await as(ADMIN, 'select * from lesson_notes')).length, 0)
  assert.equal((await as(RAVI, "update courses set title = 'Mine' returning id")).length, 0)
})

test('only admins save lessons, and the quiz is replaced with the lesson', async () => {
  const lesson = { id: 'ap-new', course_id: 'maths-10-progressions', chapter: 'Extra', title: 'More practice', minutes: 5, video: null, notes: '', position: 9, published: true }
  const question = { prompt: 'What is 2 + 2?', options: ['3', '4'], answer: 1, why: 'Count on' }
  await refused(RAVI, 'select admin_save_lesson($1, $2)', [lesson, JSON.stringify([question])])
  await as(ADMIN, 'select admin_save_lesson($1, $2)', [lesson, JSON.stringify([question, question])])
  await as(ADMIN, 'select admin_save_lesson($1, $2)', [{ ...lesson, title: 'Even more' }, JSON.stringify([question])])
  assert.equal((await as(RAVI, "select * from lesson_questions('ap-new')")).length, 1)
  assert.equal((await as(RAVI, "select title from lessons where id = 'ap-new'"))[0].title, 'Even more')
})

const CLASS9 = id(7), QUIET = id(8)
const finish = (who, lesson) => as(who, `insert into completed_lessons (student_id, lesson_id) values ('${who}', $1)`, [lesson])
const start = async (who, kind, subject = null) => (await as(who, 'select start_round($1, $2) as r', [kind, subject]))[0].r
const mark = async (who, round, answers) => (await as(who, 'select finish_round($1, $2) as r', [round, answers]))[0].r
/** The right answer to every item in a round. */
const key = async (round) =>
  Object.fromEntries((await db.query(
    `select id::text, answer::text as answer from questions where id = any($1::uuid[])
     union all select id::text, term from terms where id = any($1::uuid[])`, [round.items.map((i) => i.id)])).rows.map((r) => [r.id, r.answer]))
const wrong = (answers) => Object.fromEntries(Object.keys(answers).map((k) => [k, '9']))

test('a round holds only questions from finished lessons', async () => {
  await db.exec(`
    insert into auth.users values ('${CLASS9}', 'c9@example.com'), ('${QUIET}', 'quiet@example.com');
    select create_student('${CLASS9}', 'Class Nine', 'Parent', '919812345670', 'Class 9', '');
    select create_student('${QUIET}', 'Quiet One', 'Parent', '919812345671', 'Class 10', '');
    delete from completed_lessons; delete from play_answers;`)
  assert.equal(await start(QUIET, 'quiz'), null)
  for (const lesson of ['quadratics-what', 'quadratics-factorise', 'newton-first', 'ap-sum', 'ap-nth-term']) await finish(QUIET, lesson)
  const quiz = await start(QUIET, 'quiz')
  assert.equal(quiz.items.length, 10)
  assert.deepEqual(Object.keys(quiz.items[0]).sort(), ['id', 'options', 'prompt'])
  const lessons = (await db.query('select distinct lesson_id from questions where id = any($1::uuid[])', [quiz.items.map((i) => i.id)])).rows
  assert.ok(lessons.every((l) => /quadratics-(what|factorise)|newton-first|ap-/.test(l.lesson_id)))
  assert.equal((await start(QUIET, 'quiz', 'Physics')).items.length, 3)
  assert.equal(await start(QUIET, 'quiz', 'Biology'), null)

  const words = await start(QUIET, 'words', 'Physics')
  assert.deepEqual(Object.keys(words.items[0]).sort(), ['id', 'letters', 'prompt'])
  const answers = await key(words)
  for (const item of words.items) {
    assert.notEqual(item.letters.toLowerCase(), answers[item.id])
    assert.equal([...item.letters.toLowerCase()].sort().join(''), [...answers[item.id]].sort().join(''))
  }
  assert.equal((await as(QUIET, 'select * from terms')).length, 0)
  await refused(PARENT, "select start_round('quiz', null)")
  await refused(QUIET, "select start_round('other', null)")
})

test('a round is marked once, and only by its owner', async () => {
  const round = await start(QUIET, 'words', 'Physics')
  const answers = await key(round)
  await refused(RAVI, 'select finish_round($1, $2)', [round.id, answers])
  const spelled = Object.fromEntries(Object.entries(answers).map(([k, v]) => [k, ` ${v.toUpperCase()} `]))
  const result = await mark(QUIET, round.id, spelled)
  assert.equal(result.right, round.items.length)
  assert.equal(result.points, 5 * round.items.length)
  assert.equal(result.results[0].correct, true)
  await refused(QUIET, 'select finish_round($1, $2)', [round.id, answers])
  await refused(QUIET, `insert into play_answers (student_id, item_id, item, subject, correct) values ('${QUIET}', gen_random_uuid(), 'question', 'Maths', true)`)
  assert.equal((await as(RAVI, 'select * from play_rounds')).length, 0)
  assert.equal((await as(RAVI, 'select * from play_answers')).length, 0)
})

test('lesson quizzes count too', async () => {
  await as(QUIET, "select submit_quiz('electricity-ohm', '{}')")
  const rows = (await db.query("select * from play_answers where item = 'question'")).rows
  assert.equal(rows.length, 3)
  assert.deepEqual([rows[0].subject, rows[0].class_level, rows[0].correct], ['Physics', 'Class 10', false])
})

test('mistakes are questions whose latest answer was wrong', async () => {
  const round = await start(QUIET, 'mistakes')
  assert.equal(round.items.length, 3)
  const result = await mark(QUIET, round.id, await key(round))
  assert.equal(result.right, 3)
  assert.equal(result.points, 0, 'the first answer that day was wrong')
  assert.equal(await start(QUIET, 'mistakes'), null)
})

const points = async (who, subject = null) => (await as(who, 'select * from ranks($1)', [subject])).find((r) => r.is_me)?.points ?? 0
const answered = (who, item, correct, when, { kind = 'question', subject = 'Maths', level = 'Class 10' } = {}) =>
  db.query(`insert into play_answers (student_id, item_id, item, subject, class_level, correct, at) values ($1, $2, $3, $4, $5, $6, ${when})`,
    [who, id(item), kind, subject, level, correct])

test('points count a first right answer once a week', async () => {
  await db.exec('delete from play_answers')
  const morning = "date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'"
  await answered(QUIET, 1, false, morning)
  await answered(QUIET, 1, true, `${morning} + interval '1 second'`)
  assert.equal(Number(await points(QUIET)), 0)
  await answered(QUIET, 2, true, `${morning} - interval '1 day'`)
  assert.equal(Number(await points(QUIET)), 10)
  await answered(QUIET, 2, true, morning)
  assert.equal(Number(await points(QUIET)), 10)
  await answered(QUIET, 3, true, morning, { kind: 'term', subject: 'Physics' })
  assert.equal(Number(await points(QUIET)), 15)
  assert.equal(Number(await points(QUIET, 'Physics')), 5)
  await answered(QUIET, 4, true, `${morning} - interval '8 days'`)
  assert.equal(Number(await points(QUIET)), 15)
})

test('ranks compare the same class', async () => {
  await db.exec(`delete from play_answers; update students set class_level = 'Class 10' where id in ('${ASHA}', '${RAVI}')`)
  await answered(QUIET, 1, true, 'now()')
  await answered(RAVI, 1, true, 'now()')
  await answered(RAVI, 2, true, 'now()', { subject: 'Physics' })
  await answered(ASHA, 1, true, 'now()')
  await answered(CLASS9, 1, true, 'now()', { level: 'Class 9' })
  const [mine] = await as(QUIET, 'select * from my_rank()')
  assert.deepEqual([Number(mine.place), Number(mine.of_students), Number(mine.points)], [2, 3, 10], 'equal points share a place')
  assert.deepEqual((await as(ASHA, 'select * from my_rank()')).map((r) => Number(r.place)), [2])
  assert.equal(Number((await as(CLASS9, 'select * from my_rank()'))[0].of_students), 1)
  // Points stay in the class where they were earned.
  await as(RAVI, "update students set class_level = 'Class 9'")
  assert.equal((await as(RAVI, 'select * from my_rank()')).length, 0)
  assert.equal(Number((await as(QUIET, 'select * from my_rank()'))[0].place), 2)
  await as(RAVI, "update students set class_level = 'Class 10'")
})

test('ranks hide real names and students without approval', async () => {
  const rows = await as(QUIET, 'select * from ranks(null)')
  assert.deepEqual(rows.map((r) => [Number(r.place), r.name, r.is_me]), [[2, '', true]], 'nobody else has joined')
  await db.exec(`insert into parent_links (parent_id, student_id) values ('${PARENT}', '${RAVI}')`)
  await as(RAVI, "select set_leaderboard_name('Tiger')")
  assert.deepEqual((await as(QUIET, 'select * from ranks(null)')).map((r) => r.name), ['Tiger', ''])
  await db.exec(`delete from parent_links where student_id = '${RAVI}'`)
  assert.deepEqual((await as(QUIET, 'select * from ranks(null)')).map((r) => r.name), [''])
  await refused(PARENT, 'select * from ranks(null)')
  await refused(null, 'select * from my_rank()')
})

test('the report shows a streak and subjects to strengthen', async () => {
  await db.exec(`delete from study_sessions where student_id = '${QUIET}'`)
  const report = async () => (await as(QUIET, 'select my_progress() as r'))[0].r
  assert.equal((await report()).streak, 0)
  for (const [days, minutes] of [[1, 12], [2, 15], [3, 5], [4, 30]]) await addSession(QUIET, QUIET, days * 24, minutes)
  assert.equal((await report()).streak, 2, 'five minutes is not a study day')
  await db.exec('delete from play_answers')
  for (let i = 1; i <= 5; i++) await answered(QUIET, i, i <= 2, 'now()', { subject: 'Physics' })
  for (let i = 1; i <= 4; i++) await answered(QUIET, i, false, 'now()', { subject: 'Biology' })
  for (let i = 1; i <= 5; i++) await answered(QUIET, i, i > 1, 'now()')
  assert.deepEqual((await report()).strengthen, [{ subject: 'Physics', percent: 40 }])
})

test('career answers never leave before marking, and one result is kept', async () => {
  const questions = (await as(QUIET, 'select career_questions() as q'))[0].q
  assert.equal(questions.length, 36)
  assert.deepEqual(Object.keys(questions[0]).sort(), ['id', 'options', 'prompt', 'subject'])
  assert.equal(questions[0].subject, 'Maths')
  assert.equal((await as(QUIET, 'select * from career_questions')).length, 0)
  assert.equal((await as(ADMIN, 'select * from career_questions')).length, 36)

  const key = (await db.query("select id, answer from career_questions where subject = 'Maths' order by position")).rows
  const finish = (answers, likes) => as(QUIET, 'select finish_career_exam($1, $2) as marks', [JSON.stringify(answers), likes])
  const four = Object.fromEntries(key.slice(0, 4).map((q) => [q.id, q.answer]))
  const [{ marks }] = await finish(four, ['MPC', 'MPC'])
  assert.deepEqual(marks, { Maths: 67, Physics: 0, Chemistry: 0, Biology: 0, Commerce: 0, Social: 0 })
  await finish({}, [])
  const kept = await as(QUIET, 'select marks, likes from career_results')
  assert.deepEqual(kept.map((r) => [r.marks.Maths, r.likes]), [[0, []]], 'the new exam replaces the old one')
  await assert.rejects(finish({}, ['Magic']), 'an unknown stream')
  await refused(QUIET, "update career_results set marks = '{}'")
  assert.equal((await as(RAVI, 'select * from career_results')).length, 0)
  await refused(PARENT, 'select career_questions()')
  await refused(null, 'select career_questions()')
})

test('students read published colleges only, admins manage them and changes are logged', async () => {
  const shown = await as(QUIET, 'select * from colleges')
  assert.ok(shown.length >= 10)
  const [{ id: made }] = await as(ADMIN, `insert into colleges (title, city, state, courses, streams, url, source_name, checked_on)
    values ('Draft college', 'Guntur', 'Andhra Pradesh', '{B.A.}', '{CEC}', 'https://example.com', 'Example', '2026-12-26') returning id`)
  assert.equal((await as(QUIET, 'select * from colleges')).length, shown.length)
  assert.equal((await as(ADMIN, 'select * from colleges')).length, shown.length + 1)
  await assert.rejects(as(ADMIN, `update colleges set streams = '{Magic}' where id = $1`, [made]), 'an unknown stream')
  assert.equal((await as(QUIET, "update colleges set title = 'Hacked' returning id")).length, 0)
  await as(ADMIN, 'delete from colleges where id = $1', [made])
  const log = await as(ADMIN, "select action from admin_audit_logs where table_name = 'colleges' order by id")
  assert.deepEqual(log.map((l) => l.action), ['INSERT', 'DELETE'])
  await refused(null, 'select * from colleges')
})

test('openings say where they are for, and every link is safe', async () => {
  const rows = await as(QUIET, 'select * from opportunities')
  assert.ok(rows.filter((r) => r.kind === 'scholarship').length >= 8)
  assert.ok(rows.every((r) => r.region && r.published_on && r.url.startsWith('https://')))
  await assert.rejects(as(ADMIN, "update opportunities set sector = 'secret'"), 'an unknown sector')
})

test("today's report counts one Indian day", async () => {
  await db.exec(`delete from study_sessions where student_id = '${QUIET}'; delete from play_answers; delete from study_times where student_id = '${QUIET}';
    delete from completed_lessons where student_id = '${QUIET}'`)
  const at = (time) => `(((now() at time zone 'Asia/Kolkata')::date - 3) + time '${time}') at time zone 'Asia/Kolkata'`
  const session = (start, minutes) => db.exec(`insert into study_sessions (id, student_id, subject, started_at, planned_ms, studied_ms, outcome, times_left)
    values (gen_random_uuid(), '${QUIET}', 'Maths', ${start}, 600000, ${minutes} * 60000, 'COMPLETED', 1)`)
  await session(`${at('00:10')}`, 7)
  await session(`${at('00:10')} - interval '20 minutes'`, 5)
  await db.exec(`insert into completed_lessons (student_id, lesson_id, completed_at) values ('${QUIET}', 'newton-first', ${at('09:00')});
    insert into study_times values (gen_random_uuid(), '${QUIET}', ${at('09:00')}, 25, true)`)
  await answered(QUIET, 1, true, at('09:00'))
  await answered(QUIET, 2, false, at('09:00'))
  const day = async (ago) => (await db.query(`select private.day_report('${QUIET}', (now() at time zone 'Asia/Kolkata')::date - ${ago}) as r`)).rows[0].r
  const title = (await db.query("select title from lessons where id = 'newton-first'")).rows[0].title
  assert.deepEqual(await day(3), { studied_ms: 420000, lessons: [title], right: 1, answered: 2, ended_early: 1, times_left: 1 })
  assert.deepEqual(await day(4), { studied_ms: 300000, lessons: [], right: 0, answered: 0, ended_early: 0, times_left: 1 })
  const [{ r }] = await as(QUIET, 'select my_progress() as r')
  assert.deepEqual(r.today, { studied_ms: 0, lessons: [], right: 0, answered: 0, ended_early: 0, times_left: 0 })
  await refused(QUIET, `select private.day_report('${RAVI}', current_date)`)
})

test('a profile and applications are read by their student only', async () => {
  const [{ id: opening }] = await as(QUIET, 'select id from opportunities limit 1')
  await as(QUIET, "insert into student_cvs (student_id, headline) values ($1, 'B.Sc. student')", [QUIET])
  await as(QUIET, "insert into applications (student_id, opportunity_id, status) values ($1, $2, 'applied')", [QUIET, opening])
  await as(QUIET, "update applications set status = 'interview'")
  await assert.rejects(as(QUIET, "update applications set status = 'winning'"), 'an unknown status')
  await refused(RAVI, "insert into student_cvs (student_id, headline) values ($1, 'x')", [QUIET])
  await db.exec(`insert into parent_links (parent_id, student_id) values ('${PARENT}', '${QUIET}')`)
  for (const table of ['student_cvs', 'applications']) {
    assert.equal((await as(QUIET, `select * from ${table}`)).length, 1)
    for (const other of [RAVI, PARENT, ADMIN]) assert.equal((await as(other, `select * from ${table}`)).length, 0)
    await refused(null, `select * from ${table}`)
  }
  await db.exec(`delete from parent_links where student_id = '${QUIET}'`)
})

test('phrases are saved with a lesson, and a course nobody has read yet stays hidden', async () => {
  const [{ phrases }] = await as(RAVI, "select phrases from lessons where id = 'spoken-english-meeting'")
  assert.equal(phrases.length, 8)
  assert.deepEqual(Object.keys(phrases[0]).sort(), ['lang', 'means', 'say'])
  assert.equal((await as(RAVI, "select id from courses where id = 'spoken-telugu-daily'")).length, 0)
  assert.equal((await as(RAVI, "select id from lessons where course_id = 'spoken-telugu-daily'")).length, 0)
  assert.equal((await as(ADMIN, "select id from lessons where course_id = 'spoken-telugu-daily'")).length, 4)
  const lesson = { id: 'phrases-new', course_id: 'spoken-english-daily', chapter: 'Extra', title: 'More', minutes: 5, video: null, notes: '', position: 9, published: true }
  const saved = async () => (await as(RAVI, "select phrases from lessons where id = 'phrases-new'"))[0].phrases
  await as(ADMIN, "select admin_save_lesson($1, '[]')", [{ ...lesson, phrases: [phrases[0]] }])
  assert.deepEqual(await saved(), [phrases[0]])
  await as(ADMIN, "select admin_save_lesson($1, '[]')", [lesson])
  assert.deepEqual(await saved(), [phrases[0]], 'kept when none are sent')
  await as(ADMIN, "select admin_save_lesson($1, '[]')", [{ ...lesson, phrases: [] }])
  assert.deepEqual(await saved(), [])
})

const asServer = async (sql, params = []) => db.transaction(async (tx) => {
  await tx.exec('set local role service_role')
  return (await tx.query(sql, params)).rows
})

test("each approved child's parent gets one mail a day, at the parent's own address", async () => {
  const take = () => asServer('select * from take_report_mails()')
  await db.exec(`insert into parent_links (parent_id, student_id) values ('${PARENT}', '${QUIET}') on conflict do nothing`)
  assert.deepEqual(await take(), [], 'nobody gave an address')
  await refused(QUIET, "insert into parent_contacts (parent_id, email) values ($1, 'x@example.com')", [QUIET])
  await refused(PARENT, "insert into parent_contacts (parent_id, email) values ($1, 'not an address')", [PARENT])
  await as(PARENT, "insert into parent_contacts (parent_id, email) values ($1, 'home@example.com')", [PARENT])
  assert.equal((await as(ADMIN, 'select * from parent_contacts')).length, 0)

  const children = (await db.query(`select student_id from parent_links where parent_id = '${PARENT}'`)).rows.length
  const mails = await take()
  assert.equal(mails.length, children)
  assert.ok(mails.every((m) => m.email === 'home@example.com' && 'studied_ms' in m.report))
  assert.deepEqual(await take(), [], 'only once a day')

  // One that failed is given back, and comes again on the next run.
  await asServer('delete from report_deliveries where student_id = $1', [QUIET])
  assert.deepEqual((await take()).map((m) => m.student_id), [QUIET])
  for (const who of [PARENT, QUIET, ADMIN, null]) {
    await refused(who, 'select * from take_report_mails()')
    await refused(who, 'select * from report_deliveries')
  }
  await as(PARENT, 'delete from parent_contacts')
  await db.exec('delete from report_deliveries')
  assert.deepEqual(await take(), [], 'without an address it stops')
  await db.exec(`delete from parent_links where student_id = '${QUIET}'`)
})

test('EduNest applies only where the employer agreed, for adults who switched it on', async () => {
  const take = () => asServer('select * from take_auto_applications()')
  const switchOn = (adult = true) => as(QUIET, 'select set_auto_apply(true, $1)', [adult])
  const add = async (title, more = {}) => {
    const row = { kind: 'internship', email: 'jobs@example.com', agreed: '2026-12-01', stages: [], published: true, deadline: null, ...more }
    return (await db.query(`insert into opportunities (kind, title, organisation, url, source_name, checked_on, published, stages, apply_email, employer_agreed_on, deadline)
      values ($1, $2, 'Example', 'https://example.com', 'Example', '2026-12-26', $3, $4, $5, $6, $7) returning id`,
    [row.kind, title, row.published, row.stages, row.email, row.agreed, row.deadline])).rows[0].id
  }
  await assert.rejects(add('An address without a yes', { agreed: null }))
  await assert.rejects(add('A yes without an address', { email: null }))
  await assert.rejects(add('Not an internship', { kind: 'job' }))

  await db.exec(`delete from applications where student_id = '${QUIET}'; update student_cvs set headline = '' where student_id = '${QUIET}';
    update students set class_level = 'Class 10' where id = '${QUIET}'`)
  await assert.rejects(switchOn(), /College and Job exams/)
  await as(QUIET, "update students set class_level = 'College'")
  await assert.rejects(switchOn(), /profile first/)
  await as(QUIET, "update student_cvs set headline = 'B.Sc. student'")
  await assert.rejects(switchOn(false), /18 or older/)
  await refused(QUIET, 'update students set auto_apply = true')

  const good = await add('For a degree', { stages: ['Degree'] })
  await add('For graduates', { stages: ['Graduate'] })
  await add('Hidden', { published: false })
  await add('Too late', { deadline: '2026-01-01' })
  await add('Nobody agreed', { email: null, agreed: null })
  assert.deepEqual(await take(), [], 'not before the student switches it on')
  await switchOn()
  const [first, ...rest] = await take()
  assert.deepEqual(rest, [])
  assert.equal(first.opportunity_id, good)
  assert.equal(first.cv.headline, 'B.Sc. student')
  assert.equal(first.apply_email, 'jobs@example.com')
  assert.deepEqual(await take(), [], 'never twice, even when the student removes the application')

  for (let i = 0; i < 6; i++) await add(`More ${i}`)
  assert.equal((await take()).length, 4, 'five in one day')
  await db.exec("update auto_applications set sent_on = sent_on - 1")
  assert.equal((await take()).length, 2, 'the others on the next day')
  await add('After switching off')
  await as(QUIET, 'select set_auto_apply(false, false)')
  assert.deepEqual(await take(), [])
  await switchOn()
  await as(QUIET, "update students set class_level = 'Class 10'")
  assert.deepEqual(await take(), [], 'a school class never')
  for (const who of [QUIET, ADMIN, null]) await refused(who, 'select * from take_auto_applications()')
  await db.exec("delete from opportunities where organisation = 'Example'")
})

test('deleting an account removes everything about it', async () => {
  await as(ASHA, 'select delete_my_account()')
  for (const table of ['students', 'study_sessions', 'study_times', 'content_reports']) {
    const column = { students: 'id', study_sessions: 'student_id', study_times: 'student_id', content_reports: 'reporter_id' }[table]
    assert.equal((await db.query(`select * from ${table} where ${column} = '${ASHA}'`)).rows.length, 0)
  }
  assert.equal((await as(RAVI, 'select * from students')).length, 1)
})
