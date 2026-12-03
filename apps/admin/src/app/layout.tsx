import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { PageScrollbar, RouteProgress, SmoothScroll, WebVitals } from "@website/ui";
import "@website/ui/styles.css";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <Suspense fallback={null}>
          <RouteProgress />
          <WebVitals />
        </Suspense>
        <PageScrollbar />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
