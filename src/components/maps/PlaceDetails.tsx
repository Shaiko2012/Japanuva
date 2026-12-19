"use client";

import { AlertTriangle, Clock, ExternalLink, Ticket } from "lucide-react";
import type { MapStop } from "@/lib/dayStops";
import { hoursOnDate, permanentlyClosed } from "@/lib/openingHours";
import { formatDayHe } from "@/lib/tripSummary";
import { usePlaceInfo } from "@/store/placeCache";
import type { PlaceInfo } from "@/types/placeInfo";
import { ShowDriverButton } from "./DriverCard";
import { OpenInMaps } from "./OpenInMaps";
import { PlacePhoto } from "@/components/ui/Photo";

/** Opening hours for one date, from Google's regular hours. Renders nothing when Google has none. */
export function HoursForDate({ info, date }: { info: PlaceInfo | undefined; date?: string }) {
  if (!info || !date) return null;
  if (permanentlyClosed(info)) {
    return (
      <p className="flex items-center gap-1.5 text-sm font-semibold text-danger">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
        לפי Google המקום נסגר לצמיתות
      </p>
    );
  }
  const hours = hoursOnDate(info.periods, date);
  if (hours.status === "unknown") return null;
  const day = formatDayHe(date, { weekday: "long" });
  if (hours.status === "closed") {
    return (
      <p className="flex items-center gap-1.5 text-sm font-semibold text-danger">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
        סגור ב{day} (לפי השעות הרגילות ב־Google)
      </p>
    );
  }
  return (
    <p className="flex items-center gap-1.5 text-sm">
      <Clock className="h-4 w-4 shrink-0 text-muted" aria-hidden />
      <span>
        {day}:{" "}
        {hours.status === "always" ? "פתוח 24 שעות" : <bdi dir="ltr">{hours.ranges.join(", ")}</bdi>}
        <span className="text-muted"> · שעות רגילות, בחגים ייתכנו שינויים</span>
      </span>
    </p>
  );
}

/** Small "from Google Maps" credit, required wherever Places data is shown off a Google map. */
export function GoogleCredit() {
  return (
    <p className="text-[0.7rem] text-muted" dir="ltr">
      Google Maps
    </p>
  );
}

/** What a map popup shows for one stop: name, address, that day's hours, ticket link, navigation. */
export function PlaceDetails({ stop }: { stop: MapStop }) {
  const info = usePlaceInfo(stop.placeId);
  return (
    <div className="w-[min(16rem,70vw)] space-y-2 text-right" dir="rtl">
      {info?.photos?.[0] && (
        <PlacePhoto photo={info.photos[0]} alt={`צילום של ${stop.name}`} sizes="256px" />
      )}
      <div>
        <p className="font-semibold leading-snug">
          {stop.kind === "hotel" ? "לינה: " : stop.order ? `${stop.order}. ` : ""}
          <bdi>{stop.name}</bdi>
        </p>
        {stop.address && stop.address !== stop.name && (
          <p className="mt-0.5 text-xs text-muted">
            <bdi>{stop.address}</bdi>
          </p>
        )}
        {stop.date && (
          <p className="mt-0.5 text-xs text-muted">{formatDayHe(stop.date, { weekday: "long", day: "numeric", month: "long" })}</p>
        )}
      </div>
      <HoursForDate info={info} date={stop.date} />
      {stop.ticketLink && (
        <a
          href={stop.ticketLink}
          target="_blank"
          rel="noreferrer"
          className="link-inline inline-flex items-center gap-1 text-sm"
        >
          <Ticket className="h-4 w-4" aria-hidden />
          הכרטיסים שנשמרו
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          <span className="sr-only"> (חלון חדש)</span>
        </a>
      )}
      <ShowDriverButton
        target={{ name: stop.name, address: stop.address, placeId: stop.placeId, lat: stop.lat, lng: stop.lng }}
      />
      <OpenInMaps
        label={stop.name}
        target={{ name: stop.name, address: stop.address, placeId: stop.placeId, lat: stop.lat, lng: stop.lng }}
      />
      {info && <GoogleCredit />}
    </div>
  );
}
