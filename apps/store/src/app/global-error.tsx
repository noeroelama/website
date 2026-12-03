"use client";

import { Poppins } from "next/font/google";
import { RouteError } from "@website/ui";
import "@website/ui/styles.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

export default function GlobalError(props: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <html lang="en" className={poppins.variable}>
      <body>
        <RouteError {...props} />
      </body>
    </html>
  );
}
