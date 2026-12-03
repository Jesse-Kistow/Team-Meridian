/**
 * The red LIVE badge shown while an event is happening (see lib/events/live.ts).
 * `showWhenOff` keeps a greyed-out badge in place when the event isn't live, which the
 * organizer's list uses; attendee pages only show it while the event is live.
 */
export default function LiveBadge({ live, showWhenOff = false, className = "" }: { live: boolean; showWhenOff?: boolean; className?: string }) {
  if (!live && !showWhenOff) return null;
  return (
    <span
      title={live ? "This event is live now" : "Not live"}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-wider ${
        live ? "bg-[#E5263B] text-white shadow-[0_0_0_3px_rgba(229,38,59,0.15)]" : "bg-[#F1EFF3] text-[#B3AEB9]"
      } ${className}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${live ? "bg-white" : "bg-[#C9C4CF]"}`} />
      </span>
      LIVE
      <span className="sr-only">{live ? " now" : " (not live)"}</span>
    </span>
  );
}
