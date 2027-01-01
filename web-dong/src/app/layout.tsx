import localFont from "next/font/local";
import { JSON_LD, SITE } from "@/lib/seo";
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
// Same-origin Vercel Web Analytics: load only on production Vercel hosts so local servers and verify runs never hit a 404.
const VA = `(function(){var h=location.hostname;if(h!=="gyeongseong.seohosung.com"&&h!=="open-gyeongseong-map.vercel.app")return;window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};var s=document.createElement("script");s.defer=true;s.src="/_vercel/insights/script.js";document.head.appendChild(s);})();`;

const CARD_TITLE = WORDS.title.join(" · "), CARD_TEXT = WORDS.subtitle.join(" · ");
const card = { url: "/og.jpg", width: 1200, height: 630, alt: CARD_TITLE };

export const metadata = {
  metadataBase: new URL(SITE),
  title: `${WORDS.title[0]} | ${WORDS.subtitle[0]}`,
  description: WORDS.about[0],
  alternates: {
    canonical: `${SITE}/`,
    languages: {
      ko: `${SITE}/`,
      ja: `${SITE}/?lang=ja`,
      en: `${SITE}/?lang=en`,
      "x-default": `${SITE}/`,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
  },
  openGraph: { type: "website" as const, url: `${SITE}/`, siteName: CARD_TITLE, title: CARD_TITLE, description: CARD_TEXT, images: [card] },
  twitter: { card: "summary_large_image" as const, title: CARD_TITLE, description: CARD_TEXT, images: [card.url] },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${pretendard.variable} ${noto.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
        <script dangerouslySetInnerHTML={{ __html: VA }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
