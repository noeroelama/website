"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/site-dialog";
import type { Dictionary } from "@/i18n/dictionaries";
import { withdrawApplicationAction } from "./actions";

export function WithdrawButton(props: {
  recruitmentId: string;
  labels: Dictionary["recruitment"];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const t = props.labels;
  const withdraw = async () => {
    setAsking(false);
    setBusy(true);
    const result = await withdrawApplicationAction({ recruitmentId: props.recruitmentId });
    setBusy(false);
    setMessage(result.ok ? t.withdrawn : result.error === "locked" ? t.locked : t.failed);
    if (result.ok) router.refresh();
  };
  return (
    <div>
      <button className="ui-button" type="button" disabled={busy} onClick={() => setAsking(true)}>
        {t.withdraw}
      </button>
      {asking && (
        <ConfirmDialog
          title={`${t.withdraw}?`}
          back={t.back}
          confirm={t.withdraw}
          onConfirm={() => void withdraw()}
          onClose={() => setAsking(false)}
        />
      )}
      {message && (
        <p role="status" className="ui-message">
          {message}
        </p>
      )}
    </div>
  );
}
