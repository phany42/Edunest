import { courses } from "../../content/courses";
import { type PlayKind, Problem, type RankRow, type Round, type RoundResult } from "../types";

export type Answer = { item: string; kind: "question" | "term"; subject: string; level: string; correct: boolean; at: string };
export type Player = {
  id: string;
  level: string;
  leaderboardName: string | null;
  completed: Record<string, string>;
  answers: Answer[];
  round: { id: string; items: string[] } | null;
};

type Item = { id: string; lesson: string; subject: string; prompt: string; why: string } & (
  | { kind: "question"; options: string[]; answer: number }
  | { kind: "term"; answer: string }
);
const items: Item[] = courses.flatMap((course) =>
  course.lessons.flatMap((lesson): Item[] => {
    const from = { lesson: lesson.id, subject: course.subject };
    return [
      ...lesson.questions.map((q, i) => ({ ...q, ...from, kind: "question" as const, id: `${lesson.id}:${i}` })),
      ...lesson.terms.map((t) => ({ ...from, kind: "term" as const, id: `${lesson.id}:${t.term}`, prompt: t.meaning, answer: t.term, why: "" })),
    ];
  }),
);
const byId = new Map(items.map((item) => [item.id, item]));

const DAY = 86_400_000;
export const indianDay = (time: number) => new Date(time).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

function shuffled<T>(list: readonly T[]): T[] {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}
function mixedLetters(word: string): string {
  let mixed = word;
  while (mixed === word) mixed = shuffled([...word]).join("");
  return mixed;
}

function mistakes(player: Player): Item[] {
  const latest = new Map(player.answers.map((a) => [a.item, a.correct]));
  return items.filter((item) => item.kind === "question" && latest.get(item.id) === false);
}

export function startRound(player: Player, kind: PlayKind, subject: string | null): Round | null {
  const from =
    kind === "mistakes" ? mistakes(player) : items.filter((i) => i.lesson in player.completed && i.kind === (kind === "quiz" ? "question" : "term"));
  const picked = shuffled(from.filter((i) => !subject || i.subject === subject)).slice(0, kind === "words" ? 5 : 10);
  if (picked.length === 0) return null;
  player.round = { id: crypto.randomUUID(), items: picked.map((i) => i.id) };
  return {
    id: player.round.id,
    kind,
    items: picked.map((i) => ({
      id: i.id,
      prompt: i.prompt,
      ...(i.kind === "question" ? { options: i.options } : { letters: mixedLetters(i.answer) }),
    })),
  };
}

export function finishRound(player: Player, id: string, answers: Record<string, string | number>): RoundResult {
  if (player.round?.id !== id) throw new Problem("This round is already finished");
  const asked = player.round.items.map((item) => byId.get(item)!);
  player.round = null;
  const before = pointsOf(player, player.level, null);
  const results = asked.map((item) => {
    const given = answers[item.id];
    const correct = item.kind === "question" ? given === item.answer : String(given ?? "").replace(/\s/g, "").toLowerCase() === item.answer;
    remember(player, item.id, correct);
    return { id: item.id, correct, answer: item.kind === "question" ? item.options[item.answer] : item.answer, why: item.why };
  });
  return {
    points: pointsOf(player, player.level, null) - before,
    right: results.filter((r) => r.correct).length,
    total: results.length,
    results,
  };
}

/** Keeps one answer for points and for mistakes. */
export function remember(player: Pick<Player, "answers" | "level">, id: string, correct: boolean, at = new Date().toISOString()) {
  const item = byId.get(id)!;
  player.answers.push({ item: id, kind: item.kind, subject: item.subject, level: player.level, correct, at });
}

/** The same rule as private.week_points in the database: once a week, and only if the first answer that day was right. */
function pointsOf(player: Player, level: string, subject: string | null): number {
  const firsts = new Map<string, Answer>();
  for (const answer of player.answers) {
    const time = Date.parse(answer.at);
    const key = `${answer.item} ${indianDay(time)}`;
    if (time > Date.now() - 7 * DAY && !firsts.has(key)) firsts.set(key, answer);
  }
  const counted = new Map([...firsts.values()].filter((a) => a.correct && a.level === level).map((a) => [a.item, a]));
  return [...counted.values()].filter((a) => !subject || a.subject === subject).reduce((n, a) => n + (a.kind === "question" ? 10 : 5), 0);
}

function places(players: Player[], level: string, subject: string | null) {
  const scored = players.map((player) => ({ player, points: pointsOf(player, level, subject) })).filter((p) => p.points > 0);
  return scored
    .map((p) => ({ ...p, place: 1 + scored.filter((other) => other.points > p.points).length }))
    .sort((a, b) => a.place - b.place);
}

export const ranks = (players: Player[], me: Player, subject: string | null): RankRow[] =>
  places(players, me.level, subject)
    .filter((p) => p.player === me || p.player.leaderboardName !== null)
    .map((p) => ({ place: p.place, name: p.player.leaderboardName ?? "", points: p.points, isMe: p.player === me }));

export function myRank(players: Player[], me: Player) {
  const all = places(players, me.level, null);
  const mine = all.find((p) => p.player === me);
  return mine ? { place: mine.place, of: all.length, points: mine.points } : null;
}

/** Subjects under 60 percent over the last 30 days, weakest first. A few answers say too little. */
export function strengthen(player: Player) {
  const recent = player.answers.filter((a) => Date.parse(a.at) > Date.now() - 30 * DAY);
  return [...new Set(recent.map((a) => a.subject))]
    .map((subject) => {
      const mine = recent.filter((a) => a.subject === subject);
      return { subject, answers: mine.length, percent: Math.round((100 * mine.filter((a) => a.correct).length) / mine.length) };
    })
    .filter((s) => s.answers >= 5 && s.percent < 60)
    .sort((a, b) => a.percent - b.percent || a.subject.localeCompare(b.subject))
    .map(({ subject, percent }) => ({ subject, percent }));
}

/** Days in a row, ending today or yesterday, with at least 10 minutes of study. */
export function streak(sessions: { startedAt: string; studiedMs: number }[]): number {
  const perDay = new Map<string, number>();
  for (const s of sessions) {
    const day = indianDay(Date.parse(s.startedAt));
    perDay.set(day, (perDay.get(day) ?? 0) + s.studiedMs);
  }
  const studied = (daysAgo: number) => (perDay.get(indianDay(Date.now() - daysAgo * DAY)) ?? 0) >= 600_000;
  const start = studied(0) ? 0 : 1;
  let days = 0;
  while (studied(start + days)) days++;
  return days;
}
