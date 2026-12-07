// "Copy link" and "WhatsApp" on the job page (P7-T6, F-32).
import { useState } from "react";
import toast from "react-hot-toast";
import { Check, Link2, MessageCircle } from "lucide-react";
import { postingUrl, shareText, whatsappHref } from "../lib/share";

// Icon buttons in the job page's action row; the label is the tooltip and the accessible name.
const button = "flex h-9 w-9 items-center justify-center rounded-md text-[var(--color-secondary)] hover:bg-sky-50 cursor-pointer";

export default function SharePosting({ posting }) {
  const [copied, setCopied] = useState(false);
  const url = postingUrl(posting.id, window.location.origin);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      toast.success("Link copied. Batchmates log in to the portal to open it.");
    } catch {
      // No clipboard access (an http page or a blocked permission): show the link to copy by hand.
      toast(`Copy this link: ${url}`, { duration: 10000 });
    }
  };

  return (
    <>
      <button type="button" onClick={copy} className={button} title={copied ? "Copied" : "Copy link"} aria-label={copied ? "Link copied" : "Copy link"}>
        {copied ? <Check size={17} aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />}
      </button>
      <a href={whatsappHref(shareText(posting, url))} target="_blank" rel="noopener noreferrer" className={button} title="Share on WhatsApp" aria-label="Share on WhatsApp">
        <MessageCircle size={17} aria-hidden="true" />
      </a>
    </>
  );
}
