import type { Metadata } from "next";
import "@fontsource/baloo-2/latin-700.css";
import "@fontsource/baloo-2/latin-800.css";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource/mukta/latin-700.css";
import "@fontsource/mukta/devanagari-400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "PitchAkhada",
  description: "Apna dhandha 3 AI investors ko pitch karo. Number galat bola to Jhol Meter pakad lega.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="hi-Latn"><body>{children}</body></html>;
}
