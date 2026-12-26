/** The colour and the drawing that stand for each subject. */
const subjects: Record<string, { ground: string; ink: string; draw: (ink: string) => React.ReactNode }> = {
  Maths: {
    ground: "#f4a620",
    ink: "#0c2a31",
    draw: (ink) => (
      <g stroke={ink} strokeWidth="5" fill="none">
        <path d="M30 150H290M160 14V178" strokeWidth="2.5" />
        <path d="M66 10C98 192 222 192 254 10" strokeWidth="8" />
        <circle cx="108" cy="118" r="8" fill={ink} />
        <circle cx="212" cy="118" r="8" fill={ink} />
      </g>
    ),
  },
  Physics: {
    ground: "#1f6f8b",
    ink: "#d9f0ee",
    draw: (ink) => (
      <g stroke={ink} strokeWidth="6" fill="none">
        <ellipse cx="160" cy="92" rx="118" ry="38" />
        <ellipse cx="160" cy="92" rx="118" ry="38" transform="rotate(60 160 92)" />
        <ellipse cx="160" cy="92" rx="118" ry="38" transform="rotate(120 160 92)" />
        <circle cx="160" cy="92" r="17" fill="#f4a620" stroke="none" />
      </g>
    ),
  },
  Chemistry: {
    ground: "#c8492e",
    ink: "#ffe9d6",
    draw: (ink) => (
      <g stroke={ink} strokeWidth="7" fill="none" strokeLinejoin="round">
        <path d="M128 12h64M142 12v56L84 160c-6 12 0 22 14 22h124c14 0 20-10 14-22L178 68V12" />
        <path d="M110 122h100l24 42c4 8 0 14-10 14H96c-10 0-14-6-10-14z" fill={ink} stroke="none" />
        <circle cx="146" cy="146" r="8" fill="#c8492e" stroke="none" />
        <circle cx="176" cy="158" r="6" fill="#c8492e" stroke="none" />
      </g>
    ),
  },
  Biology: {
    ground: "#3f7d3a",
    ink: "#e4f3c9",
    draw: (ink) => (
      <g>
        <path d="M60 160C50 60 140 14 268 22c6 112-66 168-168 140z" fill={ink} />
        <path d="M44 184C96 128 160 84 226 58M120 122l-8-52M160 94l-4-46M116 126l62 14M158 96l62 8" stroke="#3f7d3a" strokeWidth="6" fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  English: {
    ground: "#7b3b63",
    ink: "#fbdcea",
    draw: (ink) => (
      <g fill={ink}>
        <path d="M54 150V98c0-42 22-66 62-72v28c-20 4-29 16-29 36h29v60zM176 150V98c0-42 22-66 62-72v28c-20 4-29 16-29 36h29v60z" />
      </g>
    ),
  },
  History: {
    ground: "#d9b36a",
    ink: "#4a2613",
    draw: (ink) => (
      <g fill={ink}>
        <path d="M160 14 276 66H44zM56 76h208v12H56zM44 166h232v16H44z" />
        <path d="M74 94h22v66H74zM124 94h22v66h-22zM174 94h22v66h-22zM224 94h22v66h-22z" />
      </g>
    ),
  },
  Computers: {
    ground: "#2f3f8f",
    ink: "#dfe5ff",
    draw: (ink) => (
      <g stroke={ink} strokeWidth="14" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M104 40 48 94l56 54M216 40l56 54-56 54" />
        <path d="M184 26 138 162" stroke="#f4a620" />
      </g>
    ),
  },
  Aptitude: {
    ground: "#0b4f5c",
    ink: "#8fc9c4",
    draw: (ink) => (
      <g>
        <circle cx="156" cy="98" r="78" fill={ink} />
        <path d="M168 86V8a78 78 0 0 1 78 78z" fill="#f4a620" />
        <path d="M156 98 101 153" stroke="#0b4f5c" strokeWidth="6" />
      </g>
    ),
  },
};
const other: (typeof subjects)[string] = {
  ground: "#4a666c",
  ink: "#edf4f3",
  draw: (ink) => (
    <g stroke={ink} strokeWidth="10" fill="none" strokeLinecap="round">
      <path d="M60 70a100 100 0 0 0 200 0M100 70a60 60 0 0 0 120 0" />
      <circle cx="160" cy="58" r="24" fill="#f4a620" stroke="none" />
    </g>
  ),
};

export const subjectColour = (subject: string) => (subjects[subject] ?? other).ground;

/** Some courses have a drawing of their own, so a shelf of one subject does not repeat itself. */
const drawings: Record<string, (ink: string) => React.ReactNode> = {
  "maths-10-progressions": (ink) => (
    <g fill={ink}>
      <path d="M40 150h34v28H40zM88 118h34v60H88zM136 86h34v92h-34zM184 54h34v124h-34zM232 22h34v156h-34z" />
    </g>
  ),
  "maths-10-trigonometry": (ink) => (
    <g stroke={ink} strokeWidth="8" fill="none" strokeLinejoin="round">
      <path d="M48 164H266V24z" />
      <path d="M238 164v-28h28" strokeWidth="5" />
      <path d="M112 164a64 64 0 0 0-10-34" strokeWidth="5" />
    </g>
  ),
  "physics-10-electricity": (ink) => (
    <path d="M182 6 88 108h56l-22 80 110-112h-60z" fill="#f4a620" stroke={ink} strokeWidth="6" strokeLinejoin="round" />
  ),
};

export function Cover({ subject, course = "" }: { subject: string; course?: string }) {
  const { ground, ink, draw: usual } = subjects[subject] ?? other;
  const draw = drawings[course] ?? usual;
  return (
    <svg className="cover" viewBox="0 0 320 194" preserveAspectRatio="xMidYMid slice" style={{ background: ground }} aria-hidden="true">
      {draw(ink)}
    </svg>
  );
}

/** EduNest's mark. The outer ring fills as [part] goes from 0 to 1. */
export function Nest({ part = 1, size = 40 }: { part?: number; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeWidth="4.5" aria-hidden="true">
      <path d="M5 22a19 19 0 0 0 38 0" stroke="currentColor" opacity=".28" />
      <path d="M5 22a19 19 0 0 0 38 0" stroke="#f4a620" pathLength="1" strokeDasharray={`${part} 2`} opacity={part > 0 ? 1 : 0} />
      <path d="M13.500 22a10.500 10.500 0 0 0 21 0" stroke="currentColor" />
      <circle cx="24" cy="17" r="5" fill="#f4a620" />
    </svg>
  );
}

const icons = {
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
  courses: "M4 5h7v14H4zM13 5h7v14h-7z",
  library: "M12 6C10 4.500 7 4 3 4v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14",
  chances: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  progress: "M4 20h16M7 20v-6M12 20V6M17 20V10",
};
export type IconName = keyof typeof icons;
export function Icon({ name }: { name: IconName }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}
