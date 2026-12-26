import { useEffect } from "react";
import { Icon, type IconName, Nest } from "../art";
import type { Me } from "../platform/types";
import { Room } from "../room/Room";
import { sendSessions } from "../room/session";
import { go, useRoute } from "../route";
import { OpensLater, StudyBar, StudyGate, StudyProvider, useStudy } from "../study/StudyMode";
import { Loaded } from "../ui";
import { useLoad } from "../useLoad";
import { Career } from "./Career";
import { loadLearning } from "./courses";
import { Home } from "./Home";
import { Play } from "./Play";
import { Profile } from "./Profile";
import { Progress } from "./Progress";
import { Skills } from "./Skills";
import { CoursePage, Study } from "./Study";

const menu: Record<string, { label: string; icon: IconName }> = {
  home: { label: "Home", icon: "home" },
  study: { label: "Study", icon: "study" },
  play: { label: "Quiz", icon: "quiz" },
  progress: { label: "Progress", icon: "progress" },
  profile: { label: "Profile", icon: "profile" },
};

/** What a student can open during study time. */
const whileStudying = ["study", "course", "learn", "skills", "play"];

/** Pages that had another address before. */
const moved: Record<string, string> = { courses: "study", library: "study", opportunities: "career/openings" };

type Props = { me: Me; onSignedOut: () => Promise<void>; onChanged: () => Promise<void> };

export function StudentPortal(props: Props) {
  return (
    <StudyProvider me={props.me}>
      <Pages {...props} />
    </StudyProvider>
  );
}

function Pages({ me, onSignedOut, onChanged }: Props) {
  const { on, isOver } = useStudy();
  const studying = on || isOver;
  const [page, id, lessonId] = useRoute();
  const learning = useLoad(loadLearning);
  const active = page === "course" ? "study" : page;
  useEffect(() => void sendSessions(me.id), [me.id]);
  useEffect(() => void scrollTo(0, 0), [page, id, lessonId]);
  useEffect(() => {
    if (page in moved) go(moved[page], true);
  }, [page]);

  if (page === "learn") {
    return (
      <Loaded from={learning}>
        {({ courses, done }) => {
          const course = courses.find((c) => c.id === id);
          if (!course?.lessons.some((l) => l.id === lessonId)) return <Missing />;
          return (
            <StudyGate>
              <Room key={id} me={me} course={course} lessonId={lessonId} done={done} onDone={learning.reload} />
            </StudyGate>
          );
        }}
      </Loaded>
    );
  }

  function content() {
    if (studying && !whileStudying.includes(page)) return <OpensLater />;
    if (page === "career") return <Career me={me} parts={[id, lessonId]} />;
    if (page === "progress") return <Progress />;
    if (page === "profile") return <Profile me={me} onChanged={onChanged} onSignedOut={onSignedOut} />;
    return (
      <Loaded from={learning}>
        {({ courses, done }) => {
          if (page === "study") return <Study me={me} courses={courses} done={done} parts={[id, lessonId]} />;
          if (page === "play") return <Play me={me} courses={courses} done={done} parts={[id, lessonId]} onChanged={onChanged} />;
          if (page === "skills") return <Skills courses={courses} done={done} />;
          if (page === "course") {
            const course = courses.find((c) => c.id === id);
            return course ? <CoursePage course={course} done={done} /> : <Missing />;
          }
          return <Home me={me} courses={courses} done={done} onChanged={onChanged} />;
        }}
      </Loaded>
    );
  }
  return (
    <div className="portal">
      {studying && <StudyBar />}
      <header>
        <a className="brand" href="#/home">
          <Nest />
          EduNest
        </a>
        <nav aria-label="Main">
          {Object.entries(menu)
            .filter(([name]) => !studying || whileStudying.includes(name))
            .map(([name, { label, icon }]) => (
              <a key={name} href={`#/${name}`} aria-current={name === active ? "page" : undefined}>
                <Icon name={icon} />
                {label}
              </a>
            ))}
        </nav>
      </header>
      <main>{content()}</main>
    </div>
  );
}

const Missing = () => (
  <div className="missing">
    <h1>This page is not here any more</h1>
    <p>
      <a href="#/study">See all courses</a>
    </p>
  </div>
);
