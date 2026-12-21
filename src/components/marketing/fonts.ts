import { Instrument_Serif } from "next/font/google";

/** Serif italic accents ("V jednom kalendáři.", "Dva příspěvky.") from the website design. */
export const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: "italic",
  subsets: ["latin", "latin-ext"],
});

/** Wrapper class for every website and sign-in page (exposes --font-instrument-serif). */
export const webFontClass = instrumentSerif.variable;
