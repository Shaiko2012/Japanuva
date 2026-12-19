"use client";

import { useState } from "react";
import { Copy, ExternalLink, Maximize2, Phone, ShieldAlert } from "lucide-react";
import { CITY_INFO } from "@/data/cityInfo";
import {
  EMERGENCY_NUMBERS,
  FOOD_LINKS,
  ISRAEL_EMBASSY_CONTACTS,
  JNTO_HOTLINE_PAGE,
  PHRASES,
  type Phrase,
} from "@/data/emergency";
import { FullScreen, fullScreenPrimary } from "@/components/ui/FullScreen";

function ExternalA({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className ?? "link-inline"}>
      {children}
      <span className="sr-only"> (חלון חדש)</span>
    </a>
  );
}

function SourceLink({ href, label }: { href: string; label: string }) {
  return (
    <ExternalA href={href} className="link-inline text-xs text-muted">
      מקור: <bdi dir="ltr">{label}</bdi>
    </ExternalA>
  );
}

function useCopy() {
  const [state, setState] = useState<{ id: string; ok: boolean } | null>(null);
  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setState({ id, ok: true });
    } catch {
      setState({ id, ok: false });
    }
  }
  return { state, copy };
}

function PhraseRow({ phrase }: { phrase: Phrase }) {
  const [open, setOpen] = useState(false);
  const { state, copy } = useCopy();
  return (
    <li className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <p className="font-semibold">{phrase.he}</p>
        <p lang="ja" dir="ltr" className="text-start text-lg">
          {phrase.ja}
        </p>
        <p dir="ltr" className="text-start text-sm text-muted">
          {phrase.romaji}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void copy(phrase.id, phrase.ja)}
          className="btn btn-secondary btn-sm"
          aria-label={`העתקת המשפט ביפנית: ${phrase.he}`}
        >
          <Copy aria-hidden />
          העתק
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn-secondary btn-sm"
          aria-label={`הצגה במסך מלא: ${phrase.he}`}
        >
          <Maximize2 aria-hidden />
          מסך מלא
        </button>
      </div>
      <p role="status" aria-live="polite" className={state ? "text-sm sm:col-span-2" : "sr-only"}>
        {state ? (state.ok ? "הועתק." : "לא הצלחנו להעתיק. אפשר לסמן את הטקסט ולהעתיק ידנית.") : ""}
      </p>
      <FullScreen open={open} onClose={() => setOpen(false)} title={phrase.he}>
        <p lang="ja" dir="ltr" className="text-start text-5xl font-bold leading-tight sm:text-7xl">
          {phrase.ja}
        </p>
        <p dir="ltr" className="text-start text-2xl">
          {phrase.romaji}
        </p>
        <p className="text-xl">{phrase.he}</p>
        <div className="mt-auto">
          <button type="button" onClick={() => void copy(phrase.id, phrase.ja)} className={fullScreenPrimary}>
            <Copy className="h-5 w-5" aria-hidden />
            העתק
          </button>
        </div>
      </FullScreen>
    </li>
  );
}

export function EmergencyCard() {
  return (
    <section aria-labelledby="emergency-title" className="card">
      <div className="section-head">
        <h2 id="emergency-title" className="t-h2 flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-danger" aria-hidden />
          חירום
        </h2>
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {EMERGENCY_NUMBERS.map((n) => (
          <li key={n.number} className="card-tint rounded-2xl p-4">
            <p className="text-sm text-muted">{n.label}</p>
            <a
              href={`tel:${n.tel}`}
              className="mt-1 inline-flex items-center gap-2 t-num text-2xl font-bold hover:underline"
              aria-label={`חיוג ל${n.label}: ${n.number}`}
            >
              <Phone className="h-5 w-5" aria-hidden />
              <bdi dir="ltr">{n.number}</bdi>
            </a>
            <p className="mt-1 text-xs text-muted">{n.note}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2">
        <SourceLink href={JNTO_HOTLINE_PAGE.href} label={JNTO_HOTLINE_PAGE.label} />
      </p>

      <div className="mt-5 space-y-3 border-t border-rule pt-4 text-[0.9375rem] leading-7">
        <p>
          <strong>שגרירות ישראל בטוקיו:</strong> הטלפון, הכתובת ושעות הפעילות מופיעים בדף הרשמי של
          השגרירות.{" "}
          <ExternalA href={ISRAEL_EMBASSY_CONTACTS}>לדף יצירת הקשר של השגרירות</ExternalA>
        </p>
        <p>
          <strong>ביטוח נסיעות:</strong> שמרו את מספר הפוליסה ואת מספר החירום של חברת הביטוח
          בטלפון ובצילום מסך, כדי שיהיו זמינים גם בלי חיבור.
        </p>
      </div>

      <div className="mt-5 border-t border-rule pt-4">
        <h3 className="t-h3">משפטים שימושיים ביפנית</h3>
        <p className="t-meta mt-1">
          ניסוח כללי ליום־יום, לא תרגום מקצועי. באלרגיה חמורה כדאי להצטייד בכרטיס אלרגיה מקצועי.
        </p>
        <ul className="mt-2 divide-y divide-rule">
          {PHRASES.map((p) => (
            <PhraseRow key={p.id} phrase={p} />
          ))}
        </ul>
      </div>
    </section>
  );
}

export function CityInfoCards({ cities }: { cities?: string[] }) {
  const list = cities?.length
    ? [...CITY_INFO].sort((a, b) => {
        const ai = cities.indexOf(a.key);
        const bi = cities.indexOf(b.key);
        return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
      })
    : CITY_INFO;
  return (
    <section aria-labelledby="cities-info-title">
      <h2 id="cities-info-title" className="t-h2 mb-3">
        לפי עיר
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {list.map((city) => (
          <article key={city.key} id={`city-${city.key}`} className="card scroll-mt-28">
            <h3 className="t-h3">מה חשוב לדעת ב{city.name}</h3>
            <ul className="mt-3 space-y-3">
              {city.facts.map((f) => (
                <li key={f.text} className="text-[0.9375rem] leading-7">
                  {f.text}
                  <br />
                  <SourceLink href={f.source.href} label={f.source.label} />
                </li>
              ))}
            </ul>
            <ul className="mt-4 space-y-2 border-t border-rule pt-3">
              {city.links.map((l) => (
                <li key={l.href}>
                  <ExternalA href={l.href} className="link-inline inline-flex items-center gap-1 font-semibold">
                    <bdi dir="ltr">{l.label}</bdi>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  </ExternalA>
                  <p className="text-sm text-muted">{l.description}</p>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

export function FoodLinks() {
  return (
    <section aria-labelledby="food-title" className="card">
      <h2 id="food-title" className="t-h2">
        אוכל וכשרות
      </h2>
      <p className="t-meta mt-1">
        קישורים חיצוניים בלבד. Japanuva לא בדקה את המידע באתרים האלה: בדקו מועדים וכשרות ישירות מולם.
      </p>
      <ul className="mt-3 space-y-2">
        {FOOD_LINKS.map((l) => (
          <li key={l.href}>
            <ExternalA href={l.href} className="link-inline inline-flex items-center gap-1 font-semibold">
              <bdi dir="ltr">{l.label}</bdi>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </ExternalA>
            <span className="text-sm text-muted"> · {l.description} · אתר חיצוני</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
