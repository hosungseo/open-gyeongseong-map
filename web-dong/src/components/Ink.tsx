"use client";

import * as m from "motion/react-m";
import { CURVE, TIME } from "@/lib/motion";

/** The dark ground of the chosen button; it travels from the last choice to the new one. */
export default function Ink({ group, on }: { group: string; on: boolean }) {
  // layoutDependency: only a new choice moves it, not a row that wraps when the panel opens
  return on ? <m.i aria-hidden className="ink" layoutId={group} layoutDependency={on} transition={{ duration: TIME.value, ease: CURVE.value }} /> : null;
}
