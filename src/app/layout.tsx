import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { CommandPalette } from "@/components/layout/command-palette";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { SignalATSProvider } from "@/context/signal-ats-context";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SignalATS — Explainable AI Resume Analyzer & Tailor Suite",
    template: "%s | SignalATS",
  },
  description:
    "Parse PDF or DOCX resumes in memory, score alignment with a transparent weighted TypeScript engine, tailor truthfully to target roles, and export selectable ATS-compliant vector PDFs.",
};

export const viewport: Viewport = {
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#060b10" },
    { media: "(prefers-color-scheme: light)", color: "#f2f6f8" },
  ],
};

// Default to dark spatial glassmorphic mode unless the user explicitly saved "light"
const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("signalats-theme");var m=document.querySelector('meta[name="color-scheme"]');var d=s!=="light";if(m){m.content=d?"dark":"light";}document.documentElement.classList.toggle("dark",d);}catch(e){document.documentElement.classList.add("dark");}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable} dark`}
    >
      <head>
        <meta name="color-scheme" content="dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="relative flex min-h-dvh flex-col text-ink antialiased selection:bg-teal-400/20 selection:text-teal-200">
        <div className="spatial-backdrop" aria-hidden="true" />
        <div className="spatial-noise" aria-hidden="true" />

        <a
          href="#main-content"
          className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-lg focus:ring-2 focus:ring-brand"
        >
          Skip to main content
        </a>

        <SignalATSProvider>
          <div className="relative z-10 flex min-h-dvh flex-col">
            <Navbar />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <CommandPalette />
          </div>
        </SignalATSProvider>
      </body>
    </html>
  );
}
