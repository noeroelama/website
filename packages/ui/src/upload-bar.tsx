"use client";

/**
 * Progress of a running upload, with an X when it can be cancelled. Shows only while `busy`;
 * put it under the upload's drop zone or button. Labels come from the app (it may translate them).
 */
export function UploadBar({
  upload,
  label = "Uploading…",
  cancelLabel = "Cancel upload",
}: {
  upload: { busy: boolean; progress: number; cancel?: () => void };
  label?: string;
  cancelLabel?: string;
}) {
  if (!upload.busy) return null;
  const percent = Math.round(upload.progress * 100);
  return (
    <div className="ui-upload-bar" role="status">
      <span className="ui-upload-bar__label">
        {label} {percent}%
      </span>
      <progress className="ui-upload-bar__track" max={100} value={percent} aria-label={label} />
      {upload.cancel && (
        <button
          type="button"
          className="ui-upload-bar__cancel"
          aria-label={cancelLabel}
          title={cancelLabel}
          onClick={upload.cancel}
        >
          <svg
            width={14}
            height={14}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
