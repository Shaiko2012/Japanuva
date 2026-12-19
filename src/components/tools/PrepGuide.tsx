"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { prepTimeline } from "@/data/tools";
import { useChecklists } from "@/store/checklists";
import { useHydrated } from "@/hooks/useHydrated";
import { PageHeader } from "@/components/ui/PageHeader";
import { FadeIn } from "@/components/ui/Motion";
import { Meter } from "@/components/ui/Meter";
import { softEase } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useTripDays } from "@/hooks/useTripDays";
import { CityInfoCards, EmergencyCard, FoodLinks } from "@/components/guide/PracticalInfo";

const allItems = prepTimeline.flatMap((phase) => phase.items);

export function PrepGuide() {
  const hydrated = useHydrated();
  const reduce = useReducedMotion();
  const stored = useChecklists((s) => s.prep);
  const toggle = useChecklists((s) => s.togglePrep);
  const done = hydrated ? stored : {};
  const doneCount = allItems.filter((item) => done[item.id]).length;
  const { days: tripDays } = useTripDays();
  const tripCities = [...new Set(tripDays.map((d) => d.city))];

  return (
    <div>
      <PageHeader
        kicker="הכנות"
        title="לפני שיוצאים"
        lede="מה לסגור ומתי, מהחודשים שלפני הטיסה ועד הימים ביפן. מסמנים מה כבר טופל, וכל שלב מוביל לכלי המתאים או למקור הרשמי."
      />

      <div className="card card-tint mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="font-semibold" aria-live="polite">
          <span className="t-num text-2xl">{doneCount}</span>
          <span className="text-muted"> מתוך {allItems.length} טופלו</span>
        </p>
        <Meter
          value={doneCount}
          max={allItems.length}
          label="התקדמות ההכנות"
          className="min-w-40 flex-1"
        />
      </div>

      <ol className="space-y-8">
        {prepTimeline.map((phase, phaseIndex) => {
          const phaseDone = phase.items.filter((item) => done[item.id]).length;
          return (
            <li key={phase.id}>
              <FadeIn
                delay={phaseIndex * 0.06}
                className="grid gap-x-8 gap-y-4 md:grid-cols-[13rem_minmax(0,1fr)]"
              >
                <div className="md:sticky md:top-[calc(var(--header-h)+1.5rem)] md:self-start">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint t-num text-lg font-bold text-[#10261a]">
                    {phaseIndex + 1}
                  </span>
                  <h2 className="t-h2 mt-3">{phase.when}</h2>
                  <p className="t-meta mt-1 tabular">
                    {phaseDone} מתוך {phase.items.length}
                  </p>
                </div>
                <ul className="card divide-y divide-rule p-0">
                  {phase.items.map((item) => {
                    const checked = Boolean(done[item.id]);
                    const inputId = `prep-${item.id}`;
                    return (
                      <li
                        key={item.id}
                        className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-4 gap-y-3 p-5 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto] sm:items-start"
                      >
                        <input
                          id={inputId}
                          type="checkbox"
                          className="check mt-1"
                          checked={checked}
                          onChange={() => toggle(item.id)}
                        />
                        <label htmlFor={inputId} className="min-w-0 cursor-pointer">
                          <motion.span
                            className={cn("block text-lg font-semibold", checked && "line-through decoration-1")}
                            initial={false}
                            animate={{ opacity: checked ? 0.55 : 1 }}
                            transition={{ duration: reduce ? 0 : 0.2, ease: softEase }}
                          >
                            {item.title}
                          </motion.span>
                          <span className="mt-1.5 block text-[0.9375rem] leading-7 text-ink-soft">
                            {item.body}
                          </span>
                        </label>
                        <span className="col-start-2 sm:col-start-3">
                          {"external" in item && item.external ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-secondary btn-sm"
                            >
                              {item.hrefLabel}
                              <ExternalLink aria-hidden />
                              <span className="sr-only"> (חלון חדש)</span>
                            </a>
                          ) : (
                            <Link href={item.href} className="btn btn-secondary btn-sm">
                              {item.hrefLabel}
                              <ArrowLeft aria-hidden />
                            </Link>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </FadeIn>
            </li>
          );
        })}
      </ol>

      <div className="mt-12 space-y-8">
        <EmergencyCard />
        <CityInfoCards cities={hydrated ? tripCities : undefined} />
        <FoodLinks />
      </div>
    </div>
  );
}
