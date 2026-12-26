# EduNest

A learning platform without distractions. Students take courses with videos, notes and quizzes. When a lesson opens,
the menus go away, the clock counts real study time, and in the Android app Instagram, YouTube and other distracting
apps stay locked until the student finishes. Parents have their own portal with a weekly report.

| Home | Lesson | A locked app |
| --- | --- | --- |
| ![Home page](docs/screenshots/home.png) | ![A lesson with a video and notes](docs/screenshots/lesson.png) | ![Lock screen](docs/screenshots/locked.png) |

EduNest is one website with three doors, and an Android app that has the same website inside it:

| Door | Address | Who uses it |
| --- | --- | --- |
| Student portal | `/` | Courses, lessons, quizzes, study library, opportunities, progress |
| Parent portal | `/#/parent` | Weekly report for each child the parent has approved |
| Admin website | `/#/admin` | Courses, lessons, quiz questions, links, students, problem reports |

## How it is organised

| Folder | What it holds |
| --- | --- |
| `web` | The website. React and TypeScript |
| `web/src/content` | The starting courses. After a change, run `npm run content` to update the database's copy |
| `supabase` | The database, its access rules, and the register and sign-in functions |
| `app` | The Android app: the website packed inside, plus the app lock |
| `focus` | The rules for which apps lock and for how long. Plain Kotlin, with its own tests |
| `testapps/fakesocial` | An empty stand-in for Instagram, used only in emulator tests |

There are two ways of locking apps, behind the same screens:

- **Student's own phone** (`OverlayAppLock`): EduNest notices when a locked app opens and covers it. The student can
  switch this off in Settings, and the lesson then asks for it again.
- **School-managed phone** (`ManagedAppLock`): Android suspends the apps. This needs EduNest to be the device owner.

A lock never lasts longer than 3 hours, and it ends when the phone restarts.

## Practice version

Without a server, EduNest runs as a practice version. Everything works except the admin website, and all of it stays in
that one browser or phone. The parent code is always `123456`.

```sh
cd web
npm ci
npm run dev
```

## Build and test

```sh
cd web && npm run build && npx playwright test     # the website
cd supabase/tests && npm ci && npm test            # who may read and change what
./gradlew :focus:test :app:assembleDebug           # the Android app, needs Node.js 22 for the website inside it
```

Every push runs all of this on GitHub. It also tests the website against a temporary Supabase, and the lock on Android
emulators.

## Going live

1. Create a Supabase project, then run `npx supabase link`, `npx supabase db push` and `npx supabase functions deploy`.
   Do not push `config.jsonc` to it as it is, because that file holds fixed SMS codes for tests.
2. In the project's Auth settings, turn on phone sign-in with a real SMS provider. India requires DLT registration.
3. Put the project's address and publishable key in `web/.env.local` for the website and `gradle.properties` for the app.
4. Host `web/dist` on any web host. Addresses use `#`, so no special setup is needed.
5. Add the first admin: create the user in the Supabase dashboard, then run
   `insert into public.profiles (id, role, full_name) values ('<user id>', 'admin', '<name>');` in the SQL editor.

`app/debug.keystore` is a public, test-only signing key. Release builds need a private key that is never committed.
