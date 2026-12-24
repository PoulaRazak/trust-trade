import { Geist, Noto_Sans_Arabic } from "next/font/google";

const latin = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  // The generated Arial-based fallback has Arabic glyphs and would shadow the Arabic face.
  adjustFontFallback: false,
});

const arabic = Noto_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
});

export const fontVariables = `${latin.variable} ${arabic.variable}`;
