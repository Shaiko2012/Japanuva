"use client";

import { useState } from "react";
import { ArrowLeft, CalendarDays, Pencil, Users } from "lucide-react";
import { tripMeta } from "@/data/trip";
import { useFamilyStore } from "@/store/family";
import {
  formatTripRangeHe,
  tripLengthDays,
  useTripMetaStore,
} from "@/store/tripMeta";
import { cityLabel, type EditorCity, type EditorDay } from "@/types/editor";
import { TripSetupWizard } from "@/components/auth/TripSetupWizard";
import { Countdown } from "./Countdown";
import { RiseIn } from "@/components/ui/Motion";

/** Consecutive days in one city become one segment of the route bar. */
function citySegments(days: EditorDay[]) {
  const out: { key: string; label: string; city: EditorCity; days: number }[] = [];
  for (const day of days) {
    const label = cityLabel(day);
    const last = out[out.length - 1];
    if (last && last.label === label) last.days += 1;
    else out.push({ key: `${day.id}`, label, city: day.city, days: 1 });
  }
  return out;
}

/** Matcha, mint, ai-indigo, kincha gold, sakura, stone: readable on cream and in dark mode. */
const SEGMENT_SHADES = ["#3f8f5e", "#adebb3", "#5b7fa6", "#c9a227", "#d9a5b3", "#8c857b"];

export function TripMasthead({
  days,
  isDemo,
}: {
  days: EditorDay[];
  isDemo: boolean;
}) {
  const family = useFamilyStore((s) => s.family);
  const startDate = useTripMetaStore((s) => s.startDate);
  const endDate = useTripMetaStore((s) => s.endDate);
  const [editOpen, setEditOpen] = useState(false);
  const [startOpen, setStartOpen] = useState(false);

  const segments = citySegments(days);
  const shadeOf = new Map<string, string>();
  for (const seg of segments) {
    if (!shadeOf.has(seg.label)) {
      shadeOf.set(seg.label, SEGMENT_SHADES[shadeOf.size % SEGMENT_SHADES.length]);
    }
  }
  const length = tripLengthDays(startDate, endDate);
  const travellers =
    `${family.adults} ${family.adults === 1 ? "מבוגר" : "מבוגרים"}` +
    (family.kids > 0 ? ` · ${family.kids} ${family.kids === 1 ? "ילד" : "ילדים"}` : "");

  return (
    <header className="pt-5 sm:pt-8">
      <RiseIn delay={0.02}>
        <div className="card relative overflow-hidden p-0">
          <div aria-hidden className="seigaiha pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,black_10%,transparent_70%)]" />
          <div className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-6 p-5 sm:gap-x-8 sm:p-9 lg:gap-x-12 lg:p-12">
            <div className="min-w-0 self-center">
              <p className="eyebrow">{isDemo ? "טיול לדוגמה" : "הטיול שלכם"}</p>
              <h1 className="t-display mt-3 max-w-[16ch] text-balance [overflow-wrap:normal] max-sm:text-[1.85rem]">{tripMeta.titleHe}</h1>
            </div>

            <div className="sun-disc w-[7.75rem] self-start sm:w-[12rem] lg:row-span-2 lg:w-[16rem] lg:self-center">
              <Countdown />
            </div>

            <div className="col-span-2 min-w-0 lg:col-span-1">

              {segments.length > 0 ? (
                <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2" aria-label="סדר הערים בטיול">
                  {segments.map((seg, i) => (
                    <li key={seg.key} className="flex items-center gap-1.5">
                      {i > 0 && <ArrowLeft className="h-3.5 w-3.5 text-muted" aria-hidden />}
                      <span className="chip">
                        <span
                          aria-hidden
                          className="h-2 w-2 rounded-full"
                          style={{ background: shadeOf.get(seg.label) }}
                        />
                        {seg.label}
                        <span className="font-normal text-muted">
                          {seg.days === 1 ? "יום" : `${seg.days} ימים`}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="t-lede">{tripMeta.destination}</p>
              )}

              {segments.length > 1 && (
                <div className="route-bar mt-4 max-w-xl" aria-hidden>
                  {segments.map((seg) => (
                    <span
                      key={seg.key}
                      style={{ flexGrow: seg.days, background: shadeOf.get(seg.label) }}
                    />
                  ))}
                </div>
              )}

              <dl className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-[0.9375rem]">
                <div className="flex items-center gap-2">
                  <dt className="text-muted">
                    <CalendarDays className="h-4 w-4" aria-hidden />
                    <span className="sr-only">תאריכים</span>
                  </dt>
                  <dd className="font-semibold">
                    <bdi>{formatTripRangeHe(startDate, endDate)}</bdi>
                    <span className="font-normal text-muted"> · </span>
                    <bdi className="font-normal text-muted tabular">{length} ימים</bdi>
                  </dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="text-muted">
                    <Users className="h-4 w-4" aria-hidden />
                    <span className="sr-only">נוסעים</span>
                  </dt>
                  <dd className="font-semibold">{travellers}</dd>
                </div>
              </dl>

              <div className="mt-7 flex flex-wrap gap-2">
                {isDemo ? (
                  <button type="button" onClick={() => setStartOpen(true)} className="btn btn-primary">
                    להתחיל את הטיול שלנו
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="btn btn-secondary"
                >
                  <Pencil aria-hidden />
                  תאריכים ונוסעים
                </button>
              </div>
            </div>
          </div>

          {isDemo && (
            <p className="relative border-t border-rule bg-surface-tint px-6 py-3.5 text-sm leading-6 text-ink-soft sm:px-9 lg:px-12">
              זה טיול לדוגמה כדי להראות איך הכול נראה. כשתתחילו טיול משלכם, המסלול יתחיל
              ריק ויתמלא רק ממה שתזינו.
            </p>
          )}
        </div>
      </RiseIn>

      <TripSetupWizard
        open={editOpen}
        allowSkip
        onClose={() => setEditOpen(false)}
        onFinished={() => setEditOpen(false)}
        title="תאריכים ונוסעים"
      />
      <TripSetupWizard
        open={startOpen}
        allowSkip
        startsPersonalTrip
        onClose={() => setStartOpen(false)}
        onFinished={() => setStartOpen(false)}
        title="הטיול שלנו: תאריכים ונוסעים"
      />
    </header>
  );
}
