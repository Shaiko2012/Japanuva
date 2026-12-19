"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BedDouble, ChevronDown, Pencil } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Money } from "@/components/ui/Money";
import { CATEGORY_META, cityLabel, TIME_SLOT_LABELS, type EditorDay } from "@/types/editor";
import { dayCost, formatDayHe } from "@/lib/tripSummary";
import { itineraryDayHref } from "@/lib/nextSteps";
import { HotelStatusLabel } from "@/components/ui/StatusLabel";
import { softEase } from "@/lib/motion";
import { cn } from "@/lib/utils";

function dayTitle(day: EditorDay) {
  return day.activities[0]?.title || `יום ב${cityLabel(day)}`;
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function DayLedger({
  days,
  isDemo,
  isEmpty,
}: {
  days: EditorDay[];
  isDemo: boolean;
  isEmpty: boolean;
}) {
  const today = todayIso();

  return (
    <section aria-labelledby="days-title" className="card">
      <div className="section-head">
        <h2 id="days-title" className="t-h2">
          יום אחר יום
        </h2>
        {!isDemo && !isEmpty && (
          <Link href="/itinerary" className="link-nav">
            עריכת המסלול
            <ArrowLeft aria-hidden />
          </Link>
        )}
      </div>

      {isEmpty || days.length === 0 ? (
        <div className="max-w-xl rounded-2xl bg-surface-tint p-5">
          <p className="t-h3">המסלול עדיין ריק</p>
          <p className="mt-2 leading-7 text-ink-soft">
            מתחילים מהיום הראשון: עיר, מלון ומה רוצים לראות. כל יום שתמלאו יופיע כאן עם
            הלינה והעלות המשוערת.
          </p>
          <Link href="/itinerary" className="btn btn-primary mt-4">
            לבנות את היום הראשון
          </Link>
        </div>
      ) : (
        <ol className="space-y-2.5">
          {days.map((day, index) => (
            <DayCard
              key={day.id}
              day={day}
              index={index}
              isLast={index === days.length - 1}
              isToday={day.date === today}
              isDemo={isDemo}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

function DayCard({
  day,
  index,
  isLast,
  isToday,
  isDemo,
}: {
  day: EditorDay;
  index: number;
  isLast: boolean;
  isToday: boolean;
  isDemo: boolean;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(isToday);
  const panelId = useId();
  const cost = dayCost(day);
  const hasHotel = Boolean(day.hotel.name.trim());

  return (
    <motion.li
      className={cn(
        "day-card overflow-hidden rounded-2xl border bg-surface-strong/60",
        open ? "border-rule-strong shadow-[var(--card-shadow)]" : "border-rule",
        isToday && "border-mint",
      )}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.35, ease: softEase, delay: Math.min(index * 0.03, 0.2) }}
    >
      <motion.button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        whileTap={reduce ? undefined : { scale: 0.99 }}
        className={cn(
          "grid w-full cursor-pointer grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 p-2.5 text-start transition-colors duration-200 hover:bg-surface-tint sm:grid-cols-[4rem_minmax(0,1fr)_auto]",
          isToday && "bg-mint-wash",
        )}
      >
        <span
          className={cn(
            "flex flex-col items-center rounded-xl py-1.5 text-center transition-colors duration-300",
            open ? "bg-ink text-on-ink" : "border border-rule bg-paper-raised",
          )}
        >
          <span className="t-num text-xl font-bold leading-none">{index + 1}</span>
          <span className={cn("mt-1 text-[0.68rem] leading-none", open ? "opacity-80" : "text-muted")}>
            {formatDayHe(day.date, { day: "numeric", month: "numeric" })}
          </span>
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold" dir="auto">
              {dayTitle(day)}
            </span>
            {isToday && <span className="chip border-mint bg-mint text-[#10261a]">היום</span>}
          </span>
          <span className="t-meta mt-0.5 block">
            {formatDayHe(day.date, { weekday: "long" })} · {cityLabel(day)}
            {day.activities.length > 0 &&
              ` · ${day.activities.length} ${day.activities.length === 1 ? "פעילות" : "פעילויות"}`}
          </span>
        </span>
        <span className="flex items-center gap-3 pe-1">
          {!isLast && (
            <HotelStatusLabel status={day.hotel.status} hasHotel={hasHotel} className="hidden sm:inline-flex" />
          )}
          <motion.span
            aria-hidden
            animate={{ rotate: open ? 180 : 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.3, ease: softEase }}
            className="flex size-8 items-center justify-center rounded-full bg-surface-tint text-muted"
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </span>
      </motion.button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            id={panelId}
            role="region"
            aria-label={`יום ${index + 1}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reduce
                ? { duration: 0 }
                : { height: { duration: 0.36, ease: softEase }, opacity: { duration: 0.24, ease: softEase } }
            }
            className="overflow-hidden"
          >
            <div className="space-y-3 px-3 pb-3 pt-1 sm:ps-[4.75rem]">
              {day.activities.length > 0 ? (
                <ol className="relative space-y-2 before:absolute before:inset-y-4 before:start-[0.6875rem] before:w-px before:bg-rule">
                  {day.activities.map((activity, i) => (
                    <motion.li
                      key={activity.id}
                      className="relative flex items-start gap-3"
                      initial={reduce ? false : { opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, ease: softEase, delay: reduce ? 0 : 0.06 + i * 0.05 }}
                    >
                      <span
                        aria-hidden
                        className="relative z-10 mt-2.5 flex size-[1.375rem] shrink-0 items-center justify-center rounded-full bg-[#c2563f] t-num text-[0.7rem] font-bold text-white ring-4 ring-[var(--surface-strong)]"
                      >
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1 rounded-xl border border-rule bg-paper-raised px-3 py-2 transition-colors duration-200 hover:border-rule-strong">
                        <span className="block font-semibold leading-snug" dir="auto">
                          {activity.title}
                        </span>
                        <span className="mt-1 flex flex-wrap gap-1.5 text-xs text-muted">
                          <span className="rounded-full bg-surface-tint px-2 py-0.5">
                            {TIME_SLOT_LABELS[activity.timeSlot]}
                          </span>
                          <span className="rounded-full bg-surface-tint px-2 py-0.5">
                            {CATEGORY_META[activity.category].label}
                          </span>
                        </span>
                      </span>
                    </motion.li>
                  ))}
                </ol>
              ) : (
                <p className="rounded-xl bg-surface-tint px-3 py-2.5 text-sm text-muted">
                  עדיין אין פעילויות ליום הזה.
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-surface-tint px-3 py-2.5 text-sm">
                <dl className="flex flex-wrap gap-x-6 gap-y-1">
                  <div className="flex items-center gap-1.5">
                    <dt>
                      <BedDouble className="h-4 w-4 text-muted" aria-hidden />
                      <span className="sr-only">לינה</span>
                    </dt>
                    <dd dir="auto">{hasHotel ? day.hotel.name : isLast ? "יום חזרה" : "לא הוגדרה"}</dd>
                  </div>
                  {cost.total > 0 && (
                    <div className="flex gap-1.5">
                      <dt className="text-muted">עלות</dt>
                      <dd>
                        <Money jpy={cost.total} />
                      </dd>
                    </div>
                  )}
                </dl>
                {!isDemo && (
                  <Link href={itineraryDayHref(day.id)} className="btn btn-secondary btn-sm">
                    <Pencil aria-hidden />
                    עריכת היום
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
