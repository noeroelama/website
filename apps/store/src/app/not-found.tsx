import type { Metadata } from "next";
import { ERROR_COPY, ErrorPage } from "@website/ui";

export const metadata: Metadata = { title: ERROR_COPY[404].title };

export default function NotFound() {
  return <ErrorPage status={404} />;
}
