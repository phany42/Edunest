# Four domains and study mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. phany asked for superpowers:executing-plans.

**Goal:** Turn EduNest into a four-domain learning app whose study mode keeps the phone for learning only, with class rankings, career guidance and a daily parent report.

**Architecture:** One React site, also packed inside the Android app, talks to a `Platform` interface with two versions: `practice.ts` (this device only) and `remote.ts` (Supabase). Study mode is a site-wide state in React. The Android app enforces it through the `EduNestPhone` bridge. Rules worth testing alone live in the plain Kotlin module `focus` and in small TypeScript files.

**Tech Stack:** React 19, TypeScript, Vite, Playwright, Kotlin, Jetpack Compose, Android WebView, Supabase (Postgres, Edge Functions), PGlite for database tests.

**Spec:** `docs/superpowers/specs/2026-12-26-four-domains-design.md`

## Global Constraints

- Never use the Supabase account that is connected to Claude. Test only with PGlite and the temporary Supabase in `platform.yml`.
- Every feature works in both `practice.ts` and `remote.ts`. New tables have row level security, explicit grants and a test in `supabase/tests/access.test.mjs`. Never edit an existing migration. The one exception is the generated `20261226090100_starting_courses.sql`: `npm run content` may rewrite it while no real database exists. Once phany's project is live, new content needs a new migration.
- Study time: at least 15 minutes, never over 180 including extensions. The lock ends on restart.
- Phone and Settings are never locked. Ending early is always possible.
- Days follow `Asia/Kolkata`.
- minSdk 26. Pages must fit a 360 pixel wide screen and WebView 100.
- Visible name stays "EduNest". Copy is short, plain English, in the style of the existing pages.
- Parents see reports only. Other students see nicknames only, and only of students a parent approved.
- Never publish a college, exam, scholarship, job or video that was not opened on its official page that day.
- `./gradlew` cannot run where dl.google.com is blocked. Then push and read the result in GitHub Actions.
- Emulator tests: read the screen through `Phone.sees` (it clears Android's stale copy), wait 2 seconds before starting a lock, and expect the API 29 image's WebView to be too old for lesson pages.
- Commit after each task. A phase ships alone: all tests pass before the next begins.

## Review Focus

1. A student with no finished lessons opens Quiz and puzzles: a link to a first lesson, not an empty round. Task 7.
2. The app is closed or the phone restarts during study mode: apps unlock, and the next opening is not still "studying". Tasks 1, 4.
3. The phone's clock is changed during study mode: the end time does not move. Tasks 1, 4.
4. A student has no class yet: home, ranking and Study still open and ask for the class. Tasks 5, 8.
5. A caller hides their number, or a job's deadline passed since it was saved: the call is held, the job is not in the popup. Tasks 2, 11.

## Files

| Path | Responsibility |
| --- | --- |
| `focus/.../FocusSession.kt`, `LockRules.kt`, `CallRules.kt` | How long, which apps, which calls |
| `app/.../focus/CallScreen.kt`, `ui/CallersScreen.kt`, `web/Unlock.kt`, `web/Speaker.kt`, `focus/Reminder.kt` | One phone ability each |
| `web/src/study/StudyMode.tsx` | Study mode state, start page, top bar, summary |
| `web/src/pages/{Home,Study,Skills,Play,Career,Profile,Progress}.tsx` | One page each, split out of `Student.tsx` |
| `web/src/career/{suggest,paths,letter}.ts` | Stream suggestion, path facts, application letter |
| `web/src/platform/practice/*.ts` | Practice versions of play and career, so `practice.ts` stays readable |
| `supabase/migrations/20261227*.sql` | One file per task that needs tables |

---

# Phase 1: Study mode

### Task 1: The lock lasts for a chosen time and covers everything

**Files:**
- Modify: `focus/src/main/kotlin/com/edunest/focus/FocusSession.kt`, `LockRules.kt` and their tests
- Modify: `app/src/main/kotlin/com/edunest/app/focus/{FocusController,OverlayAppLock,LockScreen,ManagedAppLock,SessionNotifications}.kt`, `ui/AppsScreen.kt`, `MainActivity.kt`, `res/values/strings.xml`
- Test: `StudentPhoneTest.kt`, `SchoolPhoneTest.kt`

**Interfaces:**
- Produces: `FocusSession(lockedApps, startedElapsed, bootCount, plannedMs: Long = MAX_MS)` (the `subject` field goes), `leftMs(elapsed: Long): Long`, `extendedBy(ms: Long): FocusSession`. `FocusController.start(minutes: Int)`, `extend(minutes: Int)`, `leftMs(): Long` (0 when off), `stop()`. `LockRules.isDistraction(app: InstalledApp): Boolean`. `LockRules.isLocked` and `appsToLock` keep their signatures.

- [ ] **Step 1: Write the failing tests**

```kotlin
// FocusSessionTest
private val half = FocusSession(emptySet(), startedElapsed = 5_000, bootCount = 7, plannedMs = 30 * 60_000L)
@Test fun `ends at the chosen time`() {
    assertFalse(half.isOver(5_000 + 30 * 60_000L - 1, 7))
    assertTrue(half.isOver(5_000 + 30 * 60_000L, 7))
    assertEquals(60_000L, half.leftMs(5_000 + 29 * 60_000L))
    assertEquals(0L, half.leftMs(5_000 + 31 * 60_000L))
}
@Test fun `cannot be extended past the limit`() =
    assertEquals(FocusSession.MAX_MS, half.extendedBy(FocusSession.MAX_MS).plannedMs)

// LockRulesTest
@Test fun `everything locks except essentials`() =
    assertEquals(installed.map { it.packageName }.toSet() - phone.packageName, lock())
@Test fun `a student can allow a useful app but not a distraction`() {
    val choices = mapOf(browser.packageName to false, instagram.packageName to false, game.packageName to false)
    assertEquals(setOf(instagram.packageName, game.packageName, youtube.packageName), lock(choices))
}
```

Remove the two old tests these replace (`locks social apps, games and the YouTube app`, `student can add or remove apps`).

- [ ] **Step 2: Run** `./gradlew :focus:test`. Expected: compile error on `plannedMs`.
- [ ] **Step 3: Implement both rules.** An app is allowed only if `choices[package] == false` and it is not a distraction (social, game or in `KNOWN_DISTRACTIONS`). A saved session from an older version must still load.
- [ ] **Step 4: Run** `./gradlew :focus:test`. Expected: PASS.
- [ ] **Step 5: Write the failing emulator tests.** In `StudentPhoneTest`: `theHomeScreenIsCovered` (start 30 minutes, press home, see "Study time is on", tap "Back to studying", see EduNest), `holdingEndsStudyTime` (press home, hold "Hold to end study time" for 3.5 seconds, `leftMs()` is 0 and the social app opens), `aShortTapDoesNotEndIt`. In `SchoolPhoneTest`: `theTabletStaysInEduNest` (start, press home, EduNest is still in front, `ActivityManager.lockTaskModeState == LOCK_TASK_MODE_LOCKED`; stop, state is `LOCK_TASK_MODE_NONE`). Change existing tests to `start(30)`.
- [ ] **Step 6: Implement.**
  - `OverlayAppLock.check` covers the home screen too. The cover is titled "Study time is on" with the minutes left. Buttons: "Back to studying" and "Hold to end study time" (3 seconds, then `stop()` and open EduNest). The old "Go to home screen" button goes.
  - The alarm and `isOver` use `plannedMs`. `extend` saves the session again and moves the alarm.
  - `ManagedAppLock.start` also calls `setLockTaskPackages` with EduNest, the default phone app and allowed apps, and on API 28+ `setLockTaskFeatures(LOCK_TASK_FEATURE_GLOBAL_ACTIONS)`. `MainActivity` calls `startLockTask()` when a session starts and `isLockTaskPermitted` is true, and `stopLockTask()` when it ends. Never call it otherwise, because that would only pin the screen.
  - Until Task 4 changes the bridge, `startLearning` calls `start(180)` and `stopLearning` calls `stop()`, so lessons keep working.
  - `AppsScreen` is now "Apps you may use while studying", all off, and lists no distractions.
- [ ] **Step 7: Push and read the Android workflow.** Expected: both emulators pass.
- [ ] **Step 8: Commit** `"Lock everything for a chosen study time"`

### Task 2: Only listed numbers get through

**Files:**
- Create: `focus/src/main/kotlin/com/edunest/focus/CallRules.kt`, `focus/src/test/kotlin/com/edunest/focus/CallRulesTest.kt`, `app/.../focus/CallScreen.kt`, `app/.../ui/CallersScreen.kt`, `app/src/androidTest/kotlin/com/edunest/app/CallsTest.kt`
- Modify: `FocusStore.kt`, `FocusController.kt`, `Permissions.kt`, `SessionNotifications.kt`, `AndroidManifest.xml`, `strings.xml`, `scripts/emulator-test.sh`

**Interfaces:**
- Consumes: `FocusController.leftMs()`.
- Produces: `data class HeldCall(val number: String, val atMs: Long)`, `enum class CallAction { SHOW, HOLD }`, `CallRules.decide(number: String?, listed: Set<String>, held: List<HeldCall>, nowMs: Long): CallAction`, `CallRules.key(number: String): String`. `FocusStore.callers: Map<String, String>` (number to name, at most 10), `FocusStore.heldCalls: List<HeldCall>`. `PhoneScreens.chooseCallers()`.

- [ ] **Step 1: Write the failing test**

```kotlin
class CallRulesTest {
    private val mother = "+91 98765 43210"
    private val listed = setOf(CallRules.key(mother))
    private fun decide(number: String?, held: List<HeldCall> = emptyList(), to: Set<String> = listed) =
        CallRules.decide(number, to, held, nowMs = 1_000_000)

    @Test fun `a listed number shows however it is written`() {
        assertEquals(CallAction.SHOW, decide("09876543210"))
        assertEquals(CallAction.SHOW, decide("919876543210"))
    }
    @Test fun `other and hidden numbers wait`() {
        assertEquals(CallAction.HOLD, decide("9000000001"))
        assertEquals(CallAction.HOLD, decide(null))
    }
    @Test fun `a second try within 15 minutes gets through`() {
        assertEquals(CallAction.SHOW, decide("9000000001", listOf(HeldCall("9000000001", 1_000_000 - 899_000))))
        assertEquals(CallAction.HOLD, decide("9000000001", listOf(HeldCall("9000000001", 1_000_000 - 901_000))))
    }
    @Test fun `short service numbers and an empty list let calls through`() {
        assertEquals(CallAction.SHOW, decide("112"))
        assertEquals(CallAction.SHOW, decide("9000000001", to = emptySet()))
    }
}
```

- [ ] **Step 2: Run** `./gradlew :focus:test`. Expected: FAIL, `CallRules` not found.
- [ ] **Step 3: Implement.** `key` keeps the last 10 digits. Numbers under 7 digits are service numbers.
- [ ] **Step 4: Run** `./gradlew :focus:test`. Expected: PASS.
- [ ] **Step 5: Write the emulator test.** `CallsTest.onlyListedCallsShow` saves the caller `9876511111` as "Amma", adds `9000000001` to the phone's contacts, starts 30 minutes, then waits up to 60 seconds. `emulator-test.sh` grants `READ_CONTACTS` and the role (`adb shell cmd role add-role-holder android.app.role.CALL_SCREENING $APP`), starts this test in the background, and after 20 seconds runs `adb emu gsm call 9000000001`, `gsm cancel`, then `gsm call 9876511111`. Assert: `heldCalls` holds only `9000000001`, and "Amma is calling" is on screen. The contact matters: Android's guide says contacts are not passed to call screening, and holding `READ_CONTACTS` should change that. If this fails on an API level, treat contacts there as listed and say so on `CallersScreen`.
- [ ] **Step 6: Implement.** `CallScreen : CallScreeningService` (permission `BIND_SCREENING_SERVICE`) answers at once. Outgoing calls and calls outside study mode pass unchanged. SHOW: `setSilenceCall(true)` on API 29+, plus a high-importance notification "Amma is calling". HOLD: `setDisallowCall(true)`, `setRejectCall(true)`, call log and missed-call notice kept. When study ends, one notification lists held calls, then the list is cleared. `CallersScreen` adds and removes numbers, and asks for the role and `READ_CONTACTS` only after the first number is added. API 26 to 28 has no such role, so the screen says that all calls get through.
- [ ] **Step 7: Push and read the Android workflow.** Expected: PASS on API 29 and 35.
- [ ] **Step 8: Commit** `"Let only listed callers through while studying"`

### Task 3: Unlock with the phone's face, fingerprint or PIN

**Files:**
- Create: `app/.../web/Unlock.kt`, `web/src/Unlock.tsx`
- Modify: `gradle/libs.versions.toml`, `app/build.gradle.kts` (`androidx.biometric:biometric:1.1.0`), `MainActivity.kt` (extend `FragmentActivity`), `SiteView.kt`, `web/src/phone.ts`, `web/src/App.tsx`
- Test: `web/tests/unlock.spec.ts`

**Interfaces:**
- Produces, on the bridge: `canUnlock(): boolean`, `askUnlock(): void`, answered by the page event `phoneunlock` with `detail: "yes" | "no"`. In `web/src/Unlock.tsx`: `unlockIsOn(): boolean`, `setUnlock(on: boolean): void` (key `edunest.unlock.v1`), `askPhone(): Promise<boolean>` (true at once in a browser or when off), `<UnlockGate>{children}</UnlockGate>`.

- [ ] **Step 1: Write the failing tests** with a fake `EduNestPhone`, like the one in `practice.spec.ts`:
  - `a locked EduNest shows nothing until the phone says yes`: with unlock on, signed in and reloaded, "Unlock EduNest" shows and the main navigation does not. After `yes`, navigation shows.
  - `a refused check can be tried again or signed out`: after `no`, both "Try again" and "Sign out" are there.
  - `nobody is asked in a browser`.
- [ ] **Step 2: Run** `cd web && npx playwright test unlock`. Expected: FAIL.
- [ ] **Step 3: Implement.** Android uses `BIOMETRIC_WEAK or DEVICE_CREDENTIAL`, titled "Open EduNest", and `canUnlock` is true only for `BIOMETRIC_SUCCESS`. The gate asks on a cold start and after more than 5 minutes away, never while study mode is on. It is offered once after registration: "Open EduNest with your face, fingerprint or phone PIN".
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `"Open EduNest with the phone's own unlock"`

### Task 4: Study mode on the website

**Files:**
- Create: `web/src/study/StudyMode.tsx`, `web/tests/study.spec.ts`, `supabase/migrations/20261227080000_study_times.sql`
- Modify: `web/src/phone.ts`, `SiteView.kt`, `web/src/room/Room.tsx`, `web/src/pages/Student.tsx`, `web/src/platform/{types,practice,remote}.ts`, `web/src/style.css`, `web/tests/{journey,practice.spec}.ts`, `StudentPhoneTest.kt`, `access.test.mjs`

**Interfaces:**
- Consumes: Task 1's controller, `askPhone()`.
- Produces: the bridge drops `startLearning` and `stopLearning` and gains `startStudy(minutes: number)`, `extendStudy(minutes: number)`, `stopStudy()`, `studyLeftMs(): number`, `chooseCallers()`, and the page event `studychange`. In React: `useStudy(): { on: boolean; leftMs: number; start(minutes: number): Promise<void>; extend(minutes: number): void; finish(): void }`, `<StudyProvider me={me}>`, `<StudyGate>` (shows its children only while study is on). `Platform.addStudyTime(t: StudyTime)` with `StudyTime = { id: string; startedAt: string; plannedMinutes: number; endedEarly: boolean }`.

- [ ] **Step 1: Write the failing tests** (`page.clock` installed):

```ts
test("a lesson opens only after choosing a study time", async ({ page }) => {
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Start the lesson" }).click();
  await expect(page.getByRole("heading", { name: "How long will you study?" })).toBeVisible();
  await page.getByRole("button", { name: "25 min" }).click();
  await expect(page.getByLabel("Study time left")).toHaveText("25 min");
});
```

  Also, each its own test:
  - `study time goes on from lesson to lesson`: opening the next lesson does not ask again.
  - `other pages wait until study time is over`: during study `#/progress` shows "This opens when your study time is over".
  - `when the time is over the student can go on or stop`: after 25 minutes, "Your 25 minutes are done", "15 more minutes", "Finish". The total never passes 180.
  - `ending early is asked first and recorded`: "End study time" asks once, then the stored study time has `endedEarly: true`.
  - `the phone decides when study ends`: the fake phone returns `studyLeftMs() = 0` and sends `studychange`, and study ends although the page's clock was moved back an hour.
  - `study does not survive a restart`: reload with the fake phone at 0. Study is off, the study time is stored as ended early.
- [ ] **Step 2: Run** `npx playwright test study`. Expected: FAIL.
- [ ] **Step 3: Implement.** Choices: 15, 25, 45, 60, 90, 120. `start` awaits `askPhone()`, and shows the existing "Let EduNest keep other apps closed" page if `canLock()` is false. In the app `studyLeftMs()` is the only clock. In a browser, use `Date.now()` and say that only the app can lock others. Persist the running study time in `localStorage` key `edunest.study.v1`. `Room` keeps counting its own time per subject and no longer locks. The summary page moves here and adds up all lessons. Allowed while studying: `study`, `course`, `learn`, `skills`, `play`.
- [ ] **Step 4: Database.** `study_times (id uuid primary key, student_id uuid → students on delete cascade, started_at timestamptz, planned_minutes smallint check between 15 and 180, ended_early boolean)`, own rows only, insert and select, never update or delete. Test: `study times are own only and cannot be changed`.
- [ ] **Step 5: Run** `cd web && npm run build && npx playwright test` and `cd supabase/tests && npm test`. Update the old lock test and `journey` for the new first step. Expected: PASS.
- [ ] **Step 6: Push.** Expected: both workflows pass. **Commit** `"Study mode with a chosen time"`

---

# Phase 2: Four domains

### Task 5: Courses belong to a domain and documents to a class

**Files:**
- Create: `supabase/migrations/20261227090000_domains.sql`, `web/src/pages/{Home,Study,Skills,Progress}.tsx`, `web/tests/domains.spec.ts`
- Modify: `web/src/content/{types,courses,links}.ts`, `web/scripts/content-sql.ts`, `web/src/platform/{types,practice,remote}.ts`, `web/src/pages/Student.tsx`, `web/src/art.tsx` (icons), `web/src/admin/{Courses.tsx,editors.ts}`, `web/tests/*.ts`

**Interfaces:**
- Produces: `type Domain = "study" | "coding" | "languages"`, `Course.domain: Domain`, `LibraryLink.kind: "video" | "pdf" | "notes" | "model_paper" | "website"`, `LibraryLink.level: string | null`, `LibraryLink.subject: string | null`. Routes: `home`, `study`, `study/<class>`, `study/<class>/<subject>`, `skills`, `play`, `career`, `progress`, `profile`. Old `courses` and `library` go to `study`, `opportunities` to `career/openings`.

- [ ] **Step 1: Write the failing tests**
  - `home shows the four domains`: links "Study", "Career guidance", "Coding and languages", "Quiz and puzzles".
  - `Study opens on the student's class`: Asha sees "Class 10". Its subjects include Maths, and Maths lists lessons and documents under separate headings. Python is not there.
  - `another class can be chosen`: Class 9 shows Physics.
  - `a student without a class is asked for it`: register without going through the class field is impossible, so clear `level` in the store. Home shows "Choose your class" and still lists the domains.
- [ ] **Step 2: Run** `npx playwright test domains`. Expected: FAIL.
- [ ] **Step 3: Implement.** Migration: `courses.domain text not null default 'study'` with a check. `content-sql.ts` must not write `domain` into the old migration, because that column comes later. It writes a second generated file, `20261227090100_course_domains.sql`, with one `update` per course. `computers-python` is `coding`, `english-tenses` is `languages`. "All classes" courses show in every class. `Student.tsx` keeps only routing and the frame. Bottom navigation has five items: Home, Study, Quiz, Progress, Profile. Career and Skills open from home.
- [ ] **Step 4: Run** all Playwright and database tests, including the 360 and 1280 pixel checks over the new routes. Expected: PASS.
- [ ] **Step 5: Commit** `"Four domains and a class page"`

### Task 6: Profile page

**Files:** Create `web/src/pages/Profile.tsx`. Modify `web/src/pages/{Account,Progress}.tsx`, `web/src/phone.ts`. Test: `web/tests/domains.spec.ts`.

**Interfaces:** Consumes `chooseApps()`, `chooseCallers()`, `setUnlock`. Produces `<Profile me onSignedOut onChanged>`.

- [ ] **Step 1: Write the failing test** `the profile holds everything about the student`: name, user ID, class, and in the fake app the buttons "Who can call while I study", "Apps I may use while studying" and a switch "Open with face, fingerprint or PIN". Progress no longer shows the account section. In a browser the three phone items are missing.
- [ ] **Step 2: Run it.** Expected: FAIL. **Step 3: Implement** by moving `Account` in. The parent portal keeps `Account` as it is.
- [ ] **Step 4: Run** all Playwright tests. Expected: PASS. **Step 5: Commit** `"Profile page"`

---

# Phase 3: Quiz, puzzles and ranks

### Task 7: Rounds from what the student studied

**Files:**
- Create: `supabase/migrations/20261227100000_play.sql`, `web/src/platform/practice/play.ts`, `web/src/pages/Play.tsx`, `web/tests/play.spec.ts`
- Modify: `web/src/content/{types,courses}.ts` (`terms: { term: string; meaning: string }[]`, 3 to 5 per lesson, taken from that lesson's notes), `content-sql.ts` (writes `20261227100100_terms.sql`), `platform/{types,practice,remote}.ts`, `access.test.mjs`

**Interfaces:**
- Produces:

```ts
type PlayKind = "quiz" | "words" | "mistakes";
type PlayItem = { id: string; prompt: string; options?: string[]; letters?: string };
type Round = { id: string; kind: PlayKind; items: PlayItem[] };
type RoundResult = { points: number; right: number; total: number; results: { id: string; correct: boolean; answer: string; why: string }[] };
startRound(kind: PlayKind, subject: string | null): Promise<Round | null>; // null: nothing studied yet, or no mistakes left
finishRound(id: string, answers: Record<string, string | number>): Promise<RoundResult>;
```

  SQL: `terms(id, lesson_id, term, meaning)`, `play_rounds(id, student_id, kind, items uuid[], created_at, finished_at)`, `play_answers(id, student_id, item_id uuid, item 'question'|'term', subject, class_level, correct, at)`, functions `start_round(kind text, for_subject text)`, `finish_round(round uuid, answers jsonb)`.

- [ ] **Step 1: Write the failing database tests**
  - `a round holds only questions from finished lessons`, at most 10, without `answer` or `why`, and `terms` cannot be selected by students.
  - `a round is marked once`: a second `finish_round` is refused, and so is another student's round.
  - `lesson quizzes count too`: after `submit_quiz`, `play_answers` has one row per question.
  - `mistakes are questions whose latest answer was wrong`, and they leave the list once answered right.
- [ ] **Step 2: Run** `npm test` in `supabase/tests`. Expected: FAIL.
- [ ] **Step 3: Implement.** `submit_quiz` is replaced with a version that also writes `play_answers`. `class_level` is copied from the student at that moment. A words item shows the meaning and the shuffled letters, and the shuffle is never the word itself. Spelling ignores case and spaces.
- [ ] **Step 4: Write the failing page tests**: `nothing studied yet leads to a lesson` (a new student sees "Finish a lesson first" with a link), `a word puzzle can be solved by tapping letters`, `a wrong answer comes back in Fix my mistakes`, and `a round counts as study time only in study mode`: `Play` sits inside `<StudyGate>`.
- [ ] **Step 5: Implement the page and practice version, run everything.** Expected: PASS.
- [ ] **Step 6: Commit** `"Quizzes and word puzzles from finished lessons"`

### Task 8: Ranks by class and subject, streak and weak subjects

**Files:** Create `supabase/migrations/20261227110000_ranks.sql`, `web/src/pages/Ranks.tsx`. Modify `Home.tsx`, `Progress.tsx`, `ReportView.tsx`, `Parent.tsx`, `platform/*`, `play.ts`, `play.spec.ts`, `access.test.mjs`.

**Interfaces:**
- Produces: `ranks(subject: string | null): Promise<RankRow[]>` with `RankRow = { place: number; name: string; points: number; isMe: boolean }`, `myRank(): Promise<{ place: number; of: number; points: number } | null>`. `Report` gains `streak: number` and `strengthen: { subject: string; percent: number }[]`. The study-time `leaderboard()` is dropped from SQL and `Platform`.

- [ ] **Step 1: Write the failing database tests**
  - `points count a first right answer once a week`: wrong then right the same day gives 0, right today gives 10, the same question right again tomorrow still 10, a term gives 5.
  - `ranks compare the same class and subject`: a Class 9 student is not in a Class 10 list, a student who changed class keeps old points in the old class, equal points share a place.
  - `ranks hide real names and students without approval`, but `my_rank()` still gives that student a place.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** This rule is easy to get wrong, so use this shape:

```sql
create view private.week_points as
with firsts as (
    select distinct on (student_id, item_id, (at at time zone 'Asia/Kolkata')::date) *
    from public.play_answers where at > now() - interval '7 days'
    order by student_id, item_id, (at at time zone 'Asia/Kolkata')::date, at
)
select distinct student_id, item_id, class_level, subject, case item when 'question' then 10 else 5 end as points
from firsts where correct;
```

  A streak is the number of days in a row, ending today or yesterday, with at least 10 studied minutes. `strengthen` lists subjects under 60 percent over the last 30 days with at least 5 answers, weakest first.
- [ ] **Step 4: Page tests, then implement**: `home shows my rank`: "You are 1st of 1 in Class 10 this week", closable for the day. With no points: "Play a round to get your rank". Without a class: the class question instead. Subject pills on the rank page. The joining form with a nickname moves here from Progress. The parent report shows streak and "Subjects to strengthen".
- [ ] **Step 5: Run everything.** Expected: PASS. **Step 6: Commit** `"Class and subject ranks, streak and weak subjects"`

---

# Phase 4: Career guidance

### Task 9: Career exam and stream suggestion

**Files:** Create `web/src/career/suggest.ts`, `web/src/content/careerExam.ts`, `web/src/pages/Career.tsx`, `web/src/platform/practice/career.ts`, `supabase/migrations/20261227120000_career_exam.sql`, `web/tests/career.spec.ts`. Modify `platform/*`, `content-sql.ts`, `access.test.mjs`.

**Interfaces:**
- Produces:

```ts
type ExamSubject = "Maths" | "Physics" | "Chemistry" | "Biology" | "Commerce" | "Social";
type Stream = "MPC" | "BiPC" | "MBiPC" | "MEC" | "CEC";
type Marks = Record<ExamSubject, number>; // 0 to 100
suggest(marks: Marks, likes: Stream[]): { stream: Stream; fit: number }[]; // best first
careerQuestions(): Promise<(Question & { subject: ExamSubject })[]>;
finishCareerExam(answers: Record<string, number>, likes: Stream[]): Promise<Marks>;
careerResult(): Promise<{ marks: Marks; likes: Stream[]; takenOn: string } | null>;
```

- [ ] **Step 1: Write the failing test** (plain Playwright test, no page):

```ts
const marks = (Maths: number, Physics: number, Chemistry: number, Biology: number, Commerce = 50, Social = 50) =>
  ({ Maths, Physics, Chemistry, Biology, Commerce, Social });
test("strong maths and physics suggests MPC", () => {
  expect(suggest(marks(90, 80, 70, 40), [])).toEqual([
    { stream: "MPC", fit: 83 }, { stream: "MBiPC", fit: 69 }, { stream: "MEC", fit: 66 },
    { stream: "BiPC", fit: 58 }, { stream: "CEC", fit: 50 }]);
});
test("strong sciences with weak maths suggests BiPC", () => {
  expect(suggest(marks(40, 80, 90, 70), [])[0]).toEqual({ stream: "BiPC", fit: 78 });
});
test("liking a stream adds 10 and never passes 100", () => {
  expect(suggest(marks(100, 100, 100, 100), ["MPC"])[0]).toEqual({ stream: "MPC", fit: 100 });
  expect(suggest(marks(90, 80, 70, 40), ["CEC"]).find((s) => s.stream === "CEC")!.fit).toBe(60);
});
```

- [ ] **Step 2: Run** `npx playwright test career`. Expected: FAIL.
- [ ] **Step 3: Implement.** Percent weights: MPC Maths 50, Physics 25, Chemistry 25. BiPC Biology 50, Physics 25, Chemistry 25. MBiPC Maths 30, Biology 30, Physics 20, Chemistry 20. MEC Commerce 60, Maths 40. CEC Commerce 60, Social 40. Add in whole numbers, divide by 100 last, then `Math.round`. Equal fits keep the order of `Stream`.
- [ ] **Step 4: Exam.** 36 original questions at Class 10 level, 6 a subject, each with a reason, plus one page "What do you enjoy?" where the student may pick streams. Same privacy as lesson quizzes: answers never leave the server before marking (database test). One row per student in `career_results`, replaced when taken again.
- [ ] **Step 5: Page tests, then implement**: `the result explains itself and closes no door`: marks per subject, the best fit first with "because" and the two strongest subjects, all five streams as links, and "This is a suggestion. You choose." The exam needs no study mode. A student may leave and carry on, with answers kept in `localStorage`.
- [ ] **Step 6: Run everything.** Expected: PASS. **Step 7: Commit** `"Career exam with stream suggestion"`

### Task 10: Paths, colleges and scholarships

**Files:** Create `web/src/career/paths.ts`, `supabase/migrations/20261227130000_colleges.sql`. Modify `Career.tsx`, `platform/*`, `content/links.ts`, `admin/{editors.ts,AdminPortal.tsx,server.ts}`, `career.spec.ts`, `access.test.mjs`.

**Interfaces:**
- Produces: `paths: Record<Stream, { subjects: string[]; degrees: { name: string; years: number; leadsTo: string[] }[]; exams: { name: string; for: string; url: string; checkedOn: string }[] }>`, plus `otherPaths` (Polytechnic, ITI). `colleges(): Promise<College[]>` with `College = { id; name; city; state; courses: string[]; streams: Stream[]; url; source; checkedOn }`. `Opportunity` gains `region: string` (`Andhra Pradesh`, `Telangana`, `All India` or another state), `sector: "government" | "private" | null`, `stages: string[]`, `publishedOn: string`.

- [ ] **Step 1: Write the failing tests**: `a path leads from stream to degrees, exams, colleges and scholarships`, `scholarships filter by region`, `science students also see commerce degrees` (BBA under MPC, as said on the call), `every outside fact shows its source and date`. Database: students read published colleges only, admins manage them, changes are logged.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement**, with an admin editor for colleges built from the existing `Editor` type.
- [ ] **Step 4: Starting content.** Open official pages (the exam bodies, nirfindia.org for rankings, each college's own site, scholarships.gov.in and the Andhra Pradesh and Telangana scholarship portals). Aim for 10 colleges and 8 scholarships. Leave out anything that will not open, and list it in the commit message. No deadline from memory.
- [ ] **Step 5: Run everything.** Expected: PASS. **Step 6: Commit** `"Career paths, colleges and scholarships"`

### Task 11: Job popup, saved profile and applications

**Files:** Create `web/src/career/letter.ts`, `web/src/pages/Openings.tsx`, `supabase/migrations/20261227140000_applications.sql`. Modify `Home.tsx`, `Career.tsx`, `platform/*`, `career.spec.ts`, `access.test.mjs`.

**Interfaces:**
- Produces: `type Cv = { headline: string; education: string; skills: string; projects: string; about: string }`, `cv(): Promise<Cv | null>`, `saveCv(cv: Cv)`, `letterFor(name: string, cv: Cv, opening: Opportunity): string`, `applications(): Promise<{ opportunityId: string; status: "applied" | "interview" | "selected" | "closed"; on: string }[]>`, `setApplication(opportunityId: string, status: string | null)`, `newGovernmentJobs(items: Opportunity[], lastSeen: string, today: string): Opportunity[]`.

- [ ] **Step 1: Write the failing tests**

```ts
test("the popup holds only new government jobs that are still open", () => {
  const job = (id: string, publishedOn: string, deadline: string | null, sector = "government") =>
    ({ id, kind: "job", sector, publishedOn, deadline }) as Opportunity;
  const found = newGovernmentJobs(
    [job("new", "2026-12-26", null), job("old", "2026-12-20", null), job("late", "2026-12-26", "2026-12-25"),
      job("private", "2026-12-26", null, "private")], "2026-12-25", "2026-12-26");
  expect(found.map((j) => j.id)).toEqual(["new"]);
});
```

  Also: `the popup shows once a day and never during study mode`, `a letter names the opening and uses only what the student wrote`, `applying copies the letter, opens the official site and asks "Did you apply?"`, `applications can be followed`. Database: a CV and applications are readable by their student only, not by parents or admins.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** Openings filter by scholarship, internship, government job, other job, stage and saved. The warning about never paying stays at the top. The popup's last seen day is in `localStorage` key `edunest.jobs.v1`.
- [ ] **Step 4: Run everything.** Expected: PASS. **Step 5: Commit** `"Daily job popup, saved profile and applications"`

---

# Phase 5: Daily report, coding and languages

### Task 12: Today's report for parents

**Files:** Create `supabase/migrations/20261227150000_daily_report.sql`. Modify `platform/*`, `Parent.tsx`, `ReportView.tsx`, `access.test.mjs`, `practice.spec.ts`.

**Interfaces:** `Report.today: { studiedMs: number; lessons: string[]; right: number; answered: number; endedEarly: number; timesLeft: number }`. SQL `private.day_report(for_student uuid, for_day date) returns jsonb`, used by Task 15.

- [ ] **Step 1: Write the failing tests**: `today's report counts one Indian day` (a session at 23:50 and one at 00:10 IST fall on different days), `the parent reads today first, in one sentence` ("Asha studied for 45 min today and finished 1 lesson"), `a day without study says so plainly`, `two children each have their own report`, `a parent can open nothing else`: `#/study`, `#/career`, `#/play` and `#/profile` all show the report.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement. Step 4: Run everything.** Expected: PASS.
- [ ] **Step 5: Commit** `"Today's report for parents"`

### Task 13: Coding and spoken languages

**Files:** Create `web/src/room/Phrases.tsx`, `app/.../web/Speaker.kt`, `supabase/migrations/20261227160000_phrases.sql`, `web/tests/skills.spec.ts`. Modify `web/src/content/{types,courses,overview}.ts`, `content-sql.ts`, `phone.ts`, `SiteView.kt`, `Skills.tsx`, `Room.tsx`, `platform/*`.

**Interfaces:** `Lesson.phrases: { say: string; means: string; lang: "en-IN" | "te-IN" }[]`. Bridge `speak(text: string, lang: string)`. `lessons.phrases jsonb not null default '[]'`.

- [ ] **Step 1: Write the failing tests**: `Skills has Coding and Spoken languages`, `a phrase can be heard, hidden, said and checked` (Listen calls the fake phone's `speak`, then "I said it" or "Again" repeats it later), `code keeps its spacing and scrolls inside its box at 360 pixels`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** Android WebView has no speech of its own, so the app uses `TextToSpeech`. A browser uses `speechSynthesis`. Without a voice for that language, Listen is hidden.
- [ ] **Step 4: Content.** Courses `coding-c-first-steps`, `coding-java-first-steps` (4 lessons each, 3 questions a lesson, no video) and `spoken-english-daily`, `spoken-telugu-daily` (4 lessons, 8 phrases each). Compile and run every code sample with `gcc` and `javac` and use the real output as the answer. If a compiler is missing, install it or leave that course unpublished. A Telugu speaker must read the Telugu course before it is published, so it starts unpublished.
- [ ] **Step 5: Run everything.** Expected: PASS. **Step 6: Commit** `"Coding courses and spoken language practice"`

### Task 14: Daily study reminder

**Files:** Create `app/.../focus/Reminder.kt`. Modify `ResumeReceiver` (set again after restart), `SessionNotifications.kt`, `SiteView.kt`, `phone.ts`, `Profile.tsx`, `domains.spec.ts`, `StudentPhoneTest.kt`.

**Interfaces:** Bridge `reminder(): string` (`"19:00"` or `""`), `setReminder(time: string)`. `Reminder.next(nowMs: Long, time: String, zone: ZoneId): Long`.

- [ ] **Step 1: Write the failing tests**: at 18:00 the next 19:00 is today, at 19:00 it is tomorrow. The Profile switch and time call `setReminder`. **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** with an inexact alarm, so no extra permission is needed. Text: "Time to study". It is skipped during study mode.
- [ ] **Step 4: Push.** Expected: PASS. **Step 5: Commit** `"Daily study reminder"`

---

# Phase 6: Sending, once phany has given the accounts

Build and test this against the temporary Supabase. Do not deploy or send anything until phany has provided the new Supabase project and an email service, and has said yes to sending.

### Task 15: Daily report by email

**Files:** Create `supabase/functions/_shared/mail.ts`, `supabase/functions/daily-report/index.ts`, `supabase/migrations/20261227170000_mail.sql`. Modify `Parent.tsx`, `platform/*`, `platform.yml`, `server.spec.ts`, `README.md`.

**Interfaces:** `sendMail(to: string, subject: string, text: string): Promise<void>` (Resend's `POST /emails`, address from `MAIL_URL`, key from `MAIL_KEY`). `setReportEmail(email: string | null)`. Tables `parent_contacts(parent_id, email)` and `report_deliveries(parent_id, student_id, day, sent_at, unique (parent_id, student_id, day))`.

- [ ] **Step 1: Write the failing tests** with a small HTTP server as `MAIL_URL`: `each approved child's parent gets one mail a day` (run twice, one mail), `one failed mail does not stop the rest and is tried again on the next run`, `no mail without the parent's own address`, `calls without the secret key are refused`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** Schedule with `pg_cron` and `pg_net` at 15:00 UTC (20:30 IST) and once more at 15:30 for retries, reading URL and key from Vault as in [Supabase's guide](https://supabase.com/docs/guides/functions/schedule-functions). The README says how to set both. The mail holds the sentence from Task 12 and a link, and says how to stop it.
- [ ] **Step 4: Run.** Expected: PASS. **Step 5: Commit** `"Email the daily report to parents"`

### Task 16: Apply by email for employers who agreed

**Files:** Create `supabase/functions/auto-apply/index.ts`, `supabase/migrations/20261227180000_auto_apply.sql`. Modify `Openings.tsx`, `platform/*`, `admin/editors.ts`, `server.spec.ts`.

**Interfaces:** Consumes `sendMail`, `letterFor` (move it to a file both sides can import, without browser code). `opportunities.apply_email` with `employer_agreed_on date`, both or neither. `students.auto_apply boolean default false`, `setAutoApply(on: boolean)`.

- [ ] **Step 1: Write the failing tests**: `it applies only to internships whose employer agreed`, `only for a student who switched it on, confirmed being 18 and saved a profile`, `never twice, and at most 5 a day`, `the student gets a mail and sees it under applications`, `it matches the student's stage`.
- [ ] **Step 2: Run.** Expected: FAIL. **Step 3: Implement.** The switch shows the exact letter first and says what is sent. It is offered only to the "College" and "Job exams" levels.
- [ ] **Step 4: Run.** Expected: PASS. **Step 5: Commit** `"Apply for internships by email"`

---

## After each phase

- [ ] Run all tests, update `README.md` for what changed, and refresh screenshots with `[screenshots]` in the commit message.
- [ ] Give phany the site link, the new app and one sentence on what to try. After phase 1, ask for the real phone check from the spec.
