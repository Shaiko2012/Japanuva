"use client";

import Image from "next/image";
import type { CommonsPhoto } from "@/data/cityPhotos";
import type { PhotoRef } from "@/types/placeInfo";
import { cn } from "@/lib/utils";

/** Calm fallback when there is no licensed photo: the brand's wave pattern in the card colour. */
export function PhotoPlaceholder({ className }: { className?: string }) {
  return <div className={cn("seigaiha bg-surface-tint", className)} aria-hidden />;
}

/** A Wikimedia Commons photo with author, license and file-page link, as its license requires. */
export function CommonsImage({
  photo,
  sizes,
  className,
  priority,
}: {
  photo: CommonsPhoto;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <figure className={className}>
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-surface-tint">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      </div>
      <figcaption className="mt-1.5 text-[0.7rem] leading-4 text-muted">
        צילום:{" "}
        <a href={photo.filePage} target="_blank" rel="noreferrer" className="hover:underline">
          <bdi dir="ltr">{photo.author}</bdi>
          <span className="sr-only"> (דף הקובץ בוויקישיתוף, חלון חדש)</span>
        </a>
        {" · "}
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer license" className="hover:underline">
          <bdi dir="ltr">{photo.license}</bdi>
          <span className="sr-only"> (רישיון, חלון חדש)</span>
        </a>
        {" · "}
        <span dir="ltr" className="whitespace-nowrap">Wikimedia Commons</span>
      </figcaption>
    </figure>
  );
}

/** A Google Places photo through our server proxy, with the photographer credit Google requires. */
export function PlacePhoto({
  photo,
  alt,
  sizes,
  className,
  aspect = "aspect-[16/9]",
  compact,
}: {
  photo: PhotoRef;
  alt: string;
  sizes: string;
  className?: string;
  aspect?: string;
  /** Small thumbnails put the credit in a tooltip-sized caption under the image. */
  compact?: boolean;
}) {
  const author = photo.authors.find((a) => a.displayName);
  return (
    <figure className={className}>
      <div className={cn("relative overflow-hidden rounded-xl bg-surface-tint", aspect)}>
        <Image src={`/api/place-photo/${photo.name}`} alt={alt} fill sizes={sizes} className="object-cover" />
      </div>
      <figcaption className={cn("mt-1 text-muted", compact ? "text-[0.62rem] leading-3" : "text-[0.7rem] leading-4")}>
        {author ? (
          <>
            {compact ? "" : "צילום: "}
            {author.uri ? (
              <a href={author.uri} target="_blank" rel="noreferrer" className="hover:underline">
                <bdi>{author.displayName}</bdi>
                <span className="sr-only"> (חלון חדש)</span>
              </a>
            ) : (
              <bdi>{author.displayName}</bdi>
            )}
            {" · "}
          </>
        ) : null}
        <span dir="ltr">Google Maps</span>
      </figcaption>
    </figure>
  );
}
