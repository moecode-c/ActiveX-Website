import type { Metadata, Viewport } from "next";
import { Anton, Barlow_Condensed, Inter } from "next/font/google";
import { ToastProvider } from "@/components/ui/overlays";
import { RouteTransition } from "@/components/route-transition";
import { themeScript } from "@/components/theme-toggle";
import { extensionGuardScript } from "@/lib/extension-guard";
import { CLUB } from "@/lib/constants";
import "./globals.css";

/**
 * Three faces, three jobs.
 *
 * Anton is the poster face — one weight, very condensed, built to be set
 * enormous. Barlow Condensed does the broadcast furniture: nav, labels,
 * table heads, anything uppercase and tracked out. Inter carries the
 * paragraphs, because neither of the other two is comfortable to read.
 */

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-condensed",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: `${CLUB.name} — ${CLUB.university}`,
    template: `%s · ${CLUB.name}`,
  },
  description:
    "ActiveX is the sports club at MIU. Train, compete, volunteer and climb the leaderboard. You didn't quit. You paused.",
  openGraph: {
    title: `${CLUB.name} Sports Club`,
    description: "Train. Compete. Level up. The ActiveX club platform at MIU.",
    type: "website",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F3EE" },
    { media: "(prefers-color-scheme: dark)", color: "#07091C" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        {/* Must come first: it has to be in place before the body is parsed
            and extensions start writing to the tree. */}
        <script dangerouslySetInnerHTML={{ __html: extensionGuardScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Scroll reveals start hidden and are animated in by script. Without
            JavaScript — including for crawlers — show everything instead. */}
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </head>
      <body
        className={`${inter.variable} ${anton.variable} ${barlow.variable} antialiased`}
      >
        <ToastProvider>
          <RouteTransition />
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
