"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown, Copy, ExternalLink, Sparkles } from "lucide-react";
import { buildDayPrompt, buildTripPrompt } from "@/lib/aiRoutePrompt";
import { softEase } from "@/lib/motion";
import { selectSelectedDay, useItineraryEditor } from "@/store/itineraryEditor";
import { useFamilyStore } from "@/store/family";

type Scope = "day" | "trip";
type CopyState = "idle" | "copied" | "failed";

const SCOPES: { value: Scope; label: string }[] = [
  { value: "day", label: "היום הזה" },
  { value: "trip", label: "כל הטיול" },
];

/**
 * A ready-made request for an AI chat (Gemini and the like) that builds the route in Google
 * Maps from the user's own itinerary. Nothing is sent anywhere: the user copies and pastes it.
 */
export function AiRoutePrompt() {
  const days = useItineraryEditor((s) => s.days);
  const day = useItineraryEditor(selectSelectedDay);
  const family = useFamilyStore((s) => s.family);
  const reduce = useReducedMotion();
  const previewId = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const [scope, setScope] = useState<Scope>("day");
  const [open, setOpen] = useState(false);
  const [copyResult, setCopyResult] = useState<{ text: string; state: CopyState } | null>(null);

  const dayIndex = day ? Math.max(0, days.findIndex((d) => d.id === day.id)) : 0;
  const prompt = useMemo(() => {
    if (!day) return "";
    return scope === "day" ? buildDayPrompt(day, dayIndex, family) : buildTripPrompt(days, family);
  }, [scope, day, dayIndex, days, family]);

  const empty =
    scope === "day"
      ? !day || day.activities.length === 0
      : days.every((d) => d.activities.length === 0);

  // A result belongs to the text that was copied: another day or scope starts fresh.
  const copy: CopyState = copyResult?.text === prompt ? copyResult.state : "idle";

  useEffect(() => {
    if (copy !== "copied") return;
    const t = window.setTimeout(() => setCopyResult(null), 2500);
    return () => window.clearTimeout(t);
  }, [copy]);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyResult({ text: prompt, state: "copied" });
    } catch {
      // Clipboard blocked: show the text selected so it can be copied by hand.
      setCopyResult({ text: prompt, state: "failed" });
      setOpen(true);
      window.setTimeout(() => {
        textRef.current?.focus();
        textRef.current?.select();
      }, 60);
    }
  }

  if (!day) return null;

  return (
    <section aria-labelledby="ai-route-title" className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint-wash text-[#23704a]"
          aria-hidden
        >
          <Sparkles className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <h3 id="ai-route-title" className="font-semibold">
            מסלול ב־Google Maps בעזרת AI
          </h3>
          <p className="mt-1 text-sm text-ink-soft">
            מעתיקים את הבקשה ומדביקים ב־Gemini או בכל צ&apos;אט AI אחר. היא כוללת את התחנות שלכם לפי הסדר,
            ומבקשת דרכי הגעה בתחבורה ציבורית וקישורים ל־Google Maps.
          </p>
        </div>
      </div>

      <div role="group" aria-label="על מה הבקשה" className="tabs mt-4 inline-flex">
        {SCOPES.map((s) => (
          <button
            key={s.value}
            type="button"
            aria-pressed={scope === s.value}
            onClick={() => setScope(s.value)}
            className="tab min-w-24 justify-center"
          >
            {s.label}
          </button>
        ))}
      </div>

      {empty ? (
        <p className="t-meta mt-3">
          {scope === "day"
            ? "אין עדיין פעילויות ביום הזה. אחרי שתוסיפו פעילויות, תוכלו להעתיק בקשה."
            : "אין עדיין פעילויות בטיול. אחרי שתוסיפו פעילויות, תוכלו להעתיק בקשה."}
        </p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => void onCopy()} className="btn btn-primary">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={copy === "copied" ? "done" : "copy"}
                  className="inline-flex items-center gap-2"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: softEase }}
                >
                  {copy === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {copy === "copied" ? "הועתק" : "העתקת הבקשה"}
                </motion.span>
              </AnimatePresence>
            </button>
            <a
              href="https://gemini.google.com/app"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              פתיחת Gemini
              <ExternalLink aria-hidden />
              <span className="sr-only"> (חלון חדש)</span>
            </a>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls={previewId}
              className="btn btn-tertiary btn-sm"
            >
              {open ? "הסתרת הבקשה" : "הצגת הבקשה"}
              <motion.span
                className="inline-flex"
                animate={{ rotate: open ? 180 : 0 }}
                transition={{ duration: reduce ? 0 : 0.22, ease: softEase }}
                aria-hidden
              >
                <ChevronDown />
              </motion.span>
            </button>
          </div>

          <p className="sr-only" aria-live="polite">
            {copy === "copied" ? "הבקשה הועתקה" : copy === "failed" ? "ההעתקה לא הצליחה. הטקסט מסומן, אפשר להעתיק אותו ידנית." : ""}
          </p>
          {copy === "failed" && (
            <p className="t-meta mt-2" aria-hidden>
              הדפדפן לא איפשר העתקה. הטקסט מסומן למטה, אפשר להעתיק אותו ידנית.
            </p>
          )}

          <AnimatePresence initial={false}>
            {open && (
              <motion.div
                id={previewId}
                key="preview"
                className="overflow-hidden"
                initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: softEase }}
              >
                <label htmlFor={`${previewId}-text`} className="sr-only">
                  נוסח הבקשה
                </label>
                <textarea
                  ref={textRef}
                  id={`${previewId}-text`}
                  readOnly
                  dir="auto"
                  value={prompt}
                  rows={12}
                  data-lenis-prevent
                  className="field mt-3 block w-full resize-y text-[0.84rem] leading-relaxed"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <p className="t-meta mt-3">כדאי לבדוק את מה שה־AI כותב: הוא יכול לטעות בקווים ובשעות.</p>
        </>
      )}
    </section>
  );
}
