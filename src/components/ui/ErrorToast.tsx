"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";

const EVENT = "pb:error";

/** Shows a failed save (server refusal, quota, expired session) in the error toast. */
export function showError(error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

/** Bottom toast for errors reported with showError(). Announced to screen readers. */
export function ErrorToast() {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const onError = (e: Event) => setMessage((e as CustomEvent<string>).detail);
    window.addEventListener(EVENT, onError);
    return () => window.removeEventListener(EVENT, onError);
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 8000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div aria-live="assertive" className="pointer-events-none fixed inset-x-3 bottom-24 z-50 flex justify-center md:bottom-6">
      {message && (
        <div role="alert" className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl bg-red-800 p-4 text-white shadow-lg">
          <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0" />
          <p className="flex-1 text-sm font-medium">{message}</p>
          <button
            type="button"
            aria-label="Tutup mesej ralat"
            onClick={() => setMessage(null)}
            className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-3 focus-visible:outline-white"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}
