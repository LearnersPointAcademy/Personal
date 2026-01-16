import "./globals.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CHRP Redesign (Next.js)",
  description: "Local copy of CHRP page for redesign work.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

