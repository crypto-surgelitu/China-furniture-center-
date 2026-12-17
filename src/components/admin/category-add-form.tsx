"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { createCategory } from "@/features/categories/actions";
import { categoryInputSchema } from "@/features/categories/schemas";
import type { Category } from "@/features/categories/types";

/**
 * Add-category panel (Stitch export "Admin Categories", right column),
 * Phase 4.2b: wired to `createCategory(data)` (src/features/categories/
 * actions.ts, backend-owned) via RHF + zodResolver(categoryInputSchema) per
 * the Admin Forms Standard. The contract requires a kebab-case slug, so the
 * panel carries a slug input beside Name; description and sortOrder stay
 * optional at the contract and are not shown. Errors render in one
 * role="alert" banner (the action's public message + fieldErrors never leak
 * internals). Success resets the panel and `router.refresh()` updates the
 * tree. The form is `noValidate` with kept `required` semantics, and submit
 * is disabled while pending so Enter cannot double-create (Phase 3 security
 * handoff constraint, docs/TASKS.md §7).
 */

const LABEL_CLASSES = "mb-2 block text-xs font-medium tracking-label text-charcoal";
const INPUT_CLASSES = "h-11 bg-ivory px-3.5 placeholder:text-taupe";
const SELECT_CLASSES =
  "h-11 w-full rounded-lg border border-input bg-ivory px-3.5 text-base text-charcoal transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

type CategoryFormValues = z.input<typeof categoryInputSchema>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

export function CategoryAddForm({
  parents,
}: {
  parents: Array<Pick<Category, "id" | "name">>;
}) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: { name: "", slug: "", parentId: null },
  });

  async function onSubmit(values: CategoryFormValues) {
    if (isSubmitting) return;
    setErrorMessage(null);

    const result = await createCategory(values);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    reset();
    router.refresh();
  }

  return (
    <aside
      id="add-category"
      className="scroll-mt-32 border border-hairline bg-stone p-6 lg:scroll-mt-24"
    >
      <h2 className="border-b border-hairline pb-4 font-heading text-2xl tracking-tight text-charcoal">
        Add category
      </h2>

      {errorMessage ? (
        <div
          id="category-add-error"
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-ivory px-4 py-3"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0 text-brand-red"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-brand-red">{errorMessage}</p>
        </div>
      ) : null}

      <form className="mt-6 space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label htmlFor="category-name" className={LABEL_CLASSES}>
            Name
          </label>
          <Input
            id="category-name"
            required
            placeholder="e.g. Dining Room"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "category-name-error" : undefined}
            className={INPUT_CLASSES}
            {...register("name")}
          />
          <FieldError id="category-name-error" message={errors.name?.message} />
        </div>
        <div>
          <label htmlFor="category-slug" className={LABEL_CLASSES}>
            Slug
          </label>
          <Input
            id="category-slug"
            required
            placeholder="e.g. dining-room"
            aria-invalid={errors.slug ? true : undefined}
            aria-describedby={errors.slug ? "category-slug-error" : undefined}
            className={INPUT_CLASSES}
            {...register("slug")}
          />
          <FieldError id="category-slug-error" message={errors.slug?.message} />
        </div>
        <div>
          <label htmlFor="category-parent" className={LABEL_CLASSES}>
            Parent category (optional)
          </label>
          <select
            id="category-parent"
            className={SELECT_CLASSES}
            {...register("parentId", {
              setValueAs: (value: string) => (value ? value : null),
            })}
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
            type="button"
            onClick={() => {
              reset();
              setErrorMessage(null);
            }}
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11 px-5",
            })}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className={buttonVariants({ className: "min-h-11 px-5" })}
          >
            {isSubmitting ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </aside>
  );
}
