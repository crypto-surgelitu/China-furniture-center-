"use client";

import type { FormEvent } from "react";

import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import type { Category } from "@/features/categories/types";

/**
 * Add-category panel (Stitch export "Admin Categories", right column).
 * VISUAL ONLY for now: the export's Save flow maps to `createCategory`
 * (docs/API.md §6) which is NOT implemented, so Save renders disabled and the
 * panel is flagged NEEDS-BACKEND (docs/TASKS.md §6, Phase 3.9). The form is a
 * real <form> with preventDefault so Enter cannot trigger a stray native GET
 * navigation (Phase 3 security handoff constraint, docs/TASKS.md §7). When the
 * action lands this becomes an RHF + zodResolver(categoryInputSchema) form per
 * the Admin Forms Standard (docs/DECISIONS.md, 2026-12-16) — deferred here
 * because there is no submission boundary to validate against yet.
 */

const LABEL_CLASSES = "mb-2 block text-xs font-medium tracking-label text-charcoal";
const INPUT_CLASSES = "h-11 bg-ivory px-3.5 placeholder:text-taupe";
const SELECT_CLASSES =
  "h-11 w-full rounded-lg border border-input bg-ivory px-3.5 text-base text-charcoal transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export function CategoryAddForm({
  parents,
}: {
  parents: Array<Pick<Category, "id" | "name">>;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <aside
      id="add-category"
      className="scroll-mt-32 border border-hairline bg-stone p-6 lg:scroll-mt-24"
    >
      <h2 className="border-b border-hairline pb-4 font-heading text-2xl tracking-tight text-charcoal">
        Add category
      </h2>
      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="category-name" className={LABEL_CLASSES}>
            Name
          </label>
          <Input
            id="category-name"
            name="name"
            placeholder="e.g. Dining Room"
            className={INPUT_CLASSES}
          />
        </div>
        <div>
          <label htmlFor="category-parent" className={LABEL_CLASSES}>
            Parent category (optional)
          </label>
          <select
            id="category-parent"
            name="parent"
            className={SELECT_CLASSES}
            defaultValue=""
          >
            <option value="">None (Top-level category)</option>
            {parents.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-hairline pt-4">
          <button
            type="reset"
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11 px-5",
            })}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled
            className={buttonVariants({ className: "min-h-11 px-5" })}
          >
            Save
          </button>
        </div>
      </form>
    </aside>
  );
}
