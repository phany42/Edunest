# EduNest

An Android study app that keeps a student's phone free of distractions. During a study session, Instagram and other
social apps are locked, notifications are silent, and YouTube stays open. Students also get a study library, jobs,
internships and scholarships, and a progress report. Parents sign in with their mobile number and see progress only.

| Choose what to study | Study session | A locked app |
| --- | --- | --- |
| ![Home screen](docs/screenshots/home.png) | ![Session with time left](docs/screenshots/session.png) | ![Lock screen](docs/screenshots/locked.png) |

## How it is organised

| Folder | What it holds |
| --- | --- |
| `app` | The Android app |
| `focus` | The rules for sessions and for which apps lock. Plain Kotlin, with its own tests |
| `backend` | How the app talks to the server. Plain Kotlin, tested against a real Supabase |
| `supabase` | The database, its access rules, starting content, and the register and sign-in functions |
| `admin` | The website where admins manage content, students and problem reports |
| `testapps/fakesocial` | An empty stand-in for Instagram, used only in emulator tests |

There are two ways of locking apps, behind the same screens:

- **Student's own phone** (`OverlayAppLock`): EduNest notices when a locked app opens and covers it. The student can
  switch this off in Settings, and the session is then recorded as interrupted.
- **School-managed phone** (`ManagedAppLock`): Android suspends the apps. This needs EduNest to be the device owner.

## Build and test

Open the folder in Android Studio, or run:

```sh
./gradlew :focus:test :app:assembleDebug
```

The app is saved to `app/build/outputs/apk/debug/app-debug.apk`. Every push is also built on GitHub, where the lock is
tested on emulators with `scripts/emulator-test.sh`.

Accounts and online content are tested against a Supabase that GitHub starts for each run and then throws away.

## Going live

The app works without a server, but then it has no accounts or online content. To switch them on:

1. Create a Supabase project, then run `npx supabase link`, `npx supabase db push` and `npx supabase functions deploy`.
   Do not push `config.jsonc` to it as it is, because that file holds fixed OTP codes for tests.
2. In the project's Auth settings, turn on phone sign-in with a real SMS provider. India requires DLT registration.
3. Put the project's address and publishable key in `gradle.properties`, and in `admin/.env.local` for the website.
4. Add the first admin: create the user in the Supabase dashboard, then run
   `insert into public.profiles (id, role, full_name) values ('<user id>', 'admin', '<name>');` in the SQL editor.

`app/debug.keystore` is a public, test-only signing key. Release builds need a private key that is never committed.
