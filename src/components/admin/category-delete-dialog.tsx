"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, LoaderCircle, Trash2 } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { Button } from "@/components/ui/button";
import { deleteCategory } from "@/features/categories/actions";
import type { CategoryTree } from "@/features/categories/types";

/**
 * Category delete confirmation (Phase 9.6a, Stitch "Admin Categories").
 *
 * Mirrors the products delete modal (focus + Escape + backdrop close, plain
 * role="alert" errors, pending state). When the category still holds
 * products, the modal requires a move target before confirming; when it has
 * sub-categories, it explains the guard and offers no destructive action.
 * The server action re-checks both conditions, so this UI is a convenience,
 * never the authority.
 */

export type CategoryDeleteTarget = {
  id: string;
  name: string;
  parentId: string | null;
  productCount: number;
  childCount: number;
};

type MoveTarget = { id: string; name: string };

function moveTargetsFor(
  target: CategoryDeleteTarget,
  groups: CategoryTree[],
): MoveTarget[] {
  if (target.parentId === null) {
    return groups
      .filter((group) => group.id !== target.id)
      .map(({ id, name }) => ({ id, name }));
  }

  const parent = groups.find((group) => group.id === target.parentId);
  if (!parent) return [];

  return parent.children
    .filter((child) => child.id !== target.id)
    .map(({ id, name }) => ({ id, name }));
}

export function CategoryDeleteDialog({
  target,
  groups,
  onClose,
  onDeleted,
}: {
  target: CategoryDeleteTarget | null;
  groups: CategoryTree[];
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moveTo, setMoveTo] = useState("");
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const open = target !== null;
  // Capture past the null guard: narrowing does not survive the async closure.
  const item = target;

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, pending]);

  if (!item) return null;

  const moveTargets = moveTargetsFor(item, groups);
  const hasChildren = item.childCount > 0;
  const needsMove = item.productCount > 0 && !hasChildren;
  const canConfirm = !hasChildren && (!needsMove || moveTo !== "");

  async function handleConfirm() {
    if (!item || pending || !canConfirm) return;
    setPending(true);
    setError(null);
    try {
      const result = await deleteCategory(
        item.id,
        needsMove ? moveTo : undefined,
      );
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      onDeleted();
    } catch {
      // Transport failure only — the message stays generic (AGENTS.md §7).
      setError("The category could not be deleted. Please try again.");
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
        aria-labelledby="category-delete-title"
        aria-describedby="category-delete-body"
      >
        <AdminCard className="w-full max-w-md p-6 md:p-8">
          <h2
            id="category-delete-title"
            className="font-heading text-2xl tracking-tight text-charcoal"
          >
            Delete this category?
          </h2>
          <div id="category-delete-body" className="mt-3 space-y-3">
            <p className="text-sm font-medium text-charcoal">{item.name}</p>

            {hasChildren ? (
              <p className="text-sm text-taupe">
                This category has {item.childCount}{" "}
                {item.childCount === 1 ? "sub-category" : "sub-categories"}.
                Delete the sub-categories first.
              </p>
            ) : needsMove ? (
              <>
                <p className="text-sm text-taupe">
                  This category has {item.productCount}{" "}
                  {item.productCount === 1 ? "product" : "products"}. Choose
                  where to move them before deleting.
                </p>
                <div>
                  <label
                    htmlFor="category-move-to"
                    className="mb-2 block text-xs font-medium tracking-label text-charcoal"
                  >
                    Move products to
                  </label>
                  <select
                    id="category-move-to"
                    value={moveTo}
                    disabled={pending}
                    onChange={(event) => setMoveTo(event.target.value)}
                    className="h-11 w-full rounded-lg border border-input bg-ivory px-3.5 text-base text-charcoal transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
                  >
                    <option value="">Select a category</option>
                    {moveTargets.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                  {moveTargets.length === 0 ? (
                    <p className="mt-2 text-sm text-brand-red">
                      Create another{" "}
                      {item.parentId === null
                        ? "top-level category"
                        : "sub-category under the same parent"}{" "}
                      first.
                    </p>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="text-sm text-taupe">
                Are you sure? This cannot be undone.
              </p>
            )}
          </div>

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
              {hasChildren ? "Close" : "Cancel"}
            </Button>
            {hasChildren ? null : (
              <Button
                type="button"
                disabled={pending || !canConfirm}
                aria-busy={pending}
                className="min-h-11 px-5"
                onClick={handleConfirm}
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
            )}
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
