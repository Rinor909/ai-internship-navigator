import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Internship Navigator",
  description:
    "AI agent that audits your CV, finds matching internships with LinkedIn deep-links, and tailors your CV per role.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-zinc-50 text-zinc-900">{children}</body>
    </html>
  );
}
