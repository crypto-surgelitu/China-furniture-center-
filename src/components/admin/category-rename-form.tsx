"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import { updateCategory } from "@/features/categories/actions";
import { categoryInputSchema } from "@/features/categories/schemas";

/**
 * Per-row category rename (Phase 4.2b): the export's Rename affordance, now
 * wired to `updateCategory(id, data)` (Partial<CategoryInput> — name only,
 * slug untouched). The form schema is `categoryInputSchema.pick({ name })`
 * so the rule cannot drift from the contract. Renders the Rename button
 * until toggled, then an inline RHF + zodResolver form with Save/Cancel;
 * errors render in a role="alert" banner and success closes the editor and
 * `router.refresh()`s the tree. Delete and drag-reorder stay disabled
 * (no contract — docs/TASKS.md).
 */

const renameSchema = categoryInputSchema.pick({ name: true });

type RenameValues = z.input<typeof renameSchema>;

export function CategoryRenameForm({
  categoryId,
  name,
}: {
  categoryId: string;
  name: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RenameValues>({
    resolver: zodResolver(renameSchema),
    defaultValues: { name },
  });

  async function onSubmit(values: RenameValues) {
    if (isSubmitting) return;
    setErrorMessage(null);

    const result = await updateCategory(categoryId, values);

    if (!result.ok) {
      setErrorMessage(result.error.message);
      return;
    }

    setEditing(false);
    reset(values);
    router.refresh();
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => {
          reset({ name });
          setErrorMessage(null);
          setEditing(true);
        }}
        className="inline-flex min-h-11 items-center px-2 text-sm whitespace-nowrap text-charcoal transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
      >
        Rename
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex max-w-80 flex-col gap-2"
    >
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-ivory px-3 py-2"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0 text-brand-red"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-brand-red">{errorMessage}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label={`New name for ${name}`}
          required
          placeholder="Category name"
          aria-invalid={errors.name ? true : undefined}
          className="h-11 w-44 bg-ivory px-3.5 placeholder:text-taupe"
          {...register("name")}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          className={buttonVariants({ className: "min-h-11 px-3" })}
        >
          {isSubmitting ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => {
            reset({ name });
            setErrorMessage(null);
            setEditing(false);
          }}
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11 px-3",
          })}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
