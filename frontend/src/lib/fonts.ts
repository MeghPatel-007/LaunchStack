import { Inter, Inter_Tight } from "next/font/google"

// Roobert is the DESIGN.md display/heading font (weight 400, tight tracking).
// Unavailable on Google Fonts; Inter Tight is the explicit substitute per DESIGN.md.
// Inter is the body/UI workhorse.
export const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
})

export const interTight = Inter_Tight({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter-tight",
  weight: ["400", "500"],
})
