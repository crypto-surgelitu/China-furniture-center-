"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { updateEnquiryStatus } from "@/features/enquiries/actions";
import type { EnquiryStatus } from "@/features/enquiries/types";

/**
 * Enquiry status select (Stitch export "Admin Enquiries": the per-row
 * `row-status-select` and the detail panel's STATUS select). It calls the live
 * staff action `updateEnquiryStatus(enquiryId, status)` — the ONLY props that
 * cross the client boundary are the id and the status, so customer PII stays
 * in server-rendered markup (docs/TASKS.md §7, Phase 3.6 data-minimisation
 * note). Errors render inline with role="alert"; success is the refreshed
 * row/panel after router.refresh(). A null status renders the disabled
 * placeholder variant ([STATUS HERE], DESIGN.md §11).
 */

const STATUS_OPTIONS: ReadonlyArray<{ value: EnquiryStatus; label: string }> = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "closed", label: "Closed" },
];

const SELECT_CLASSES =
  "min-h-11 w-full appearance-none rounded border border-hairline bg-ivory px-2.5 text-xs font-medium tracking-label transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

function toStatus(value: string): EnquiryStatus | null {
  const option = STATUS_OPTIONS.find((entry) => entry.value === value);
  return option ? option.value : null;
}

export function EnquiryStatusSelect({
  enquiryId,
  status,
  className = "",
}: {
  enquiryId: string;
  status: EnquiryStatus | null;
  className?: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState<EnquiryStatus | null>(status);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange(value: string) {
    const next = toStatus(value);
    if (!next || next === current || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await updateEnquiryStatus(enquiryId, next);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setCurrent(next);
      router.refresh();
    } catch {
      // Transport failure only — the message stays generic (AGENTS.md §7).
      setError("The status could not be changed. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const toneClasses = current === "new" ? "text-brand-red" : "text-taupe";

  return (
    <div className={className}>
      <select
        aria-label="Enquiry status"
        aria-busy={pending}
        disabled={current === null || pending}
        value={current ?? ""}
        className={`${SELECT_CLASSES} ${current === null ? "text-taupe" : toneClasses}`}
        onChange={(event) => void handleChange(event.target.value)}
      >
        {current === null ? (
          <option value="">[STATUS HERE]</option>
        ) : (
          STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))
        )}
      </select>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-brand-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}
