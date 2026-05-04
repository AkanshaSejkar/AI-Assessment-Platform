// Root layout — wraps every page with global styles and font
// Sets the page title and meta description shown in browser tabs

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter is a clean, readable font well-suited for interview/assessment UIs
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter", // exposed as a CSS variable for Tailwind
});

export const metadata: Metadata = {
  title: "AI Assessment Platform",
  description: "Upload your resume and take a personalised AI-generated technical assessment.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      {/* Apply the font variable and Tailwind antialiasing globally */}
      <body className={`${inter.variable} font-sans antialiased bg-gray-50 text-gray-900`}>
        {children}
      </body>
    </html>
  );
}
