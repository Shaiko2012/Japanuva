"use client";

import { useOnline } from "@/hooks/useOnline";

/** Why a map did not load: no connection (and not saved yet), or a plain failure. */
export function MapUnavailable({ rest }: { rest?: string }) {
  const online = useOnline();
  return (
    <>
      {online ? "המפה לא נטענה." : "אין חיבור, והמפה של העמוד הזה עוד לא נשמרה במכשיר."}
      {rest ? ` ${rest}` : null}
    </>
  );
}
