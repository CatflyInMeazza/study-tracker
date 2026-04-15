import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Study Tracker ⭐",
  description: "Track your daily study goals and earn Switch time!",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-gradient-to-br from-blue-50 to-purple-50">
        {children}
      </body>
    </html>
  );
}
