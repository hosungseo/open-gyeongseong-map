"use client";

import NumberFlow, { type Format } from "@number-flow/react";
import { useLayoutEffect, useRef } from "react";
import { useLang } from "@/lib/lang";
import { n, pct, pct0 } from "@/lib/say";
import type { Lang } from "@/lib/words";
import { CURVE, TIME, css, still } from "@/lib/motion";

const AS: Record<string, { text: (lang: Lang, v: number | null) => string; round: (v: number) => number; format: Format; suffix: string }> = {
  n: { text: (_, v) => n(v ?? 0), round: (v) => Math.round(v * 10) / 10, format: { maximumFractionDigits: 1 }, suffix: "" },
  pct: { text: pct, round: (v) => Number(v.toFixed(1)), format: { minimumFractionDigits: 1, maximumFractionDigits: 1 }, suffix: "%" },
  pct0: { text: pct0, round: Math.round, format: { maximumFractionDigits: 0 }, suffix: "%" },
};
const timing = { duration: TIME.value * 1000, easing: css(CURVE.value) };

/**
 * A figure that rolls to its next value. The plain text always holds the final figure: it sets the
 * width, is what screen readers and copying get, and is all that is left once the digits stop.
 * Nothing rolls on first show, or to and from words ("less than 1%").
 */
export default function Num({ v, as = "n" }: { v: number | null; as?: "n" | "pct" | "pct0" }) {
  const box = useRef<HTMLSpanElement>(null), before = useRef<string | null>(null);
  const { text, round, format, suffix } = AS[as], now = text(useLang().lang, v), plain = /^[\d,.]+%?$/;
  useLayoutEffect(() => {
    const old = before.current, el = box.current!;
    before.current = now;
    if (old === null || old === now || !plain.test(old) || !plain.test(now) || still()) { el.classList.remove("rolling"); return; }
    el.classList.add("rolling");
    const end = setTimeout(() => el.classList.remove("rolling"), TIME.value * 1000 + 40);
    return () => clearTimeout(end);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);
  return (
    <span className="roll" ref={box}>
      <span>{now}</span>
      <span aria-hidden="true" className="digits"><NumberFlow isolate value={round(v ?? 0)} locales="ko-KR" format={format} suffix={suffix} transformTiming={timing} spinTiming={timing} opacityTiming={timing} /></span>
    </span>
  );
}
