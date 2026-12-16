import { Inter, Inter_Tight } from "next/font/google"

// Inter is the Seline body/UI workhorse (DESIGN.md); Inter Tight substitutes
// for Roobert at display sizes.
export const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
})

export const interTight = Inter_Tight({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter-tight",
})
