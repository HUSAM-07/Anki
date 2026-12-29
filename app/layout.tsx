import { themeScript } from "../lib/theme.mjs";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Anki — First Principles",
  description: "Learn deeply. Remember deliberately. Build something.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          rel="preload"
          href="/type/source-serif-4.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
