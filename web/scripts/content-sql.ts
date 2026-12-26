// Writes the starting courses in src/content/courses.ts into a database migration.
import { writeFileSync } from "node:fs";
import { courses } from "../src/content/courses.ts";

const text = (value: string | undefined) => (value === undefined ? "null" : `'${value.replaceAll("'", "''")}'`);
const lines = ["-- Made by web/scripts/content-sql.ts from web/src/content/courses.ts. Do not edit by hand.", ""];
courses.forEach((course, c) => {
  const { id, title, subject, level, about } = course;
  lines.push(
    "insert into public.courses (id, title, subject, level, about, position, published) values",
    `    (${[id, title, subject, level, about].map(text).join(", ")}, ${c}, true);`,
  );
  course.lessons.forEach((lesson, l) => {
    lines.push(
      "insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values",
      `    (${text(lesson.id)}, ${text(id)}, ${text(lesson.chapter)}, ${text(lesson.title)}, ${lesson.minutes}, ${text(lesson.video)}, ${text(lesson.notes)}, ${l});`,
      "insert into public.questions (lesson_id, position, prompt, options, answer, why) values",
      lesson.questions
        .map((q, i) => `    (${text(lesson.id)}, ${i}, ${text(q.prompt)}, array[${q.options.map(text).join(", ")}], ${q.answer}, ${text(q.why)})`)
        .join(",\n") + ";",
    );
  });
});
writeFileSync(new URL("../../supabase/migrations/20261226090100_starting_courses.sql", import.meta.url), lines.join("\n") + "\n");
