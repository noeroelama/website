"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
  type ReactNode,
} from "react";
import { ERROR_COPY, type ErrorStatus } from "./error-copy";

const LINE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Line-art drawings, one per state (viewBox 160 × 120). */
const ART: Record<ErrorStatus, ReactNode> = {
  403: (
    <g {...LINE}>
      <path d="M58 54V40a22 22 0 0 1 44 0v14" />
      <rect className="ui-error-fill" x="44" y="54" width="72" height="52" rx="12" />
      <circle cx="80" cy="76" r="6" />
      <path d="M80 82v10" />
    </g>
  ),
  404: (
    <g {...LINE}>
      <circle className="ui-error-fill" cx="70" cy="54" r="32" />
      <path d="M93 77l26 26" strokeWidth="8" />
      <path d="M60 46a10 10 0 1 1 14 9c-3 2-4 4-4 8" />
      <path d="M70 72v0.5" strokeWidth="4" />
    </g>
  ),
  410: (
    <g {...LINE}>
      <path d="M52 16h56M52 104h56" />
      <path d="M60 16c0 26 20 30 20 44s-20 18-20 44M100 16c0 26-20 30-20 44s20 18 20 44" />
      <path className="ui-error-fill" d="M64 102c3-12 16-18 16-18s13 6 16 18z" />
      <path d="M80 60v14" strokeDasharray="2 6" />
    </g>
  ),
  500: (
    <g {...LINE}>
      <path d="M6 62h14" />
      <rect className="ui-error-fill" x="20" y="46" width="34" height="32" rx="8" />
      <path d="M54 55h12M54 69h12" />
      <rect className="ui-error-fill" x="100" y="40" width="48" height="44" rx="10" />
      <path d="M116 56v12M132 56v12" />
      <path d="M84 40l-6 12h10l-6 12" />
    </g>
  ),
  offline: (
    <g {...LINE}>
      <path d="M36 54a62 62 0 0 1 88 0M50 70a42 42 0 0 1 60 0M64 86a22 22 0 0 1 32 0" />
      <circle className="ui-error-fill" cx="80" cy="100" r="5" />
      <path d="M46 20l68 92" />
    </g>
  ),
};

const MOTION = "(hover: hover) and (prefers-reduced-motion: no-preference)";
const noSubscribe = () => () => {};

function useCanGoBack() {
  return useSyncExternalStore(
    noSubscribe,
    () => window.history.length > 1,
    () => false,
  );
}

function Reference({ value }: { value: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = () => {
    navigator.clipboard.writeText(value).then(
      () => setState("copied"),
      () => setState("failed"),
    );
  };
  return (
    <p className="ui-error-reference">
      <span>
        Reference: <code>{value}</code>
      </span>
      <button type="button" className="ui-error-copy" onClick={copy}>
        {state === "copied" ? "Copied" : "Copy"}
      </button>
      <span className="ui-error-live" aria-live="polite">
        {state === "copied" && "Reference copied."}
        {state === "failed" && "Copy failed. Select the reference and copy it by hand."}
      </span>
    </p>
  );
}

export function ErrorPage(props: {
  status: ErrorStatus;
  reference?: string | undefined;
  action?: ReactNode;
}) {
  const { title, message } = ERROR_COPY[props.status];
  const art = useRef<HTMLDivElement>(null);
  const canGoBack = useCanGoBack();

  const tiltTo = (x: number, y: number) => {
    art.current?.style.setProperty("--tilt-x", `${(x * 14).toFixed(2)}deg`);
    art.current?.style.setProperty("--tilt-y", `${(y * -14).toFixed(2)}deg`);
  };
  const follow = (event: PointerEvent<HTMLElement>) => {
    if (!window.matchMedia(MOTION).matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    tiltTo(
      (event.clientX - box.left) / box.width - 0.5,
      (event.clientY - box.top) / box.height - 0.5,
    );
  };

  return (
    <main className="ui-error" onPointerMove={follow} onPointerLeave={() => tiltTo(0, 0)}>
      <div className="ui-error-art" ref={art}>
        {typeof props.status === "number" && (
          <p className="ui-error-code" aria-hidden="true">
            {props.status}
          </p>
        )}
        <svg viewBox="0 0 160 120" aria-hidden="true" focusable="false">
          {ART[props.status]}
        </svg>
      </div>
      <div className="ui-error-body">
        <p className="ui-error-eyebrow">
          {typeof props.status === "number" ? `Error ${props.status}` : "No connection"}
        </p>
        <h1 className="ui-error-title">{title}</h1>
        <p className="ui-error-message">{message}</p>
        <div className="ui-error-actions">
          {props.action}
          {canGoBack && (
            <button
              type="button"
              className="ui-button"
              data-variant="quiet"
              onClick={() => window.history.back()}
            >
              Go back
            </button>
          )}
          <a href="/" className="ui-button" data-variant={props.action ? "quiet" : undefined}>
            Back to home
          </a>
        </div>
        {props.reference && <Reference value={props.reference} />}
      </div>
    </main>
  );
}

/** The `error.tsx` / `global-error.tsx` page: 500, or "offline" when the device lost its connection. */
export function RouteError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const online = useSyncExternalStore(
    (changed) => {
      window.addEventListener("online", changed);
      window.addEventListener("offline", changed);
      return () => {
        window.removeEventListener("online", changed);
        window.removeEventListener("offline", changed);
      };
    },
    () => navigator.onLine,
    () => true,
  );
  useEffect(() => {
    const reconnected = () => retry();
    window.addEventListener("online", reconnected);
    return () => window.removeEventListener("online", reconnected);
  }, [retry]);

  const status = online ? 500 : "offline";
  return (
    <>
      <title>{ERROR_COPY[status].title}</title>
      <ErrorPage
        status={status}
        reference={online ? error.digest : undefined}
        action={
          <button type="button" className="ui-button" onClick={() => retry()}>
            Try again
          </button>
        }
      />
    </>
  );
}
