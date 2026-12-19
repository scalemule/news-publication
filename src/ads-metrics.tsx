"use client";
/** Mount the ad observers once per page. See ./ads-observe.ts for the rules. */
import { useEffect, useRef } from "react";
import { observeAdUnits, type AdsMetricsProps } from "./ads-observe";

export type { AdTrackEvent, AdsMetricsProps } from "./ads-observe";
export { AD_MEASUREMENT_VERSION, AD_VIEW_DWELL_MS, AD_VIEW_THRESHOLD } from "./ads-observe";

export function AdsMetrics({ track, enabled = true }: AdsMetricsProps) {
  // A host may pass a new `track` function on every render. Observing again
  // would report each unit again with a new showing, so the observer is kept
  // and always calls the latest function.
  const latest = useRef(track);
  latest.current = track;
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;
    return observeAdUnits((event) => latest.current(event));
  }, [enabled]);
  return null;
}
