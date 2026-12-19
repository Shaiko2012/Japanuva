"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useOnline } from "@/hooks/useOnline";
import { useHydrated } from "@/hooks/useHydrated";
import { downloadForOffline, upcomingDays, type DownloadProgress, type DownloadResult } from "@/lib/offlineDownload";
import { useItineraryEditor } from "@/store/itineraryEditor";
import { useOfflineStore } from "@/store/offline";

function whenLabel(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(d);
}

/** "Save for offline": stores the coming days on this device, with real progress and errors. */
export function OfflineDownload() {
  const hydrated = useHydrated();
  const online = useOnline();
  const days = useItineraryEditor((s) => s.days);
  const lastDownloadAt = useOfflineStore((s) => s.lastDownloadAt);
  const setLastDownloadAt = useOfflineStore((s) => s.setLastDownloadAt);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [result, setResult] = useState<DownloadResult | null>(null);
  const running = progress !== null && progress.done < progress.total;
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setResult(null);
    try {
      const outcome = await downloadForOffline(upcomingDays(days), setProgress);
      setResult(outcome);
      if (outcome.failed === 0 && outcome.pagesStored) setLastDownloadAt(new Date().toISOString());
    } finally {
      setBusy(false);
    }
  }

  const last = hydrated ? whenLabel(lastDownloadAt) : null;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          onClick={() => void run()}
          disabled={busy || !online}
          className="btn btn-secondary btn-sm"
        >
          <Download aria-hidden />
          {busy ? "שומר…" : "הורד למצב לא מקוון"}
        </button>
        <span className="t-meta">
          {!online ? "אין חיבור כרגע" : last ? `עודכן לאחרונה: ${last}` : "עוד לא נשמר במכשיר"}
        </span>
      </div>
      {busy && progress && progress.total > 0 && (
        <div className="flex items-center gap-2">
          <progress
            className="h-1.5 flex-1 accent-[var(--mint-deep)]"
            max={progress.total}
            value={progress.done}
            aria-label="התקדמות השמירה למצב לא מקוון"
          />
          <span className="t-meta tabular" aria-hidden>
            {progress.done}/{progress.total}
          </span>
        </div>
      )}
      <p role="status" aria-live="polite" className={result || running ? "text-sm" : "sr-only"}>
        {result
          ? [
              result.failed > 0
                ? `${result.failed} פריטים לא נשמרו. בדקו את החיבור ונסו שוב.`
                : result.pagesStored
                  ? "הימים הקרובים נשמרו במכשיר. המפה תעבוד בלי חיבור רק באזורים שכבר נצפו."
                  : "הדפדפן הזה לא שומר עמודים לשימוש בלי חיבור, אז רק פרטי מקומות מ־Google (אם יש) נשמרו.",
              result.googleUnavailable > 0 ? "שעות וכתובות ביפנית מ־Google לא זמינות כרגע." : "",
            ]
              .filter(Boolean)
              .join(" ")
          : ""}
      </p>
    </div>
  );
}
