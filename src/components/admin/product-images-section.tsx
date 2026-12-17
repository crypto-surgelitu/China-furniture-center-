"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import { CircleAlert, LoaderCircle, Plus, Star, Trash2 } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { buttonVariants } from "@/components/ui/button";
import {
  deleteProductImages,
  reorderProductImages,
  uploadProductImage,
} from "@/features/products/actions";
import { normalizePublicImagePath } from "@/lib/utils";

/**
 * Product "Images" section (Phase 9.2) — manages `product_images` rows
 * directly through the delivered staff actions `uploadProductImage(productId,
 * file)` and `deleteProductImages([url])` (src/features/products/actions.ts,
 * backend-owned). The product field submission stays untouched.
 *
 * New products have no id yet: files stage client-side (blob previews) and
 * flush the moment `productId` arrives from `createProduct`'s result
 * (the parent form owns that id). Existing products upload per file
 * immediately. Client-side pre-checks mirror the backend's rules (JPEG / PNG
 * / WebP / GIF, ≤ 5 MB) so bad picks fail fast with the same messages;
 * every server failure renders the action's error verbatim in one
 * role="alert" banner. Per-file busy spinners cover both upload and delete.
 *
 * Phase 9.3: uploaded cards are native-HTML5 draggable and reorder through
 * `reorderProductImages(productId, urls)` (sort_order = index — the first
 * image is the public gallery's cover); "Set as cover" moves a card to the
 * front. Reorders are optimistic and roll back on failure. Staged (not yet
 * uploaded) files have no rows to reorder and stay put until they flush.
 */

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_BYTES = 5 * 1024 * 1024;

const LABEL_CLASSES = "mb-2 block text-xs font-medium tracking-label text-charcoal";

type StagedFile = { file: File; previewUrl: string; key: string };

function errorFor(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return "Unsupported image type. Please use JPEG, PNG, WebP or GIF.";
  }
  if (file.size > MAX_BYTES) {
    return "The image is too large. Maximum size is 5 MB.";
  }
  return null;
}

export function ProductImagesSection({
  productId,
  initialImages,
}: {
  productId: string | null;
  initialImages: string[];
}) {
  const [images, setImages] = useState<string[]>(initialImages);
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [busyKeys, setBusyKeys] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Phase 9.3: index of the card being dragged (native HTML5 drag-and-drop).
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  function markBusy(key: string, busy: boolean) {
    setBusyKeys((prev) =>
      busy ? [...prev, key] : prev.filter((item) => item !== key),
    );
  }

  // Optimistic reorder: the row order persists through reorderProductImages
  // (sort_order = index); a failure restores the previous order and explains.
  async function persistOrder(next: string[], previous: string[]) {
    if (!productId) return;
    const result = await reorderProductImages(productId, next);
    if (!result.success) {
      setImages(previous);
      setErrorMessage(result.error);
    }
  }

  function handleDrop(targetIndex: number) {
    setDragIndex(null);
    const from = dragIndex;
    if (from === null || from === targetIndex) return;
    const previous = images;
    const next = [...images];
    const [moved] = next.splice(from, 1);
    next.splice(targetIndex, 0, moved);
    setImages(next);
    void persistOrder(next, previous);
  }

  function handleSetAsCover(url: string) {
    if (images[0] === url) return;
    const previous = images;
    const next = [url, ...images.filter((item) => item !== url)];
    setImages(next);
    void persistOrder(next, previous);
  }

  async function upload(file: File, key: string) {
    if (!productId) return;
    markBusy(key, true);
    setErrorMessage(null);
    const result = await uploadProductImage(productId, file);
    markBusy(key, false);
    if (!result.success) {
      setErrorMessage(result.error);
      return;
    }
    setImages((prev) => [...prev, result.publicUrl]);
  }

  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    for (const file of Array.from(fileList)) {
      const problem = errorFor(file);
      if (problem) {
        setErrorMessage(problem);
        continue;
      }
      if (productId) {
        void upload(file, `upload-${file.name}-${Date.now()}`);
      } else {
        // No product row yet: stage client-side, upload after createProduct.
        const key = `staged-${file.name}-${Date.now()}`;
        setStaged((prev) => [
          ...prev,
          { file, previewUrl: URL.createObjectURL(file), key },
        ]);
      }
    }
  }

  // createProduct returned its id: flush the staged files now. The clear +
  // uploads run in a microtask continuation (not synchronously in the effect
  // body) with a cancel guard so StrictMode's double-invoke never duplicates
  // an upload.
  useEffect(() => {
    if (!productId || staged.length === 0) return;
    let cancelled = false;

    async function flush(items: StagedFile[]) {
      await Promise.resolve();
      if (cancelled) return;
      setStaged((prev) =>
        prev.filter((item) => !items.some((pending) => pending.key === item.key)),
      );
      for (const item of items) {
        URL.revokeObjectURL(item.previewUrl);
        await upload(item.file, item.key);
      }
    }

    void flush(staged);
    return () => {
      cancelled = true;
    };
    // Only the id's arrival triggers the flush, not every staging change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  async function handleDelete(url: string) {
    markBusy(url, true);
    setErrorMessage(null);
    const result = await deleteProductImages([url]);
    markBusy(url, false);
    if (!result.success) {
      setErrorMessage(result.error);
      return;
    }
    setImages((prev) => prev.filter((item) => item !== url));
  }

  function handleRemoveStaged(key: string) {
    setStaged((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.key !== key);
    });
  }

  return (
    <AdminCard className="p-6 md:p-8">
      <h2 className="font-heading text-2xl tracking-tight text-charcoal">
        Images
      </h2>
      <p className="mt-1 text-sm text-taupe">
        JPEG, PNG, WebP or GIF, up to 5 MB each.
      </p>

      {errorMessage ? (
        <div
          id="images-error"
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

      <div className="mt-6">
        <span className={LABEL_CLASSES}>Add images</span>
        <label
          className={`${buttonVariants({ variant: "outline", className: "min-h-11 cursor-pointer px-5" })} inline-flex`}
        >
          <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" />
          Choose files
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
            multiple
            className="sr-only"
            onChange={(event) => {
              handleFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
      </div>

      {staged.length > 0 || images.length > 0 ? (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {staged.map((item) => (
            <li
              key={item.key}
              className="relative aspect-square overflow-hidden rounded-lg border border-hairline bg-ivory"
            >
              <Image
                src={item.previewUrl}
                alt={item.file.name}
                fill
                unoptimized
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
              {busyKeys.includes(item.key) ? (
                <span className="absolute inset-0 flex items-center justify-center bg-ivory/80">
                  <LoaderCircle
                    className="size-5 animate-spin motion-reduce:animate-none"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleRemoveStaged(item.key)}
                  aria-label={`Remove ${item.file.name} before upload`}
                  className="absolute top-2 right-2 flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-hairline bg-ivory text-charcoal transition-colors duration-200 hover:border-brand-red hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
          {images.map((url, index) => (
            <li
              key={url}
              draggable
              onDragStart={(event) => {
                setDragIndex(index);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", String(index));
              }}
              onDragEnd={() => setDragIndex(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                handleDrop(index);
              }}
              className={`relative aspect-square cursor-grab overflow-hidden rounded-lg border bg-ivory active:cursor-grabbing ${
                dragIndex === index
                  ? "border-brand-red opacity-80 shadow-sm"
                  : "border-hairline"
              }`}
            >
              <Image
                src={normalizePublicImagePath(url)}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover"
              />
              {index === 0 ? (
                <span className="absolute top-2 left-2 rounded-lg border border-hairline bg-ivory px-2 py-1 text-xs font-medium tracking-label text-charcoal">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetAsCover(url)}
                  aria-label="Set as cover"
                  className="absolute top-2 left-2 flex min-h-11 items-center gap-1.5 rounded-lg border border-hairline bg-ivory px-2.5 text-xs font-medium tracking-label text-charcoal transition-colors duration-200 hover:border-brand-red hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Star className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  Cover
                </button>
              )}
              {busyKeys.includes(url) ? (
                <span className="absolute inset-0 flex items-center justify-center bg-ivory/80">
                  <LoaderCircle
                    className="size-5 animate-spin motion-reduce:animate-none"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDelete(url)}
                  aria-label="Delete image"
                  className="absolute top-2 right-2 flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-hairline bg-ivory text-charcoal transition-colors duration-200 hover:border-brand-red hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </AdminCard>
  );
}
