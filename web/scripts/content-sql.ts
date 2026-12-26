// Writes the starting courses and the career exam in src/content into database migrations.
import { writeFileSync } from "node:fs";
import { careerExam } from "../src/content/careerExam.ts";
import { colleges } from "../src/content/colleges.ts";
import { allCourses as courses } from "../src/content/courses.ts";
import { jobs, scholarships } from "../src/content/links.ts";
import type { Opportunity } from "../src/platform/types.ts";

const text = (value: string | null | undefined) => (value == null ? "null" : `'${value.replaceAll("'", "''")}'`);
const list = (values: readonly string[]) => `array[${values.map(text).join(", ")}]::text[]`;
const migration = (name: string, lines: string[], from = "courses.ts") => {
  const heading = `-- Made by web/scripts/content-sql.ts from web/src/content/${from}. Do not edit by hand.`;
  writeFileSync(new URL(`../../supabase/migrations/${name}.sql`, import.meta.url), [heading, "", ...lines].join("\n") + "\n");
};

const lines: string[] = [];
courses.forEach((course, c) => {
  const { id, title, subject, level, about } = course;
  lines.push(
    "insert into public.courses (id, title, subject, level, about, position, published) values",
    `    (${[id, title, subject, level, about].map(text).join(", ")}, ${c}, ${course.published ?? true});`,
  );
  course.lessons.forEach((lesson, l) => {
    lines.push(
      "insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values",
      `    (${text(lesson.id)}, ${text(id)}, ${text(lesson.chapter)}, ${text(lesson.title)}, ${lesson.minutes}, ${text(lesson.video)}, ${text(lesson.notes)}, ${l});`,
    );
    if (lesson.questions.length === 0) return;
    lines.push(
      "insert into public.questions (lesson_id, position, prompt, options, answer, why) values",
      lesson.questions
        .map((q, i) => `    (${text(lesson.id)}, ${i}, ${text(q.prompt)}, array[${q.options.map(text).join(", ")}], ${q.answer}, ${text(q.why)})`)
        .join(",\n") + ";",
    );
  });
});
migration("20261226090100_starting_courses", lines);

// The column came later than the courses, so this is a migration of its own.
migration(
  "20261227090100_course_domains",
  courses.filter((c) => c.domain !== "study").map((c) => `update public.courses set domain = ${text(c.domain)} where id = ${text(c.id)};`),
);

migration("20261227100100_terms", [
  "insert into public.terms (lesson_id, term, meaning) values",
  courses
    .flatMap((c) => c.lessons.flatMap((l) => l.terms.map((t) => `    (${text(l.id)}, ${text(t.term)}, ${text(t.meaning)})`)))
    .join(",\n") + ";",
]);

migration(
  "20261227160100_starting_phrases",
  courses.flatMap((c) =>
    c.lessons
      .filter((l) => l.phrases)
      .map((l) => `update public.lessons set phrases = ${text(JSON.stringify(l.phrases))} where id = ${text(l.id)};`),
  ),
);

const exam = [
  "insert into public.career_questions (subject, position, prompt, options, answer, why) values",
  careerExam
    .map((q, i) => `    (${text(q.subject)}, ${i}, ${text(q.prompt)}, array[${q.options.map(text).join(", ")}], ${q.answer}, ${text(q.why)})`)
    .join(",\n") + ";",
];
migration("20261227120100_career_questions", exam, "careerExam.ts");

const openings = [
  "insert into public.colleges (title, city, state, courses, streams, url, source_name, checked_on, published) values",
  colleges
    .map(({ name, city, state, courses, streams, url, source, checkedOn }) => {
      const [title, town, area, link, from, checked] = [name, city, state, url, source, checkedOn].map(text);
      return `    (${[title, town, area, list(courses), list(streams), link, from, checked].join(", ")}, true)`;
    })
    .join(",\n") + ";",
  "",
  ...listed(scholarships),
];
migration("20261227130100_starting_colleges", openings, "colleges.ts and links.ts");
migration("20261227140100_starting_jobs", listed(jobs), "links.ts");

function listed(items: Opportunity[]) {
  const columns = "kind, title, organisation, eligibility, fee, deadline, url, source_name, checked_on, region, sector, stages, published_on, published";
  const rows = items.map((o) => {
    const facts = [o.kind, o.title, o.organisation, o.eligibility, o.fee, o.deadline, o.url, o.organisation, o.checkedOn, o.region, o.sector];
    return `    (${[...facts.map(text), list(o.stages), text(o.publishedOn)].join(", ")}, true)`;
  });
  return [`insert into public.opportunities (${columns}) values`, rows.join(",\n") + ";"];
}
