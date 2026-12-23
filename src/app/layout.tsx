import {SiteTools} from "@/components/site-tools";
import { ConfirmationProvider } from "@/components/confirmation-provider";
import { cookies } from "next/headers";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { languageCode } from "@/lib/languages";
import { LanguageProvider } from "@/context/language-context";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CurrencyProvider } from "@/context/currency-context";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CompareTray } from "@/components/compare-tray";
import { FloatingAILauncher } from "@/components/floating-ai-launcher";
import { QuoteModal } from "@/components/quote-modal";
import { PageHeadingProvider } from "@/components/page-heading";
import { FeedbackProvider } from "@/components/feedback";
import { RegionalPreferences } from "@/components/regional-preferences";
import { PublicEnquiryRail } from "@/components/care-contact";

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
  title: "MedBridge India | Care Planning, Specialists & Recovery Support",
  description:
    "Explore hospital and specialist listings, request itemised estimates, arrange consultations and keep your care records connected through recovery.",
  icons: {
    icon: "/medbridge-logo.webp",
    shortcut: "/medbridge-logo.webp",
    apple: "/medbridge-logo.webp",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const language = languageCode(
    (await cookies()).get("medbridge_language")?.value,
  );
  const supplemental=language==="en"?{}:await readFile(path.join(process.cwd(),"public/locales/supplement",language+".json"),"utf8").then(s=>JSON.parse(s)).catch(()=>({}));
  const messages =
    language === "en"
      ? {}
      : JSON.parse(
          await readFile(
            path.join(process.cwd(), "public/locales", language + ".json"),
            "utf8",
          ),
        );
  return (
    <html
      lang={language}
      dir={language === "ar" ? "rtl" : "ltr"}
      className={`${dmSans.variable} ${inter.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-white text-[#0B1F3A] antialiased">
        {/* Skip to main content accessibility link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:p-3 focus:bg-[#0B5C4C] focus:text-white focus:rounded-lg focus:shadow-sm"
        >
          Skip to main content
        </a>

        <LanguageProvider initialLanguage={language} initialMessages={{...supplemental,...messages}}>
          <CurrencyProvider>
            <FeedbackProvider>
              <ConfirmationProvider>
                <PageHeadingProvider>
                  {/* Top Main Navigation (Sticky at top-0 flush) */}
                  <Navbar />
                  <RegionalPreferences />

                  {/* Main Content Area */}
                  <main id="main-content" className="flex-1">
                    {children}
                    <SiteTools/>
                  </main>

                  {/* Floating Side-by-Side Comparison Tray */}
                  <CompareTray />

                  {/* Floating Bottom-Right AI Care Assistant Launcher */}
                  <FloatingAILauncher />
                  <PublicEnquiryRail />

                  {/* Universal Medical Report & Itemized Quote Modal */}
                  <QuoteModal />

                  {/* Global Footer */}
                  <Footer />
                </PageHeadingProvider>
              </ConfirmationProvider>
            </FeedbackProvider>
          </CurrencyProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
