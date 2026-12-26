import { Cover, Nest } from "../art";
import { courses } from "../content/overview";
import { phone } from "../phone";
import { practice } from "../platform";
import { go } from "../route";
import { useAction } from "../ui";

/** Where to download the app from. Set only for the public website. */
const androidApp = import.meta.env.VITE_ANDROID_APP as string | undefined;

export function Landing({ onEntered }: { onEntered: () => Promise<void> }) {
  const { busy, run } = useAction();
  const sample = (role: "student" | "parent") =>
    run(async () => {
      await practice!.enterSample(role);
      await onEntered();
    });

  return (
    <div className="landing">
      <header>
        <a className="brand" href="#/">
          <Nest />
          EduNest
        </a>
        <nav aria-label="Sign in">
          <a href="#/student">Student sign in</a>
          <a href="#/parent">Parent sign in</a>
        </nav>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>Learning with everything else switched off</h1>
            <p>
              Courses, videos, notes and quizzes in one quiet place. When a lesson opens, the distractions close. Parents see how the week
              went.
            </p>
            <div className="actions">
              <a className="button" href="#/register">
                Create a student account
              </a>
              {practice && (
                <button className="outline" disabled={busy} onClick={() => sample("student")}>
                  Look around as a sample student
                </button>
              )}
            </div>
          </div>
          <NestScene />
        </section>

        <section className="band">
          <h2>Pick a course and begin</h2>
          <ul className="shelf">
            {courses.map((course) => (
              <li key={course.id}>
                <a href={`#/course/${course.id}`}>
                  <Cover subject={course.subject} course={course.id} />
                  <strong>{course.title}</strong>
                  <span>
                    {course.subject}, {course.level}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="quiet-band">
          <div>
            <h2>What happens when a lesson opens</h2>
            <p>The menus go away. Only the video, the notes and the questions stay.</p>
            <p>The clock counts real study time. It stops when you leave, and so does the video.</p>
            <p>In the Android app, Instagram and other social apps stay locked and notifications stay silent until you finish.</p>
            {androidApp && !phone && (
              <div className="actions">
                <a className="button outline" href={androidApp} download>
                  Download the Android app
                </a>
              </div>
            )}
          </div>
          <div>
            <h2>What parents see</h2>
            <p>A separate portal, opened with the mobile number and a code. It shows study time, lessons, quiz scores and how often the lesson was left.</p>
            <p>Nothing else is shared. Private notes stay private.</p>
            <div className="actions">
              <button className="outline" onClick={() => go("parent")}>
                Open the parent portal
              </button>
              {practice && (
                <button className="quiet" disabled={busy} onClick={() => sample("parent")}>
                  See a sample report
                </button>
              )}
            </div>
          </div>
        </section>
      </main>
      <footer>
        <span>EduNest</span>
        <a href="#/admin">Admin</a>
      </footer>
    </div>
  );
}

/** A lesson resting in a nest, with the rest of the phone left in the dark behind it. */
function NestScene() {
  return (
    <svg className="scene" viewBox="0 0 560 520" role="img" aria-label="A lesson glowing inside a nest while other apps stay dark outside it">
      <g fill="none" strokeLinecap="round">
        <path d="M30 210a250 250 0 0 0 500 0" stroke="#0f6374" strokeWidth="34" />
        <path d="M82 210a198 198 0 0 0 396 0" stroke="#8fc9c4" strokeWidth="26" />
        <path d="M130 210a150 150 0 0 0 300 0" stroke="#f4a620" strokeWidth="20" />
      </g>
      <g fill="#0f6374">
        <rect x="22" y="52" width="62" height="62" rx="16" />
        <rect x="104" y="14" width="50" height="50" rx="13" />
        <rect x="470" y="40" width="66" height="66" rx="17" />
        <rect x="404" y="8" width="46" height="46" rx="12" />
      </g>
      <g stroke="#0b4f5c" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="53" cy="83" r="13" />
        <path d="M118 50V30h22v14h-16z" />
        <path d="M486 62h34v22h-20l-10 9v-9h-4z" />
        <path d="M416 24l22 14M438 24l-22 14" />
      </g>
      <g>
        <rect x="160" y="70" width="240" height="250" rx="18" fill="#fff" />
        <path d="M160 88a18 18 0 0 1 18-18h204a18 18 0 0 1 18 18v116H160z" fill="#f4a620" />
        <path d="M190 180H370M280 86v106" stroke="#0c2a31" strokeWidth="2.500" />
        <path d="M212 88c24 124 112 124 136 0" stroke="#0c2a31" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M184 232h192M184 254h160M184 276h178" stroke="#8fc9c4" strokeWidth="9" strokeLinecap="round" />
      </g>
    </svg>
  );
}
