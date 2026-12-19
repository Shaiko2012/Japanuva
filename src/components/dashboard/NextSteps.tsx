"use client";

import Link from "next/link";
import { ArrowLeft, CircleAlert, CircleCheck, CircleDot, Lightbulb } from "lucide-react";
import { vjwChecklist } from "@/data/tools";
import { useChecklists } from "@/store/checklists";
import type { EditorDay } from "@/types/editor";
import { computeNextSteps, type NextStep, type StepTone } from "@/lib/nextSteps";
import { cn } from "@/lib/utils";

const TONE: Record<StepTone, { icon: typeof CircleAlert; className: string; label: string }> = {
  urgent: { icon: CircleAlert, className: "text-danger", label: "דחוף" },
  todo: { icon: CircleDot, className: "text-mint-deep", label: "לטפל" },
  idea: { icon: Lightbulb, className: "text-muted", label: "כדאי לבדוק" },
};

/** "What's next": the open items in the trip, each linking to where it gets fixed. */
export function NextSteps({
  days,
  isDemo,
  isEmpty,
}: {
  days: EditorDay[];
  isDemo: boolean;
  isEmpty: boolean;
}) {
  const vjw = useChecklists((s) => s.vjw);
  const vjwDone = vjwChecklist.filter((item) => vjw[item.id]).length;
  const steps = computeNextSteps({
    days,
    isDemo,
    isEmpty,
    vjwDone,
    vjwTotal: vjwChecklist.length,
  });

  return (
    <section aria-labelledby="next-title" className="card">
      <div className="section-head">
        <h2 id="next-title" className="t-h2">
          מה הלאה
        </h2>
        {steps.length > 0 && (
          <span className="t-meta tabular">
            {steps.length} {steps.length === 1 ? "פריט פתוח" : "פריטים פתוחים"}
          </span>
        )}
      </div>

      {steps.length === 0 ? (
        <div className="flex items-start gap-3 rounded-2xl bg-mint-wash p-4">
          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-mint-deep" aria-hidden />
          <div>
            <p className="font-semibold">הכול מסודר כרגע</p>
            <p className="mt-0.5 text-sm text-ink-soft">
              יש לינה לכל הלילות, כל הכרטיסים שדורשים שריון סומנו, ו־Visit Japan Web הושלם.
            </p>
          </div>
        </div>
      ) : (
        <ul className="-mx-2 space-y-1">
          {steps.map((step) => {
            return (
              <li key={step.id}>
                {step.href ? (
                  <Link
                    href={step.href}
                    className="group grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-x-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-tint"
                  >
                    <StepBody step={step} />
                    <span className="mt-0.5 inline-flex items-center gap-1 text-sm font-semibold text-mint-deep">
                      <span className="hidden sm:inline">{step.cta}</span>
                      <ArrowLeft
                        className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
                        aria-hidden
                      />
                    </span>
                  </Link>
                ) : (
                  <div className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-x-3 px-2 py-3">
                    <StepBody step={step} />
                    <span className="chip mt-0.5 text-xs">בדוגמה</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function StepBody({ step }: { step: NextStep }) {
  const tone = TONE[step.tone];
  const Icon = tone.icon;
  return (
    <>
      <Icon className={cn("mt-0.5 h-5 w-5", tone.className)} aria-hidden />
      <span className="min-w-0">
        <span className="sr-only">{tone.label}: </span>
        <span className="block font-semibold" dir="auto">
          {step.title}
        </span>
        <span className="mt-0.5 block text-sm leading-6 text-ink-soft">{step.detail}</span>
      </span>
    </>
  );
}
