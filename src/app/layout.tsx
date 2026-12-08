import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HSG InternPilot — AI Internship Navigator",
  description:
    "AI internship copilot for University of St. Gallen (HSG) students: CV audit, live LinkedIn & EU internship discovery, 1-click tailored CV preview, and voice interview practice.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-[#FAF8F4] text-[#1C1917] selection:bg-[#00802F]/15 selection:text-[#14532D]">
        {children}
      </body>
    </html>
  );
}
