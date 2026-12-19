"use client";

import { useState } from "react";
import Link from "next/link";
import type { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { AdminCard } from "@/components/admin/admin-card";
import { ProductImagesSection } from "@/components/admin/product-images-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Category } from "@/features/categories/types";
import { createProduct, updateProduct } from "@/features/products/actions";
import { productInputSchema } from "@/features/products/schemas";
import type {
  Availability,
  Product,
  ProductStatus,
} from "@/features/products/types";

/**
 * Shared admin Add/Edit product form (DESIGN.md §9 "Add / Edit product",
 * Phase 3.7). One form for both routes — the pages only decide the mode and
 * the prefill. Validation is the backend contract itself
 * (`productInputSchema`, zodResolver) so client and server agree field for
 * field, and the submit calls the live actions `createProduct` /
 * `updateProduct`. Dropdowns are native selects bound with `register`: no
 * extra component API, native keyboard/a11y semantics, 44px targets.
 * Everything here is client-side interactivity only; all data arrives as
 * props from the server pages (AGENTS.md §4 — components never call
 * Supabase).
 */

type ProductFormValues = z.input<typeof productInputSchema>;
type ProductPayload = z.output<typeof productInputSchema>;

type ProductFormProps =
  | { mode: "create"; categories: Category[]; product?: undefined }
  | { mode: "edit"; categories: Category[]; product: Product };

const STATUS_OPTIONS: readonly { value: ProductStatus; label: string }[] = [
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
];

const AVAILABILITY_OPTIONS: readonly {
  value: Availability;
  label: string;
}[] = [
  { value: "in_stock", label: "In stock" },
  { value: "made_to_order", label: "Made to order" },
  { value: "out_of_stock", label: "Out of stock" },
];

const LABEL_CLASSES = "mb-2 block text-xs font-medium tracking-label text-charcoal";
const INPUT_CLASSES = "h-11 bg-ivory px-3.5 placeholder:text-taupe";

/**
 * Specification fields (Phase 13p). The public product page reads these keys
 * out of the product's `specification` record; the backend contract already
 * accepts and persists that record (productInputSchema.specification) — the
 * form simply never exposed it, so owners could not change the page's spec
 * rows. Keys must match ProductDetails' SPEC_ROWS one for one. All optional:
 * a blank field is stored as "no value" and the public page drops the row.
 */
const SPEC_FIELDS = [
  { key: "dimensions", label: "Dimensions", placeholder: "e.g. 220 × 95 × 85 cm" },
  { key: "material", label: "Material", placeholder: "e.g. Kiln-dried hardwood" },
  { key: "colour", label: "Colour", placeholder: "e.g. Ivory bouclé" },
  {
    key: "seating_capacity",
    label: "Seating capacity",
    placeholder: "e.g. 3 seater",
  },
  { key: "finish", label: "Finish", placeholder: "e.g. Hand-rubbed walnut" },
] as const;

/** Stored spec values may be strings or numbers — text inputs need strings. */
function specFieldText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

/**
 * Build the `specification` record for save: the 5 documented keys follow
 * "blank means no value" (so a cleared field is removed, not stored as an
 * empty string), while any other keys already on the record are left alone —
 * the form updates only what it owns (Phase 13p).
 */
function buildSpecification(
  existing: Record<string, unknown> | null | undefined,
  values: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  const next: Record<string, unknown> = { ...(existing ?? {}) };
  for (const field of SPEC_FIELDS) {
    const raw = values?.[field.key];
    const text = typeof raw === "string" ? raw.trim() : "";
    if (text.length > 0) next[field.key] = text;
    else delete next[field.key];
  }
  return Object.keys(next).length > 0 ? next : null;
}
const SELECT_CLASSES =
  "h-11 w-full rounded-lg border border-input bg-ivory px-3.5 text-base text-charcoal transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: string;
}) {
  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className="flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-stone px-4 py-3"
    >
      {isError ? (
        <CircleAlert
          className="mt-0.5 size-4 shrink-0 text-brand-red"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ) : (
        <CircleCheck
          className="mt-0.5 size-4 shrink-0 text-charcoal"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      )}
      <p className={isError ? "text-sm text-brand-red" : "text-sm text-charcoal"}>
        {children}
      </p>
    </div>
  );
}

export function ProductForm({ mode, categories, product }: ProductFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  // Phase 9.2: createProduct returns the new row's id — held here so the
  // Images section can flush files staged before the row existed.
  const [createdId, setCreatedId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProductFormValues, unknown, ProductPayload>({
    resolver: zodResolver(productInputSchema),
    defaultValues: {
      name: product?.name ?? "",
      slug: product?.slug ?? "",
      categoryId: product?.categoryId ?? "",
      description: product?.description ?? "",
      price: product?.price ?? "",
      oldPrice: product?.oldPrice ?? "",
      availability: product?.availability ?? undefined,
      status: product?.status ?? "draft",
      specification: {
        dimensions: specFieldText(product?.specification?.dimensions),
        material: specFieldText(product?.specification?.material),
        colour: specFieldText(product?.specification?.colour),
        seating_capacity: specFieldText(product?.specification?.seating_capacity),
        finish: specFieldText(product?.specification?.finish),
      },
    },
  });

  async function onSubmit(values: ProductPayload) {
    if (pending) return;
    setPending(true);
    setFormError(null);
    setSaved(false);
    // Blank spec inputs mean "no value" — they must not be stored as empty
    // strings, and unowned record keys survive a save (Phase 13p).
    const payload: ProductPayload = {
      ...values,
      specification: buildSpecification(
        mode === "edit" ? product.specification : null,
        values.specification,
      ),
    };
    try {
      const result =
        mode === "edit"
          ? await updateProduct({ productId: product.id, ...payload })
          : await createProduct(payload);
      if (!result.ok) {
        setFormError(result.error.message);
        return;
      }
      if (mode === "create") setCreatedId(result.data.productId);
      setSaved(true);
    } catch {
      // A server action promise rejects on transport failure; the message
      // stays generic (AGENTS.md §7 — never leak internals).
      setFormError("The product could not be saved. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 md:space-y-10">
      <div className="space-y-4 border-b border-hairline pb-6">
        {/* /admin/products exists since Phase 3.8 — the back control is a
            real link again (it was inert while the list had no route). */}
        <Link
          href="/admin/products"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-taupe transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden="true" />
          Back to Products
        </Link>
        <h1 className="font-heading text-3xl tracking-tight text-charcoal">
          Add / Edit product
        </h1>
      </div>

      {formError ? <Banner tone="error">{formError}</Banner> : null}
      {saved ? <Banner tone="success">Product saved.</Banner> : null}

      <AdminCard className="p-6 md:p-8">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Basic details
        </h2>
        <div className="mt-6 space-y-6">
          <div>
            <label htmlFor="name" className={LABEL_CLASSES}>
              Product name
            </label>
            <Input
              id="name"
              required
              maxLength={200}
              placeholder="e.g. Modern Dining Table"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "name-error" : undefined}
              className={INPUT_CLASSES}
              {...register("name")}
            />
            <FieldError id="name-error" message={errors.name?.message} />
          </div>
          <div>
            <label htmlFor="slug" className={LABEL_CLASSES}>
              Slug
            </label>
            <Input
              id="slug"
              required
              maxLength={180}
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={
                errors.slug ? "slug-hint slug-error" : "slug-hint"
              }
              className={INPUT_CLASSES}
              {...register("slug")}
            />
            <p id="slug-hint" className="mt-2 text-sm text-taupe">
              Lowercase letters, numbers and hyphens only.
            </p>
            <FieldError id="slug-error" message={errors.slug?.message} />
          </div>
          <div>
            <label htmlFor="description" className={LABEL_CLASSES}>
              Description
            </label>
            <Textarea
              id="description"
              maxLength={10000}
              placeholder="Describe the product materials and dimensions..."
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={
                errors.description ? "description-error" : undefined
              }
              className="min-h-28 bg-ivory px-3.5 py-2.5 placeholder:text-taupe"
              {...register("description")}
            />
            <FieldError
              id="description-error"
              message={errors.description?.message}
            />
          </div>
        </div>
      </AdminCard>

      <AdminCard className="p-6 md:p-8">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Pricing
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="price" className={LABEL_CLASSES}>
              Price
            </label>
            <Input
              id="price"
              inputMode="decimal"
              placeholder="e.g. 45000"
              aria-invalid={errors.price ? true : undefined}
              aria-describedby={errors.price ? "price-error" : undefined}
              className={INPUT_CLASSES}
              {...register("price")}
            />
            <FieldError id="price-error" message={errors.price?.message} />
          </div>
          <div>
            <label htmlFor="oldPrice" className={LABEL_CLASSES}>
              Old price
            </label>
            <Input
              id="oldPrice"
              inputMode="decimal"
              placeholder="e.g. 45000"
              aria-invalid={errors.oldPrice ? true : undefined}
              aria-describedby={errors.oldPrice ? "oldPrice-error" : undefined}
              className={INPUT_CLASSES}
              {...register("oldPrice")}
            />
            <FieldError
              id="oldPrice-error"
              message={errors.oldPrice?.message}
            />
          </div>
        </div>
      </AdminCard>

      <AdminCard className="p-6 md:p-8">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Status & Visibility
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="status" className={LABEL_CLASSES}>
              Status
            </label>
            <select
              id="status"
              className={SELECT_CLASSES}
              {...register("status")}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="availability" className={LABEL_CLASSES}>
              Availability
            </label>
            <select
              id="availability"
              aria-invalid={errors.availability ? true : undefined}
              aria-describedby={
                errors.availability ? "availability-error" : undefined
              }
              className={SELECT_CLASSES}
              {...register("availability", {
                // The empty option means "no availability": map it to null so
                // the contract's nullable enum is what the server sees (and
                // an edit can clear a previously set value).
                setValueAs: (value: string) => (value === "" ? null : value),
              })}
            >
              <option value="">e.g. In Stock</option>
              {AVAILABILITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError
              id="availability-error"
              message={errors.availability?.message}
            />
          </div>
        </div>
      </AdminCard>

      <AdminCard className="p-6 md:p-8">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Category
        </h2>
        <div className="mt-6">
          <label htmlFor="categoryId" className={LABEL_CLASSES}>
            Category
          </label>
          <select
            id="categoryId"
            required
            aria-invalid={errors.categoryId ? true : undefined}
            aria-describedby={errors.categoryId ? "categoryId-error" : undefined}
            className={SELECT_CLASSES}
            {...register("categoryId")}
          >
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {categories.length === 0 ? (
            <p className="mt-2 text-sm text-taupe">
              No categories are available yet.
            </p>
          ) : null}
          <FieldError
            id="categoryId-error"
            message={errors.categoryId?.message}
          />
        </div>
      </AdminCard>

      <AdminCard className="p-6 md:p-8">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Specifications
        </h2>
        <p className="mt-2 text-sm text-taupe">
          Optional. A blank field is left off the product page.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {SPEC_FIELDS.map((field) => (
            <div key={field.key}>
              <label htmlFor={`spec-${field.key}`} className={LABEL_CLASSES}>
                {field.label}
              </label>
              <Input
                id={`spec-${field.key}`}
                type="text"
                placeholder={field.placeholder}
                maxLength={200}
                className={INPUT_CLASSES}
                {...register(`specification.${field.key}`)}
              />
            </div>
          ))}
        </div>
      </AdminCard>

      <ProductImagesSection
        productId={mode === "edit" ? product.id : createdId}
        initialImages={mode === "edit" ? product.images : []}
      />

      <AdminCard className="p-6 md:p-8">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Actions
        </h2>
        <div className="mt-6">
          <Button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="h-11 px-6 tracking-label"
          >
            {pending ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Saving…
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </div>
      </AdminCard>
    </form>
  );
}
