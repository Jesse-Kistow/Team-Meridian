"use client";

import { useState } from "react";
import { ShareIcon } from "./EventIcons";

type Props = {
  title: string;
  /** Path to share, e.g. "/events/abc". Defaults to the current page. */
  path?: string;
  className?: string;
  /** Visible label; pass "" for an icon-only button. */
  label?: string;
};

/** Uses the phone/desktop share sheet when available, otherwise copies the link. */
export default function ShareButton({
  title,
  path,
  className = "flex items-center gap-2.5 text-[13px] text-[#211E29] hover:text-[#713EFF]",
  label = "Share",
}: Props) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = path ? new URL(path, window.location.origin).toString() : window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user cancelled the share sheet, nothing to do */
    }
  }

  return (
    <button type="button" onClick={() => void share()} aria-label={label ? undefined : `Share ${title}`} className={className}>
      <ShareIcon /> {copied ? "Link copied" : label}
    </button>
  );
}
