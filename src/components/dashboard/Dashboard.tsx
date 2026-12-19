"use client";

import { useHydrated } from "@/hooks/useHydrated";
import { useTripDays } from "@/hooks/useTripDays";
import { TripMapCard } from "./TripMapCard";
import { TripMasthead } from "./TripMasthead";
import { NextSteps } from "./NextSteps";
import { DayLedger } from "./DayLedger";
import { StaysSummary } from "./StaysSummary";
import { TripCosts } from "./TripCosts";
import { CurrencyConverter } from "./CurrencyConverter";
import { WeatherWidget } from "./WeatherWidget";
import { TripTools } from "./TripTools";
import { FadeIn } from "@/components/ui/Motion";

function OverviewSkeleton() {
  return (
    <div className="pt-5 sm:pt-8" aria-busy="true" aria-label="טוען את סקירת הטיול">
      <div className="card h-[22rem] animate-pulse bg-surface-tint" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="card h-64 animate-pulse bg-surface-tint" />
        <div className="card h-64 animate-pulse bg-surface-tint" />
      </div>
    </div>
  );
}

export function Dashboard() {
  const hydrated = useHydrated();
  const { days, isDemo, isEmpty } = useTripDays();

  if (!hydrated) return <OverviewSkeleton />;

  return (
    <div>
      <TripMasthead days={days} isDemo={isDemo} />

      <FadeIn delay={0.02} className="mt-6">
        <TripMapCard days={days} />
      </FadeIn>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <FadeIn delay={0.04}>
            <NextSteps days={days} isDemo={isDemo} isEmpty={isEmpty} />
          </FadeIn>
          <FadeIn delay={0.06}>
            <DayLedger days={days} isDemo={isDemo} isEmpty={isEmpty} />
          </FadeIn>
          <FadeIn delay={0.08}>
            <WeatherWidget />
          </FadeIn>
        </div>

        <aside className="min-w-0 space-y-6" aria-label="תקציב, לינה ומטבע">
          <FadeIn delay={0.08}>
            <TripCosts days={days} isEmpty={isEmpty} />
          </FadeIn>
          <FadeIn delay={0.1}>
            <StaysSummary days={days} isDemo={isDemo} />
          </FadeIn>
          <FadeIn delay={0.12}>
            <CurrencyConverter />
          </FadeIn>
        </aside>
      </div>

      <FadeIn delay={0.06} className="mt-12">
        <TripTools />
      </FadeIn>
    </div>
  );
}
