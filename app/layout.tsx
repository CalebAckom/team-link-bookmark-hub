import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Team Link — Bookmark Hub",
  description: "A calm, private home for the links worth keeping.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
