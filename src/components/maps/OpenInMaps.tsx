import { ExternalLink } from "lucide-react";
import { navLinks, type MapTarget } from "@/lib/mapLinks";
import { cn } from "@/lib/utils";

/** Google Maps, Apple Maps and Waze links for one place. */
export function OpenInMaps({
  target,
  label,
  className,
}: {
  target: MapTarget;
  /** Spoken place name, so each link reads "Google Maps: <place>". */
  label: string;
  className?: string;
}) {
  const links = navLinks(target);
  const items = [
    { href: links.google, name: "Google Maps" },
    { href: links.apple, name: "Apple Maps" },
    { href: links.waze, name: "Waze" },
  ];
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {items.map((item) => (
        <a
          key={item.name}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary btn-sm"
          aria-label={`פתיחת ${label} ב־${item.name} (חלון חדש)`}
        >
          {item.name}
          <ExternalLink aria-hidden />
        </a>
      ))}
    </div>
  );
}
