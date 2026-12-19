"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const sw = typeof navigator !== "undefined" ? navigator.serviceWorker : undefined;
  if (!sw) return () => {};
  sw.addEventListener("controllerchange", onChange);
  void sw.ready.then(onChange).catch(() => {});
  return () => sw.removeEventListener("controllerchange", onChange);
}

/** True when the service worker controls this page, so visited pages keep working offline. */
export function useOfflineReady() {
  return useSyncExternalStore(
    subscribe,
    () => Boolean(navigator.serviceWorker?.controller),
    () => false,
  );
}
