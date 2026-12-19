"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock, ExternalLink, MapPin } from "lucide-react";
import { Money } from "@/components/ui/Money";
import {
  airportOptions,
  airports,
  suicaSteps,
  type AirportCode,
} from "@/data/tools";
import { PageHeader, SectionHead } from "@/components/ui/PageHeader";
import { FadeIn } from "@/components/ui/Motion";
import { softEase } from "@/lib/motion";

const AIRPORT_ORDER: AirportCode[] = ["NRT", "HND"];

export function TransitHub() {
  const reduce = useReducedMotion();
  const [airport, setAirport] = useState<AirportCode>("NRT");
  const options = airportOptions.filter((o) => o.airport === airport);
  const info = airports[airport];

  return (
    <div>
      <PageHeader
        kicker="תחבורה"
        title="מהשדה למלון, ו־Suica לכל הטיול"
        lede="איך מגיעים מ־Narita או מ־Haneda למרכז טוקיו, ואיך מסדרים כרטיס נסיעה נטען לכל בני המשפחה."
      />

      <section aria-labelledby="airport-title">
        <SectionHead
          id="airport-title"
          title="מהשדה למרכז טוקיו"
          meta="מחיר משוער למבוגר, בכיוון אחד"
        />

        <div role="group" aria-label="שדה תעופה" className="tabs mb-3 inline-flex">
          {AIRPORT_ORDER.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={airport === code}
              onClick={() => setAirport(code)}
              className="tab min-w-28 justify-center gap-1.5"
            >
              <span>{airports[code].name}</span>
              <span className="text-xs opacity-70">{code}</span>
            </button>
          ))}
        </div>
        <p className="t-meta mb-5">
          {info.detail}{" "}
          <a href={info.href} target="_blank" rel="noreferrer" className="link-inline">
            כל דרכי ההגעה באתר השדה
            <span className="sr-only"> (חלון חדש)</span>
          </a>
        </p>

        <AnimatePresence mode="wait" initial={false}>
          <motion.ul
            key={airport}
            className="grid gap-4 md:grid-cols-3"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: softEase }}
          >
            {options.map((option) => (
              <li key={option.id} className="card flex flex-col">
                <h3 className="t-h3" dir="ltr">
                  <span className="block text-end">{option.name}</span>
                </h3>
                <p className="mt-2 flex-1 text-[0.9375rem] leading-7 text-ink-soft">{option.note}</p>
                <dl className="mt-4 space-y-2 border-t border-rule pt-4 text-sm">
                  <div className="flex items-start gap-2">
                    <dt>
                      <MapPin className="mt-0.5 h-4 w-4 text-muted" aria-hidden />
                      <span className="sr-only">מגיע אל</span>
                    </dt>
                    <dd>{option.destination}</dd>
                  </div>
                  <div className="flex items-start gap-2">
                    <dt>
                      <Clock className="mt-0.5 h-4 w-4 text-muted" aria-hidden />
                      <span className="sr-only">זמן נסיעה</span>
                    </dt>
                    <dd>{option.minutes} דקות</dd>
                  </div>
                </dl>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-lg font-semibold">
                    ≈ <Money jpy={option.approxJpy} />
                  </span>
                  <a
                    href={option.href}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    אתר המפעיל
                    <ExternalLink aria-hidden />
                    <span className="sr-only"> (חלון חדש)</span>
                  </a>
                </div>
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
        <p className="t-meta mt-4 max-w-2xl">
          המחירים מעוגלים ומשתנים מעת לעת. ילדים בגילאי 6-11 משלמים בדרך כלל כחצי מחיר. בודקים
          באתר המפעיל לפני הנסיעה.
        </p>
      </section>

      <section aria-labelledby="suica-title" className="mt-16">
        <SectionHead id="suica-title" title="Suica ו־Pasmo" meta="כרטיס נטען לרכבות, מטרו ואוטובוסים" />
        <ol className="grid gap-4 sm:grid-cols-2">
          {suicaSteps.map((step, index) => (
            <li key={step.title}>
              <FadeIn delay={index * 0.06} className="card card-tint grid h-full grid-cols-[2.5rem_minmax(0,1fr)] gap-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-mint t-num text-lg font-bold text-[#10261a]"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="t-h3">
                    <span className="sr-only">שלב {index + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-7 text-ink-soft">{step.detail}</p>
                </div>
              </FadeIn>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
