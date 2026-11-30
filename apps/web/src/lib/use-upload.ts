"use client";

import { useCallback, useState } from "react";
import { sendWithProgress } from "@website/ui";

/** Sends one file as the request body and tracks how much is sent, for `<UploadBar>`. */
export function useUpload() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const send = useCallback(
    async (
      url: string,
      file: Blob,
      options: { contentType?: string; headers?: Record<string, string> } = {},
    ) => {
      setProgress(0);
      setBusy(true);
      try {
        const result = await sendWithProgress(url, file, {
          contentType: options.contentType ?? (file.type || "application/octet-stream"),
          headers: options.headers ?? {},
          onProgress: setProgress,
        });
        // without a signal nothing cancels it; the branch only satisfies the type
        return result === "cancelled" ? { ok: false, status: 0, data: {} } : result;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return { send, busy, progress };
}
