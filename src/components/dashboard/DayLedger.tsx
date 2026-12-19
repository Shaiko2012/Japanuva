"use client";

import Link from "next/link";
import { ArrowLeft, BedDouble, ChevronDown, Pencil } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Money } from "@/components/ui/Money";
import { cityLabel, TIME_SLOT_LABELS, type EditorDay } from "@/types/editor";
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
  const reduce = useReducedMotion();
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
        <ol className="-mx-1">
          {days.map((day, index) => {
            const cost = dayCost(day);
            const hasHotel = Boolean(day.hotel.name.trim());
            const isToday = day.date === today;
            const isLast = index === days.length - 1;
            return (
              <motion.li
                key={day.id}
                className="border-t border-rule first:border-t-0"
                initial={reduce ? false : { opacity: 0, y: 8 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, ease: softEase, delay: Math.min(index * 0.03, 0.2) }}
              >
                <details className="group" open={isToday || undefined}>
                  <summary
                    className={cn(
                      "grid cursor-pointer list-none grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-xl px-1 py-3 transition-colors hover:bg-surface-tint sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] [&::-webkit-details-marker]:hidden",
                      isToday && "bg-mint-wash",
                    )}
                  >
                    <span className="flex flex-col items-center rounded-lg border border-rule bg-surface-strong py-1.5 text-center">
                      <span className="t-num text-xl font-bold leading-none">{index + 1}</span>
                      <span className="mt-1 text-[0.68rem] leading-none text-muted">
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
                    <span className="flex items-center gap-3">
                      {!isLast && (
                        <HotelStatusLabel
                          status={day.hotel.status}
                          hasHotel={hasHotel}
                          className="hidden sm:inline-flex"
                        />
                      )}
                      <ChevronDown
                        className="h-4 w-4 text-muted transition-transform group-open:rotate-180"
                        aria-hidden
                      />
                    </span>
                  </summary>

                  <div className="grid gap-4 pb-5 pt-1 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-x-3">
                    <div className="hidden sm:block" />
                    <div className="space-y-4 px-1 sm:px-0">
                      {day.activities.length > 0 ? (
                        <ul className="space-y-2">
                          {day.activities.map((activity) => (
                            <li key={activity.id} className="flex gap-3 text-[0.9375rem]">
                              <span className="w-16 shrink-0 text-muted">
                                {TIME_SLOT_LABELS[activity.timeSlot]}
                              </span>
                              <span className="min-w-0" dir="auto">
                                {activity.title}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted">עדיין אין פעילויות ליום הזה.</p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-rule pt-3 text-sm">
                        <dl className="flex flex-wrap gap-x-6 gap-y-1">
                          <div className="flex items-center gap-1.5">
                            <dt>
                              <BedDouble className="h-4 w-4 text-muted" aria-hidden />
                              <span className="sr-only">לינה</span>
                            </dt>
                            <dd dir="auto">
                              {hasHotel ? day.hotel.name : isLast ? "יום חזרה" : "לא הוגדרה"}
                            </dd>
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
                  </div>
                </details>
              </motion.li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
