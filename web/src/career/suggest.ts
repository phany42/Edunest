export const examSubjects = ["Maths", "Physics", "Chemistry", "Biology", "Commerce", "Social"] as const;
export type ExamSubject = (typeof examSubjects)[number];
export const streams = ["MPC", "BiPC", "MBiPC", "MEC", "CEC"] as const;
export type Stream = (typeof streams)[number];
/** Percent right in each part of the career exam. */
export type Marks = Record<ExamSubject, number>;

/** How much each subject matters for a stream, in percent. */
const weights: Record<Stream, Partial<Marks>> = {
  MPC: { Maths: 50, Physics: 25, Chemistry: 25 },
  BiPC: { Biology: 50, Physics: 25, Chemistry: 25 },
  MBiPC: { Maths: 30, Biology: 30, Physics: 20, Chemistry: 20 },
  MEC: { Commerce: 60, Maths: 40 },
  CEC: { Commerce: 60, Social: 40 },
};
const LIKED = 10;

/** Every stream with how well it fits, best first. Equal fits keep the order above. */
export function suggest(marks: Marks, likes: readonly Stream[]): { stream: Stream; fit: number }[] {
  return streams
    .map((stream) => {
      // Whole numbers until the end, so that 82.5 is not lost to rounding on the way.
      const sum = Object.entries(weights[stream]).reduce((n, [subject, weight]) => n + weight * marks[subject as ExamSubject], 0);
      return { stream, fit: Math.min(100, Math.round(sum / 100) + (likes.includes(stream) ? LIKED : 0)) };
    })
    .sort((a, b) => b.fit - a.fit);
}

/** The two best subjects, for explaining a suggestion. */
export const strongest = (marks: Marks): ExamSubject[] => [...examSubjects].sort((a, b) => marks[b] - marks[a]).slice(0, 2);
