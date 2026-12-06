import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";

/** Body and display text (`font-display`). */
export const ibm = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-ibm",
  weight: ["400", "500", "600", "700"],
});

/** Monospace accents such as article highlights (`font-special`). */
export const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-ibm-mono",
  weight: ["400"],
  style: ["normal", "italic"],
});
