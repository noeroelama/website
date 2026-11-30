"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/site-dialog";
import type { Dictionary } from "@/i18n/dictionaries";
import { respondOfferAction } from "./actions";

export function OfferButtons(props: { recruitmentId: string; labels: Dictionary["recruitment"] }) {
  const router = useRouter();
  const t = props.labels;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const respond = async (accept: boolean) => {
    setAsking(false);
    setBusy(true);
    const result = await respondOfferAction({ recruitmentId: props.recruitmentId, accept });
    setBusy(false);
    setMessage(
      result.ok
        ? accept
          ? t.acceptedMsg
          : t.declinedMsg
        : result.error === "refused"
          ? (result.message ?? t.failed)
          : t.failed,
    );
    if (result.ok) router.refresh();
  };
  return (
    <div className="site-filters">
      <button
        className="ui-button"
        type="button"
        disabled={busy}
        onClick={() => void respond(true)}
      >
        {t.accept}
      </button>
      <button className="ui-button" type="button" disabled={busy} onClick={() => setAsking(true)}>
        {t.decline}
      </button>
      {asking && (
        <ConfirmDialog
          title={`${t.decline}?`}
          back={t.back}
          confirm={t.decline}
          onConfirm={() => void respond(false)}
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
