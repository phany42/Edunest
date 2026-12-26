import type { Stream } from "./suggest";

/** The subjects behind the letters. */
export const streamNames: Record<Stream, string> = {
  MPC: "Maths, Physics, Chemistry",
  BiPC: "Biology, Physics, Chemistry",
  MBiPC: "Maths, Biology, Physics, Chemistry",
  MEC: "Maths, Economics, Commerce",
  CEC: "Civics, Economics, Commerce",
};
