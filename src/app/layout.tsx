import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dmflow — DM Automation Platform",
  description: "Instagram & Facebook DM automation with AI",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="bg-gray-950 text-white antialiased">{children}</body>
    </html>
  );
}
