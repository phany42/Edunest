# EduNest

A learning platform without distractions, in four areas: school subjects, career guidance, coding and spoken languages,
and quizzes and puzzles. A student chooses how long to study. Until then the menus go away, and in the Android app
Instagram, YouTube and other apps stay locked, and only calls from chosen numbers come through. Parents have their own
portal with a report of each day and week.

| Home | Lesson | A locked app |
| --- | --- | --- |
| ![Home page](docs/screenshots/home.png) | ![A lesson with a video and notes](docs/screenshots/lesson.png) | ![Lock screen](docs/screenshots/locked.png) |

EduNest is one website with three doors, and an Android app that has the same website inside it:

| Door | Address | Who uses it |
| --- | --- | --- |
| Student portal | `/` | Lessons, quizzes and games, places, career exam and paths, colleges, scholarships, jobs, progress |
| Parent portal | `/#/parent` | Report of today and the week for each child the parent has approved |
| Admin website | `/#/admin` | Courses, lessons, quiz questions, links, students, problem reports |

## How it is organised

| Folder | What it holds |
| --- | --- |
| `web` | The website. React and TypeScript |
| `web/src/content` | The starting courses. After a change, run `npm run content` to update the database's copy |
| `supabase` | The database, its access rules, and the functions that run on the server |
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

### Sending mail

The daily report to parents and the applications by email stay silent until all of this is done:

1. Make an account at [Resend](https://resend.com) and confirm your own domain there.
2. Think of a long random key for the schedule. Then give the functions what they need:
   `npx supabase secrets set MAIL_KEY=<Resend key> MAIL_FROM='EduNest <reports@your-domain>' SCHEDULE_KEY=<random key> SITE_URL=<website>`
3. Give the database the same key, in the SQL editor:
   `select vault.create_secret('https://<project>.supabase.co', 'project_url'); select vault.create_secret('<random key>', 'schedule_key');`

Reports go out at 8:30 in the evening in India, with a second try at 9:00. Applications go out at 10:00 in the morning.
To stop all mail at once, delete `schedule_key` from the Vault.

`app/debug.keystore` is a public, test-only signing key. Release builds need a private key that is never committed.
