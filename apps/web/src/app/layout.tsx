import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { PageScrollbar, RouteProgress, SmoothScroll, WebVitals } from "@website/ui";
import "@website/ui/styles.css";
import "./globals.css";
import { PageViewTracker } from "@/components/page-view-tracker";
import { SiteFooter, SiteHeader } from "@/components/site-frame";
import { Localized } from "@/i18n/localized";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: { default: "PPIDK Asia dan Oseania", template: "%s · PPIDK Asia dan Oseania" },
  description: "PERHIMPUNAN PELAJAR INDONESIA DUNIA KAWASAN ASIA DAN OSEANIA",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <PageViewTracker />
        <Suspense fallback={null}>
          <RouteProgress />
          <WebVitals />
        </Suspense>
        <PageScrollbar />
        <SmoothScroll />
        <Localized render={(t) => <SiteHeader t={t} />} />
        <Suspense fallback={<main aria-busy="true" />}>{children}</Suspense>
        <Localized render={(t) => <SiteFooter t={t} />} />
      </body>
    </html>
  );
}
