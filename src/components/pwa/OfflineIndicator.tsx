"use client";

import { CloudOff, CloudCheck } from "lucide-react";
import { useOnline } from "@/hooks/useOnline";
import { useOfflineReady } from "@/hooks/useOfflineReady";

/** Header chip: offline right now, or ready to work offline. Nothing before the app can say. */
export function OfflineIndicator() {
  const online = useOnline();
  const ready = useOfflineReady();

  if (!online) {
    return (
      <span role="status" className="chip border-danger/40 text-danger">
        <CloudOff aria-hidden />
        <span className="hidden sm:inline">אין חיבור · מוצג מהמכשיר</span>
        <span className="sr-only sm:hidden">אין חיבור, מוצג מהמכשיר</span>
      </span>
    );
  }
  if (!ready) return null;
  return (
    <span className="chip text-muted" title="עמודים שכבר נפתחו זמינים גם בלי חיבור">
      <CloudCheck aria-hidden />
      <span className="hidden sm:inline">זמין לא מקוון</span>
      <span className="sr-only sm:hidden">זמין לא מקוון</span>
    </span>
  );
}
