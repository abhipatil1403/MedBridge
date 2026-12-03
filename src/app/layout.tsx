import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CurrencyProvider } from "@/context/currency-context";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CompareTray } from "@/components/compare-tray";
import { FloatingAILauncher } from "@/components/floating-ai-launcher";
import { QuoteModal } from "@/components/quote-modal";

const dmSans = localFont({
  src: "./fonts/dm-sans-latin-variable.woff2",
  weight: "100 1000",
  style: "normal",
  variable: "--font-dm-sans",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin-variable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title:
    "MedBridge India | Trusted Medical Tourism, Accredited Hospitals & Care Concierge",
  description:
    "Search 105+ JCI & NABH accredited hospitals, vetted Indian surgeons, non-binding transparent surgical cost packages, and AI-assisted medical visa logistics.",
  icons: {
    icon: "/medbridge-logo.webp",
    shortcut: "/medbridge-logo.webp",
    apple: "/medbridge-logo.webp",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${dmSans.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-[#0B1F3A] antialiased">
        {/* Skip to main content accessibility link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:p-3 focus:bg-[#0B5C4C] focus:text-white focus:rounded-lg focus:shadow-sm"
        >
          Skip to main content
        </a>

        <CurrencyProvider>
          {/* Top Main Navigation (Sticky at top-0 flush) */}
          <Navbar />

          {/* Main Content Area */}
          <main id="main-content" className="flex-1">
            {children}
          </main>

          {/* Floating Side-by-Side Comparison Tray */}
          <CompareTray />

          {/* Floating Bottom-Right AI Care Assistant Launcher */}
          <FloatingAILauncher />

          {/* Universal Medical Report & Itemized Quote Modal */}
          <QuoteModal />

          {/* Global Footer */}
          <Footer />
        </CurrencyProvider>
      </body>
    </html>
  );
}
