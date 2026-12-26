import type { Stream } from "../career/suggest";
import type { College } from "../platform/types";

type Row = [name: string, city: string, state: string, courses: string[], streams: Stream[], url: string];
const science: Stream[] = ["MPC", "BiPC", "MBiPC"];
const all: Stream[] = [...science, "MEC", "CEC"];

// Courses as named on each college's own site. Run `npm run content` after a change.
export const colleges: College[] = (
  [
    ["IIT Hyderabad", "Sangareddy", "Telangana", ["B.Tech.", "B.Des."], ["MPC", "MBiPC"], "https://iith.ac.in/academics/under-graduate/"],
    ["IIT Tirupati", "Tirupati", "Andhra Pradesh", ["B.Tech."], ["MPC", "MBiPC"], "https://iittp.ac.in/btech"],
    ["NIT Warangal", "Warangal", "Telangana", ["B.Tech.", "Integrated M.Sc.", "B.Sc. B.Ed."], ["MPC", "MBiPC"], "https://www.nitw.ac.in/"],
    ["IIIT Hyderabad", "Hyderabad", "Telangana", ["B.Tech. in Computer Science", "B.Tech. in Electronics"], ["MPC", "MBiPC"], "https://www.iiit.ac.in/undergraduate/"],
    ["BITS Pilani, Hyderabad campus", "Hyderabad", "Telangana", ["B.E.", "B.Pharm.", "M.Sc."], science, "https://admissions.bits-pilani.ac.in/BITSAT_LP/index.html"],
    ["AIIMS Mangalagiri", "Mangalagiri", "Andhra Pradesh", ["MBBS", "B.Sc. Nursing", "Health technology degrees"], ["BiPC", "MBiPC"], "https://www.aiimsmangalagiri.edu.in/academic/course/"],
    ["Professor Jayashankar Telangana Agricultural University", "Hyderabad", "Telangana", ["B.Sc. Agriculture", "B.Sc. Horticulture", "B.Tech. Food Technology"], ["BiPC", "MBiPC"], "https://pjtau.edu.in/wp-content/uploads/2026/06/BiPC-UG_Prospectus-2026-27.pdf"],
    ["University of Hyderabad", "Hyderabad", "Telangana", ["Five-year M.Sc.", "Five-year M.A."], all, "https://uohyd.ac.in/cis/programmes/"],
    ["NALSAR University of Law", "Hyderabad", "Telangana", ["B.A. LL.B."], all, "https://nalsar.ac.in/programmes/undergraduate-study-in-law/"],
    ["Andhra Loyola College", "Vijayawada", "Andhra Pradesh", ["B.Sc.", "BCA", "BBA", "B.Com.", "B.A."], all, "https://www.andhraloyolacollege.ac.in/admisionnew.php"],
    ["Nizam College", "Hyderabad", "Telangana", ["B.Sc.", "BBA", "B.Com.", "B.A."], all, "https://nizamcollege.ac.in/Academics/academic-programmes.php"],
  ] as Row[]
).map(([name, city, state, courses, streams, url]) => ({ id: name, name, city, state, courses, streams, url, source: name, checkedOn: "2026-12-26" }));
