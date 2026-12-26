# EduNest

An Android study app that keeps a student's phone free of distractions. During a study session, Instagram and other
social apps are locked, notifications are silent, and YouTube stays open.

| Choose what to study | Study session | A locked app |
| --- | --- | --- |
| ![Home screen](docs/screenshots/home.png) | ![Session with time left](docs/screenshots/session.png) | ![Lock screen](docs/screenshots/locked.png) |

## How it is organised

| Folder | What it holds |
| --- | --- |
| `app` | The Android app |
| `focus` | The rules for sessions and for which apps lock. Plain Kotlin, with its own tests |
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

`app/debug.keystore` is a public, test-only signing key. Release builds need a private key that is never committed.
