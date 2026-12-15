// lib/fonts.ts
import localFont from "next/font/local";
import { cn } from "@/lib/utils";

const inter = localFont({
  src: "../assets/fonts/inter-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
  preload: true
});

const geist = localFont({
  src: "../assets/fonts/geist-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-geist",
  display: "swap",
  preload: true
});

const outfit = localFont({
  src: "../assets/fonts/outfit-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-outfit",
  display: "swap",
  preload: true
});

const hankenGrotesk = localFont({
  src: "../assets/fonts/hanken-grotesk-latin.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-hanken-grotesk",
  display: "swap",
  preload: true
});

export const fontVariables = cn(
  geist.variable,
  inter.variable,
  outfit.variable,
  hankenGrotesk.variable
);
