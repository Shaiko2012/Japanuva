"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useHydrated } from "@/hooks/useHydrated";

/**
 * A full-screen, high-contrast panel for showing text to someone else (a driver, a waiter,
 * a passer-by). Escape closes it, focus stays inside while open and returns to the trigger.
 */
export function FullScreen({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const mounted = useHydrated();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    const timer = window.setTimeout(
      () => panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(),
      0,
    );
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      dir="rtl"
      className="fixed inset-0 z-[1000] flex flex-col overflow-y-auto bg-[#fffdf8] text-[#111] dark:bg-[#0d0c0b] dark:text-white"
    >
      <div className="flex items-center justify-between gap-3 border-b-2 border-current/15 px-4 py-3 sm:px-8">
        <h2 id={titleId} className="text-base font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          data-autofocus
          className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-current px-4 font-semibold focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          <X className="h-5 w-5" aria-hidden />
          סגירה
        </button>
      </div>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-8 sm:px-8">{children}</div>
    </div>,
    document.body,
  );
}

/** Primary and secondary action styles that stay high-contrast inside FullScreen. */
export const fullScreenPrimary =
  "inline-flex min-h-12 items-center gap-2 rounded-full bg-[#111] px-6 text-lg font-semibold text-white dark:bg-white dark:text-[#111] focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2";
export const fullScreenSecondary =
  "inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-current px-6 text-lg font-semibold focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2";
