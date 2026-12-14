"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setNearMeCountry } from "@/app/(site)/events/_actions";
import { countryName } from "@/lib/location/caribbean";
import { countryFromCoords } from "@/lib/location/nearest";

type Props = {
  /** The country "Events near me" is set to, or null when showing all events. */
  nearCountry: string | null;
};

const LOCATE_TIMEOUT_MS = 15_000;

/** Asks the browser for the person's position. Rejects with a GeolocationPositionError-like code. */
function locate(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject({ code: "unsupported" });
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      // Country-level accuracy is plenty, so allow a cached, low-power fix
      enableHighAccuracy: false,
      maximumAge: 60 * 60 * 1000,
      timeout: LOCATE_TIMEOUT_MS,
    });
  });
}

function errorMessage(err: unknown): string {
  const code = (err as { code?: unknown })?.code;
  if (code === 1) {
    return "Location permission is off, so you're seeing all events. To see events near you, allow location for this site in your browser settings and try again.";
  }
  if (code === "unsupported") return "This browser can't share your location, so you're seeing all events.";
  return "We couldn't get your location just now, so you're seeing all events. Try again in a moment.";
}

/** "All events" / "Events near me" switch at the top of Discover. */
export default function NearMeToggle({ nearCountry }: Props) {
  const router = useRouter();
  const [locating, setLocating] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const busy = locating || pending;
  const nearMe = nearCountry !== null;

  const apply = (code: string | null) =>
    startTransition(async () => {
      try {
        const result = await setNearMeCountry(code);
        if (!result.ok) setMessage("Something went wrong. Try again in a moment.");
        router.refresh();
      } catch {
        // Offline or the server hiccuped: keep the page as it was rather than showing an error screen
        setMessage("Couldn't switch just now. Check your connection and try again.");
      }
    });

  async function chooseNearMe() {
    if (nearMe || busy) return;
    setMessage(null);
    setLocating(true);
    try {
      const pos = await locate();
      const code = countryFromCoords(pos.coords.latitude, pos.coords.longitude);
      if (!code) {
        setMessage("You don't seem to be in a Caribbean country right now, so you're seeing all events.");
        return;
      }
      apply(code);
    } catch (err) {
      setMessage(errorMessage(err));
    } finally {
      setLocating(false);
    }
  }

  function chooseAll() {
    if (!nearMe || busy) return;
    setMessage(null);
    apply(null);
  }

  const seg = (active: boolean) =>
    `flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-bold transition-colors disabled:cursor-wait ${active ? "bg-brand text-white" : "text-ink hover:bg-brand-soft"}`;

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Which events to show" className="flex w-max items-center gap-1 rounded-full border border-line bg-white p-1">
        <button type="button" aria-pressed={!nearMe} disabled={busy} onClick={chooseAll} className={seg(!nearMe)}>
          All events
        </button>
        <button type="button" aria-pressed={nearMe} disabled={busy} onClick={() => void chooseNearMe()} className={seg(nearMe)}>
          <PinIcon />
          {locating ? "Finding you…" : nearMe ? `Near me · ${countryName(nearCountry)}` : "Events near me"}
        </button>
      </div>
      <p aria-live="polite" className="max-w-xl text-xs text-ink-muted">
        {message ?? (nearMe ? `Showing events in ${countryName(nearCountry)}.` : "Showing events across the Caribbean.")}
      </p>
    </div>
  );
}

function PinIcon() {
  return (
    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}
