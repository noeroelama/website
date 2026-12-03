"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { FieldIcon } from "@/components/site-field-icon";

/** A popup on the native `<dialog>`: Escape and the backdrop close it, focus stays inside. */
export function SiteDialog(props: {
  title: string;
  intro?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="site-settings-dialog"
      aria-labelledby="settings-dialog-title"
      onClose={props.onClose}
    >
      <h2 id="settings-dialog-title">{props.title}</h2>
      {props.intro && <p className="site-settings-dialog__intro">{props.intro}</p>}
      {props.children}
    </dialog>
  );
}

/** Asks before a step that cannot be undone (instead of the browser's `window.confirm`). */
export function ConfirmDialog(props: {
  title: string;
  intro?: ReactNode;
  back: string;
  confirm: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <SiteDialog title={props.title} intro={props.intro} onClose={props.onClose}>
      {props.children}
      <div className="site-settings-dialog__actions">
        <button type="button" className="site-settings-button" onClick={props.onClose}>
          <FieldIcon name="back" className="site-settings-icon" />
          {props.back}
        </button>
        <button
          type="button"
          className="site-settings-button"
          data-tone="danger"
          disabled={props.busy}
          onClick={props.onConfirm}
        >
          {props.confirm}
        </button>
      </div>
    </SiteDialog>
  );
}
