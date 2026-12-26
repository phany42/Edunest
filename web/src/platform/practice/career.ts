import { type ExamSubject, examSubjects, type Marks, type Stream } from "../../career/suggest";
import { careerExam } from "../../content/careerExam";
import type { CareerResult, Question } from "../types";

export const careerQuestions = (): (Question & { subject: ExamSubject })[] =>
  careerExam.map(({ subject, prompt, options }, i) => ({ id: String(i), subject, prompt, options }));

/** A question without an answer counts as wrong. */
export function markCareerExam(answers: Record<string, number>, likes: Stream[]): CareerResult {
  const right = (subject: ExamSubject) => {
    const asked = careerExam.map((q, i) => ({ ...q, correct: answers[i] === q.answer })).filter((q) => q.subject === subject);
    return Math.round((100 * asked.filter((q) => q.correct).length) / asked.length);
  };
  const marks = Object.fromEntries(examSubjects.map((subject) => [subject, right(subject)])) as Marks;
  return { marks, likes, takenOn: new Date().toISOString() };
}
