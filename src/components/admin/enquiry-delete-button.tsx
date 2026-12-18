"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, LoaderCircle, Trash2 } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { Button } from "@/components/ui/button";
import { deleteEnquiry } from "@/features/enquiries/actions";

/**
 * Per-row enquiry delete affordance + confirmation modal (Phase 9.6c),
 * mirroring the category delete dialog. Only the enquiry id crosses into the
 * client — customer PII stays server-rendered (same rule as
 * EnquiryStatusSelect and EnquiryRow). The wrapper stops click propagation so
 * button and dialog clicks never trigger EnquiryRow's row-click selection;
 * the dialog lives inside the cell but is fixed to the viewport.
 */

export function EnquiryDeleteButton({ enquiryId }: { enquiryId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);

  return (
    <div onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={() => {
          setDialogKey((key) => key + 1);
          setOpen(true);
        }}
        className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm whitespace-nowrap text-taupe transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
      >
        <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
        Delete
      </button>
      {open ? (
        <DeleteEnquiryDialog
          key={dialogKey}
          enquiryId={enquiryId}
          onClose={() => setOpen(false)}
          onDeleted={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function DeleteEnquiryDialog({
  enquiryId,
  onClose,
  onDeleted,
}: {
  enquiryId: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, pending]);

  async function handleDelete() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await deleteEnquiry(enquiryId);
      if (!result.success) {
        setError(result.error);
        return;
      }
      onDeleted();
    } catch {
      // Transport failure only — the message stays generic (AGENTS.md §7).
      setError("The enquiry could not be deleted. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-delete-title"
        aria-describedby="enquiry-delete-body"
      >
        <AdminCard className="w-full max-w-md p-6 md:p-8">
          <h2
            id="enquiry-delete-title"
            className="font-heading text-2xl tracking-tight text-charcoal"
          >
            Delete this enquiry?
          </h2>
          <p id="enquiry-delete-body" className="mt-3 text-sm text-taupe">
            This cannot be undone.
          </p>

          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-stone px-4 py-3"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0 text-brand-red"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p className="text-sm text-brand-red">{error}</p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 px-5"
              onClick={onClose}
              disabled={pending}
              ref={cancelRef}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pending}
              aria-busy={pending}
              className="min-h-11 px-5"
              onClick={handleDelete}
            >
              {pending ? (
                <>
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  Deleting…
                </>
              ) : (
                <>
                  <Trash2
                    className="size-4"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  Delete
                </>
              )}
            </Button>
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
