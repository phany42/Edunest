# EduNest: four domains and study mode

Source: phany's voice call of 26 December 2026, the two PDFs, and phany's written corrections that day. The call was
speech recognition, mostly Telugu, so a point marked **(confirm)** is our reading of an unclear or risky sentence.
This extends the platform that already exists. It does not replace it.

## The product in one paragraph

EduNest is a learning platform with four domains: Study, Career guidance, Coding and languages, and Quiz and puzzles.
What sets it apart is study mode. A student chooses how long to study, and until that time is over the phone is for
learning only. Parents get a report every day and see nothing else. It is not a timer app: the time limit is how a
student enters the lessons.

## Every point from the call

| # | What was said | What we build | Phase |
| --- | --- | --- | --- |
| 1 | Enter by face | Unlock with the phone's own face, fingerprint or PIN check, when EduNest opens and when study starts | 1 |
| 2 | Set a study time, and only study mode counts | Choose 15 to 120 minutes. Time counts only with study mode on and a lesson or quiz open | 1 |
| 3 | No leaving the app once the time starts | Every other app and the home screen are covered. School devices use Android's lock task mode | 1 |
| 4 | No notifications | Do Not Disturb during study mode (exists today for lessons) | 1 |
| 5 | Only listed numbers can call, as a popup | Up to 10 listed numbers show silently. Other calls wait in a list for afterwards | 1 |
| 6 | First page shows the four domains and the student's rank | New home page | 2, 3 |
| 7 | Class asked at sign-in, and home fits that class | Class is asked at registration today. Home and Study use it | 2 |
| 8 | Study: videos, documents and lectures by class | Study page: class, then subject, then lessons and documents | 2 |
| 9 | Profile page | Own page: details, class, listed callers, allowed apps, unlock, account | 2 |
| 10 | Quizzes and puzzles only from what was studied | Rounds are drawn from lessons the student finished | 3 |
| 11 | Ranks among the same class and subject, shown as a popup | Points table per class and subject, rank card on home | 3 |
| 12 | Our own exam after 10th suggests a stream, by marks | Career exam, five streams, reasons shown | 4 |
| 13 | A student who is not interested can choose another field | All streams stay open. The suggestion only sets the order | 4 |
| 14 | Courses, good colleges, scholarships (Andhra, India, other states), entrance exams | Path pages, college list, scholarships by region | 4 |
| 15 | Internships and jobs after a degree | Internship and job lists with stage filters | 4 |
| 16 | Apply automatically and send a mail notification | Two steps, see "Automatic applying" | 4, 6 |
| 17 | Government jobs popup every day | Popup on the first visit of a day with new jobs | 4 |
| 18 | Report goes to parents every day by itself | Daily report in the parent portal, then sent by email | 5, 6 |
| 19 | Parent login shows the progress report only | True today, and stays covered by tests | 5 |
| 20 | Coding: C, Java and others | Coding courses with "what does this print?" questions | 5 |
| 21 | Spoken languages for shy students: English, Telugu | Phrase practice: listen, say it, check yourself, all alone | 5 |
| 22 | Android first, for anyone. Later tablets at SRM and VIT | Personal phones first. Lock task mode makes a school demo possible | 1 |
| 23 | Tables in Supabase | Migrations, tested without any real project. Live use waits for phany's new account | all |

The call names VVIT or VIT unclearly **(confirm)**. The app was called "Cogna" on the call. We keep "EduNest" until phany
decides. Changing the visible name is a small edit, but the Android package id `com.edunest.app` cannot change after the
first Play Store release.

## Taken from competitors

| Idea | Seen in | Here |
| --- | --- | --- |
| Strong and weak areas | [BYJU'S](https://byjus.com/byjus-the-learning-app) | Subjects to strengthen, on the student's and parent's report (phase 3) |
| Practice as puzzles, and revision tests | [BYJU'S](https://byjus.com/byjus-the-learning-app) | Word puzzles, and a "Fix my mistakes" round (phase 3) |
| Study reminders the student sets | [Udemy](https://apps.apple.com/IN/app/id562413829) | One daily reminder at a chosen time (phase 5) |
| Daily streak | [Khan Academy](https://blog.khanacademy.org/keeping-your-streak-alive-insights-tips-from-the-last-6-months/) | Streak of days with 10 minutes or more (phase 3) |

Later, not now: offline lessons, questions to teachers (needs moderation), mentors, certificates, running code in the app,
voice recording and scoring, iPhone.

## Decisions

**Personal phones cannot be sealed shut.** Android lets the user leave [screen pinning](https://developer.android.com/work/dpc/dedicated-devices/lock-task-mode)
at any time, and only a device owner gets true lock task mode. So on a personal phone EduNest covers every other app and
the home screen. Settings and the phone app stay open, and the student can always end early by holding a button for
3 seconds. The report says so. On a school-managed device, lock task mode really does keep the student inside.

**Safety limits.** Study mode never lasts over 3 hours and ends when the phone restarts. Emergency calls always work. The
same person calling twice within 15 minutes gets through. With no listed numbers, every call gets through.

**Answering a listed call is possible (confirm).** The call seemed to say popup only, without picking up. A parent calling
in an emergency must be reachable, so the phone's normal answer button stays.

**Face check uses the phone, not our own face recognition.** EduNest never receives or stores a face. Collecting
children's biometrics would add legal risk and nothing a student would notice. Some phones do not let apps use their face
unlock. Those show fingerprint or PIN instead. A browser uses the password.

**Automatic applying.** Sending applications by robot through LinkedIn and similar sites breaks their rules as we
understand them and can get a student's account closed. LinkedIn's own page did not open for us, so check it before
changing this decision. First we build the parts that are safe everywhere: a saved profile, a letter fitted to each opening, one
tap to copy it and open the official site, and a list of what was applied for. After that, for employers who agree to
receive applications by email, EduNest sends them itself and tells the student. Only for students who say they are 18 or
older and who switch it on. EduNest does not read anyone's mailbox.

**Ranking.** Points come from quiz and puzzle answers, not study time, so leaving a lesson open earns nothing. A question
gives 10 points and a puzzle word 5, once a week, only if the first answer that day was right. Everyone sees their own
place. Others see a nickname, and only after a parent approved the account. This keeps today's privacy rule.

**Content is checked, never invented.** A college, scholarship, exam or job is published only after someone opened its
official page that day. The row stores that link and date.

**Children's data.** The child rules of India's data protection law start on
[12 May 2027](https://www.dsci.in/files/content/documents/2025/FAQs-on-Children-and-PwD-personal-data.pdf). They ask for
verifiable parental consent under 18, and whether the exemption for educational institutions covers EduNest is unclear. A lawyer
should answer that before real students join.

## Needs phany

1. The app's name: EduNest or Cogna.
2. The new Supabase project's URL and publishable key, before real accounts. Never the account connected today.
3. An email service account, before phase 6. SMS or WhatsApp reports cost money per message and come later.
4. One try on a real Android phone after phase 1: Instagram, home button, a listed call and an unlisted call.
5. Someone who knows the subjects must check lesson videos, exam questions and career pages.
