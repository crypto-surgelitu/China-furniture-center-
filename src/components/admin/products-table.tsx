"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { deleteProduct } from "@/features/products/actions";
import type { Availability, Product } from "@/features/products/types";
import { formatKsh } from "@/lib/format";
import { normalizePublicImagePath } from "@/lib/utils";

/**
 * Admin products table + delete flow (DESIGN.md §9 screen 9, Stitch export
 * "Admin Products" incl. its remove-confirmation modal). Client because the
 * delete confirmation calls the `deleteProduct(productId)` server action
 * (soft delete) and reports success/error; all rows arrive as props from the
 * server page (AGENTS.md §4 — components never call Supabase). The dialog
 * lives above the rows so it survives the row's removal on `router.refresh()`.
 * Table scrolls inside its own container below lg (docs/DESIGN.md §10);
 * the export's filters, bulk actions and pagination wait on backend
 * contracts (docs/API.md §14).
 */

const AVAILABILITY_LABELS: Record<Availability, string> = {
  in_stock: "In stock",
  made_to_order: "Made to order",
  out_of_stock: "Out of stock",
};

const THUMB = 56;

export function ProductsTable({ products }: { products: Product[] }) {
  const router = useRouter();
  const [dialogProduct, setDialogProduct] = useState<Product | null>(null);
  const [dialogKey, setDialogKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const closeDialog = useCallback(() => {
    setDialogProduct(null);
    triggerRef.current?.focus();
  }, []);

  const handleDeleted = useCallback(() => {
    setDialogProduct(null);
    setNotice("Product deleted.");
    router.refresh();
  }, [router]);

  return (
    <div className="space-y-6">
      {notice ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-stone px-4 py-3"
        >
          <CircleCheck
            className="mt-0.5 size-4 shrink-0 text-charcoal"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-charcoal">{notice}</p>
        </div>
      ) : null}

      <AdminCard>
        {products.length === 0 ? (
          <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
            <Package
              className="size-8 text-taupe"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p className="text-sm text-taupe">No products found</p>
            <Link
              href="/admin/products/new"
              className={buttonVariants({
                className: "min-h-11 px-5 tracking-label",
              })}
            >
              <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
              + Add product
            </Link>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-96 border-collapse text-left">
                <caption className="sr-only">Catalogue products</caption>
                <thead>
                  <tr className="border-b border-hairline bg-stone/50">
                    {["Image", "Product", "Price", "Status", "Availability"].map(
                      (heading) => (
                        <th
                          key={heading}
                          scope="col"
                          className="px-6 py-3.5 text-xs font-medium tracking-label text-taupe"
                        >
                          {heading}
                        </th>
                      ),
                    )}
                    <th
                      scope="col"
                      className="px-6 py-3.5 text-right text-xs font-medium tracking-label text-taupe"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {products.map((product) => {
                    const imageUrl = normalizePublicImagePath(
                      product.images[0] ?? product.imageUrl ?? "",
                    );
                    return (
                      <tr
                        key={product.id}
                        className="transition-colors duration-200 hover:bg-stone/50"
                      >
                        <td className="px-6 py-4">
                          {imageUrl ? (
                            <Image
                              src={imageUrl}
                              alt=""
                              width={THUMB}
                              height={THUMB}
                              sizes="56px"
                              className="h-14 w-14 shrink-0 rounded border border-hairline object-cover"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="size-14 shrink-0 rounded border border-hairline bg-secondary"
                            />
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-charcoal">
                            {product.name}
                          </p>
                          <p className="text-sm text-taupe">
                            {product.categoryName ?? "—"}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          {product.price === null ? (
                            <span className="text-sm text-taupe">
                              Price on request
                            </span>
                          ) : (
                            <p className="flex items-baseline gap-2">
                              <span className="text-sm font-medium text-charcoal">
                                {formatKsh(product.price)}
                              </span>
                              {product.oldPrice !== null ? (
                                <span className="text-sm text-taupe line-through">
                                  {formatKsh(product.oldPrice)}
                                </span>
                              ) : null}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge
                            tone={
                              product.status === "published" ? "strong" : "muted"
                            }
                          >
                            {product.status === "published"
                              ? "Published"
                              : "Draft"}
                          </StatusBadge>
                        </td>
                        <td className="px-6 py-4 text-sm text-taupe">
                          {product.availability
                            ? AVAILABILITY_LABELS[product.availability]
                            : "—"}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-3">
                            <Link
                              href={`/admin/products/edit/${product.id}`}
                              className={buttonVariants({
                                variant: "outline",
                                className: "min-h-11 px-4",
                              })}
                            >
                              <Pencil
                                className="size-4"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              Edit
                            </Link>
                            <Button
                              type="button"
                              variant="outline"
                              className="min-h-11 border-brand-red px-4 text-brand-red hover:bg-brand-red hover:text-primary-foreground"
                              onClick={(event) => {
                                triggerRef.current = event.currentTarget;
                                setNotice(null);
                                // A fresh instance per open gives the dialog
                                // clean pending/error state (no effect resets).
                                setDialogKey((key) => key + 1);
                                setDialogProduct(product);
                              }}
                            >
                              <Trash2
                                className="size-4"
                                strokeWidth={1.5}
                                aria-hidden="true"
                              />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-hairline px-6 py-4">
              <p className="text-sm text-taupe">
                Showing {products.length}{" "}
                {products.length === 1 ? "product" : "products"}
              </p>
            </div>
          </>
        )}
      </AdminCard>

      <DeleteDialog
        key={dialogKey}
        product={dialogProduct}
        onClose={closeDialog}
        onDeleted={handleDeleted}
      />
    </div>
  );
}

/** The export's remove-confirmation modal ("Admin Products" screen). */
function DeleteDialog({
  product,
  onClose,
  onDeleted,
}: {
  product: Product | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const open = product !== null;
  // Capture past the null guard: parameter narrowing does not survive the
  // async closure below (TS18047).
  const item = product;

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!item) return null;

  async function handleDelete() {
    if (!item || pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await deleteProduct(item.id);
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      onDeleted();
    } catch {
      // Transport failure only — the message stays generic (AGENTS.md §7).
      setError("The product could not be deleted. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-body"
      >
        <AdminCard className="w-full max-w-md p-6 md:p-8">
          <h2
            id="delete-dialog-title"
            className="font-heading text-2xl tracking-tight text-charcoal"
          >
            Remove this product from the website?
          </h2>
          <div id="delete-dialog-body" className="mt-3 space-y-1">
            <p className="text-sm font-medium text-charcoal">{item.name}</p>
            <p className="text-sm text-taupe">This cannot be undone.</p>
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
                "Delete"
              )}
            </Button>
          </div>
        </AdminCard>
      </div>
    </div>
  );
}
