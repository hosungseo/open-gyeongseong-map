import { type ReactNode, useId } from "react";

/** A word that explains itself when pointed at or reached by keyboard. */
export default function Term({ children, text, up }: { children: ReactNode; text: string; up?: boolean }) {
  const id = useId();
  return <span className={up ? "term up" : "term"} tabIndex={0} aria-describedby={id}>{children}<span role="tooltip" id={id}>{text}</span></span>;
}
