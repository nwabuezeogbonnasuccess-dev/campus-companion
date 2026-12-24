import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import { AppNav } from "@/components/AppNav";
import { AppUpdates } from "@/components/AppUpdates";
import { VisitLog } from "@/components/VisitLog";
import { brand } from "@/lib/brand";
import { themeScript } from "@/lib/theme";
import "./globals.css";

// Headlines: bold and characterful. Body text: designed for easy reading.
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
});

const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  // Next.js has no size data for this newer font, so name the stand-in fonts ourselves.
  adjustFontFallback: false,
  fallback: ["system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  applicationName: brand.name,
  title: {
    default: brand.name,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: brand.name,
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: brand.colors.page,
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${atkinson.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the student's saved theme before anything is drawn. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Registers the service worker that makes the app installable and offline-ready.
            Switched off during development so old cached files never confuse testing. */}
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === "development"}
          reloadOnOnline={false}
          cacheOnNavigation
        >
          <AppUpdates />
          <VisitLog />
          <AppNav />
          <main className="flex flex-1 flex-col">{children}</main>
        </SerwistProvider>
      </body>
    </html>
  );
}
