import localFont from "next/font/local";
import { WORDS } from "@/lib/words";
import "./globals.css";

const pretendard = localFont({
  src: [
    { path: "./fonts/PretendardGOV-Regular.subset.woff2", weight: "400", style: "normal" },
    { path: "./fonts/PretendardGOV-Medium.subset.woff2", weight: "500", style: "normal" },
    { path: "./fonts/PretendardGOV-Bold.subset.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-pretendard",
  display: "swap",
});

// Noto Sans CJK JP (SIL Open Font License, fonts/NotoSansJP-LICENSE.txt), cut down to the letters of this screen by scripts/font_ja.py; fetched only when Japanese is on
const noto = localFont({ src: "./fonts/NotoSansJP.subset.woff2", weight: "400 700", variable: "--font-ja", display: "swap", preload: false });

/** Before the first picture: a Japanese or English address waits, unseen, for the page to take over its language (App.tsx). */
const TITLES = { ja: `${WORDS.title[1]} | ${WORDS.subtitle[1]}`, en: `${WORDS.title[2]} | ${WORDS.subtitle[2]}` };
const EARLY = `const l=new URLSearchParams(location.search).get("lang"),t=${JSON.stringify(TITLES)};if(l==="ja"||l==="en"){document.documentElement.lang=l;document.documentElement.setAttribute("data-wait","");document.title=t[l]}`;

/** The published copy is a trial address: ask search engines to stay out (vercel.json sends the same as a header). */
export const metadata = process.env.NEXT_PUBLIC_PUBLISH === "1" ? { robots: { index: false, follow: false, noarchive: true } } : {};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${noto.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: EARLY }} /></head>
      <body>{children}</body>
    </html>
  );
}
