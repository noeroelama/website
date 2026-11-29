import type { Metadata } from "next";
import { ERROR_COPY, ErrorPage } from "@website/ui";

export const metadata: Metadata = { title: ERROR_COPY[403].title };

export default function Forbidden() {
  return <ErrorPage status={403} />;
}
