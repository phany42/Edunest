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
  await refused(null, 'select * from leaderboard()')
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

test('the leaderboard needs parent approval and never shows real names', async () => {
  await refused(RAVI, "select set_leaderboard_name('Tiger')")
  await as(ASHA, "select set_leaderboard_name('Peacock')")
  const rows = await as(RAVI, 'select * from leaderboard()')
  assert.deepEqual(rows.map((r) => [Number(r.place), r.name, r.is_me]), [[1, 'Peacock', false]])
  assert.equal((await as(ASHA, 'select * from leaderboard()'))[0].is_me, true)
  assert.equal((await as(STRANGER, 'select * from leaderboard()')).length, 0)
  await as(ASHA, "select set_leaderboard_name('')")
  assert.equal((await as(RAVI, 'select * from leaderboard()')).length, 0)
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

test('deleting an account removes everything about it', async () => {
  await as(ASHA, 'select delete_my_account()')
  for (const table of ['students', 'study_sessions', 'study_times', 'content_reports']) {
    const column = { students: 'id', study_sessions: 'student_id', study_times: 'student_id', content_reports: 'reporter_id' }[table]
    assert.equal((await db.query(`select * from ${table} where ${column} = '${ASHA}'`)).rows.length, 0)
  }
  assert.equal((await as(RAVI, 'select * from students')).length, 1)
})
