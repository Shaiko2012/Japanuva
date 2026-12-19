"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Car, Copy, ExternalLink, Phone, X } from "lucide-react";
import { useHydrated } from "@/hooks/useHydrated";
import { useOnline } from "@/hooks/useOnline";
import { navLinks, type MapTarget } from "@/lib/mapLinks";
import { cn } from "@/lib/utils";
import { ensurePlaceInfo, isGoogleUnavailable, usePlaceCache, type PlaceFetchResult } from "@/store/placeCache";

/** A standard request a taxi driver will understand: "To this address, please." */
const TO_THIS_ADDRESS = "この住所までお願いします";

/**
 * Full screen, high contrast and large type, for holding a phone up to a driver or a passer-by.
 * The Japanese name and address come only from Google Places; nothing here is translated by us.
 */
export function DriverCard({
  open,
  onClose,
  target,
}: {
  open: boolean;
  onClose: () => void;
  target: MapTarget;
}) {
  const mounted = useHydrated();
  const online = useOnline();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const info = usePlaceCache((s) => (target.placeId ? s.places[target.placeId] : undefined));
  const [fetchState, setFetchState] = useState<{ placeId?: string; result: PlaceFetchResult | "loading" }>({
    result: "loading",
  });
  const [copyState, setCopyState] = useState<"idle" | "done" | "failed">("idle");
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open || !target.placeId) return;
    let cancelled = false;
    void ensurePlaceInfo(target.placeId).then((result) => {
      if (!cancelled) setFetchState({ placeId: target.placeId, result });
    });
    return () => {
      cancelled = true;
    };
  }, [open, target.placeId]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && panelRef.current) {
        // Keep keyboard focus inside the card while it covers the page.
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
    const timer = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!mounted || !open) return null;

  const hasJapanese = Boolean(info?.nameJa || info?.addressJa);
  const result = fetchState.placeId === target.placeId ? fetchState.result : "loading";
  const loading = Boolean(target.placeId) && !info && result === "loading";

  let missingReason: string | null = null;
  if (!hasJapanese && !loading) {
    if (!target.placeId) {
      missingReason =
        "אין כתובת ביפנית למקום הזה. כדי לקבל אותה, ערכו את המקום ובחרו אותו מתוצאות החיפוש של Google.";
    } else if (result === "unavailable" || isGoogleUnavailable()) {
      missingReason = "הכתובת ביפנית לא זמינה כרגע: שירות המקומות של Google לא מחובר לאתר.";
    } else if (result === "offline" || !online) {
      missingReason = "אין חיבור, והכתובת ביפנית עוד לא נשמרה במכשיר. פתחו את הכרטיס פעם אחת עם חיבור.";
    } else {
      missingReason = "Google לא החזיר כתובת ביפנית למקום הזה.";
    }
  }

  const copyText = hasJapanese
    ? [info?.nameJa, info?.postalCode ? `〒${info.postalCode}` : "", info?.addressJa, info?.phone]
        .filter(Boolean)
        .join("\n")
    : [target.name, target.address].filter(Boolean).join("\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopyState("done");
    } catch {
      setCopyState("failed");
    }
  }

  const mapsHref = info?.googleMapsUri ?? navLinks(target).google;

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
          להראות לנהג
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

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-8 sm:px-8">
        {loading && <p className="text-lg">טוען את השם והכתובת ביפנית…</p>}

        {hasJapanese ? (
          <div lang="ja" dir="ltr" className="space-y-5 text-start">
            <p className="text-xl font-semibold">{TO_THIS_ADDRESS}</p>
            {info?.nameJa && (
              <p className="text-4xl font-bold leading-tight sm:text-6xl">{info.nameJa}</p>
            )}
            {info?.postalCode && <p className="text-2xl font-semibold sm:text-3xl">〒{info.postalCode}</p>}
            {info?.addressJa && <p className="text-2xl leading-snug sm:text-4xl">{info.addressJa}</p>}
            {info?.phone && (
              <p className="text-2xl sm:text-3xl">
                <a href={`tel:${info.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2 underline">
                  <Phone className="h-6 w-6" aria-hidden />
                  <span>{info.phone}</span>
                </a>
              </p>
            )}
          </div>
        ) : (
          !loading && (
            <div className="space-y-4">
              <p className="text-4xl font-bold leading-tight sm:text-5xl">
                <bdi>{target.name}</bdi>
              </p>
              {target.address && target.address !== target.name && (
                <p className="text-2xl leading-snug sm:text-3xl">
                  <bdi>{target.address}</bdi>
                </p>
              )}
            </div>
          )
        )}

        {hasJapanese && (
          <p className="text-base">
            <bdi>{target.name}</bdi>
          </p>
        )}

        {missingReason && (
          <p className="rounded-xl border-2 border-current/30 p-4 text-base leading-7">{missingReason}</p>
        )}

        <div className="mt-auto flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void copy()}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#111] px-6 text-lg font-semibold text-white dark:bg-white dark:text-[#111] focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            <Copy className="h-5 w-5" aria-hidden />
            העתק
          </button>
          <a
            href={mapsHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-current px-6 text-lg font-semibold focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            <ExternalLink className="h-5 w-5" aria-hidden />
            פתח במפות
            <span className="sr-only"> (חלון חדש)</span>
          </a>
        </div>
        <p role="status" aria-live="polite" className={cn("text-base", copyState === "idle" && "sr-only")}>
          {copyState === "done"
            ? hasJapanese
              ? "השם והכתובת ביפנית הועתקו."
              : "השם והכתובת הועתקו."
            : copyState === "failed"
              ? "לא הצלחנו להעתיק. אפשר לסמן את הטקסט ולהעתיק ידנית."
              : ""}
        </p>
        {hasJapanese && (
          <p className="text-xs opacity-75">
            שם וכתובת ביפנית: <span dir="ltr">Google Maps</span>
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** "Show the driver" trigger. `compact` renders an icon button for dense rows. */
export function ShowDriverButton({
  target,
  compact,
  className,
}: {
  target: MapTarget;
  compact?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn("flex w-10 shrink-0 items-center justify-center text-muted hover:text-ink", className)}
          aria-label={`להראות לנהג: ${target.name ?? "המקום"}`}
          title="להראות לנהג"
        >
          <Car className="h-4 w-4" aria-hidden />
        </button>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={cn("btn btn-secondary btn-sm", className)}>
          <Car aria-hidden />
          להראות לנהג
        </button>
      )}
      <DriverCard open={open} onClose={() => setOpen(false)} target={target} />
    </>
  );
}
