"use client";

import { useExchangeRate, yenToShekel } from "@/hooks/useExchangeRate";
import { cn, formatNumber } from "@/lib/utils";

/** Format a yen amount as shekels at the shared rate, for plain strings. */
export function useShekelFormat() {
  const { rate } = useExchangeRate();
  return (jpy: number) => `₪${formatNumber(yenToShekel(jpy, rate))}`;
}

/**
 * A cost shown in shekels first, with the original yen amount beside it.
 * Prices are entered in yen (that is what Japanese sites show), so the yen stays visible.
 */
export function Money({
  jpy,
  yen = true,
  className,
  yenClassName,
}: {
  jpy: number;
  /** Show the yen amount after the shekel amount. */
  yen?: boolean;
  className?: string;
  yenClassName?: string;
}) {
  const { rate } = useExchangeRate();
  return (
    <span className={cn("tabular inline-flex flex-wrap items-baseline gap-x-1.5", className)}>
      <span dir="ltr">₪{formatNumber(yenToShekel(jpy, rate))}</span>
      {yen && (
        <span
          dir="ltr"
          className={cn("text-[0.8em] font-normal text-muted", yenClassName)}
        >
          ¥{formatNumber(jpy)}
        </span>
      )}
    </span>
  );
}

/** Small "≈ ₪…" hint for yen input fields. */
export function ShekelHint({ jpy }: { jpy: number }) {
  const { rate } = useExchangeRate();
  if (!jpy) return null;
  return (
    <span className="t-meta shrink-0 tabular" dir="ltr">
      ≈ ₪{formatNumber(yenToShekel(jpy, rate))}
    </span>
  );
}
