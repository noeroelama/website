"use client";

import { RouteError } from "@website/ui";

export default function PageError(props: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <RouteError {...props} />;
}
