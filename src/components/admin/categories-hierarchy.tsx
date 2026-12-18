"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, GripVertical, Tags } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import {
  CategoryDeleteDialog,
  type CategoryDeleteTarget,
} from "@/components/admin/category-delete-dialog";
import { CategoryRenameForm } from "@/components/admin/category-rename-form";
import type {
  Category,
  CategoryTree,
  CategoryUsage,
} from "@/features/categories/types";

/**
 * Admin Categories hierarchy card (DESIGN.md §9 screen 11, Stitch export
 * "Admin Categories"): top-level categories with their two-level children and
 * a per-group expand/collapse toggle. Rename is wired to
 * `updateCategory(id, { name })` via CategoryRenameForm; Phase 9.6a wires
 * Delete to `deleteCategory(id, moveToCategoryId?)` through
 * CategoryDeleteDialog, which offers a move target when the category still
 * holds products and explains the child-sub-category guard. Drag to reorder
 * and the per-group "+ Add sub-category" shortcut remain DISABLED — no
 * reorder contract exists; the add panel above already supports choosing a
 * parent. Product counts come from the staff-only `getCategoryUsage()` read
 * (no invented numbers, AGENTS.md §2.4). The list scrolls inside its own
 * container below lg (docs/DESIGN.md §10).
 */

const GRIP_CLASSES = "shrink-0 text-taupe opacity-60";

function DisabledAction({
  label,
  tone = "charcoal",
}: {
  label: string;
  tone?: "charcoal" | "taupe" | "red";
}) {
  const toneClasses =
    tone === "red"
      ? "text-brand-red"
      : tone === "taupe"
        ? "text-taupe"
        : "text-charcoal";
  return (
    <button
      type="button"
      disabled
      className={`inline-flex min-h-11 items-center px-2 text-sm whitespace-nowrap transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${toneClasses}`}
    >
      {label}
    </button>
  );
}

function DeleteAction({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center px-2 text-sm whitespace-nowrap text-taupe transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
    >
      Delete
    </button>
  );
}

function RowMeta({ parts }: { parts: string[] }) {
  return (
    <p className="truncate text-sm text-taupe">{parts.join(" · ")}</p>
  );
}

export function CategoriesHierarchy({
  groups,
  usage,
}: {
  groups: CategoryTree[];
  usage: Record<string, CategoryUsage>;
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] =
    useState<CategoryDeleteTarget | null>(null);
  const [dialogKey, setDialogKey] = useState(0);

  function openDelete(category: Category, parentId: string | null) {
    const counts = usage[category.id] ?? { productCount: 0, childCount: 0 };
    setDialogKey((key) => key + 1);
    setDeleteTarget({
      id: category.id,
      name: category.name,
      parentId,
      ...counts,
    });
  }

  function handleDeleted() {
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <>
      <AdminCard>
        <div className="flex items-center justify-between border-b border-hairline bg-stone/50 px-6 py-4">
          <h2 className="text-xs font-medium tracking-label text-taupe uppercase">
            Category Hierarchy
          </h2>
          <span className="text-sm text-taupe">Drag to reorder</span>
        </div>

        {groups.length === 0 ? (
          <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
            <Tags
              className="size-8 text-taupe"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <p className="text-sm text-taupe">No categories found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-96 divide-y divide-hairline">
              {groups.map((group) => {
                const isCollapsed = collapsed[group.id] ?? false;
                return (
                  <div key={group.id}>
                    <div className="flex items-start justify-between gap-4 px-6 py-4 transition-colors duration-200 hover:bg-stone/30">
                      <div className="flex min-w-0 items-start gap-2">
                        <span aria-hidden="true" className={`mt-2 ${GRIP_CLASSES}`}>
                          <GripVertical className="size-5" strokeWidth={1.5} />
                        </span>
                        <button
                          type="button"
                          aria-expanded={!isCollapsed}
                          aria-label={`${isCollapsed ? "Expand" : "Collapse"} ${group.name}`}
                          className="flex min-h-11 min-w-11 shrink-0 items-center justify-center text-charcoal transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                          onClick={() =>
                            setCollapsed((prev) => ({
                              ...prev,
                              [group.id]: !isCollapsed,
                            }))
                          }
                        >
                          <ChevronDown
                            className={`size-5 transition-transform duration-200 ${isCollapsed ? "-rotate-90" : ""}`}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                        </button>
                        <div className="min-w-0 pt-2">
                          <p className="truncate font-heading text-lg text-charcoal">
                            {group.name}
                          </p>
                          <RowMeta
                            parts={[
                              `Slug: ${group.slug}`,
                              `Sort order: ${group.sortOrder}`,
                            ]}
                          />
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {isCollapsed ? (
                          <DisabledAction label="+ Add sub-category" tone="red" />
                        ) : null}
                        <CategoryRenameForm
                          categoryId={group.id}
                          name={group.name}
                        />
                        <DeleteAction onClick={() => openDelete(group, null)} />
                      </div>
                    </div>

                    {isCollapsed ? null : (
                      <div className="divide-y divide-hairline border-t border-hairline bg-stone/50">
                        {group.children.map((child) => (
                          <div
                            key={child.id}
                            className="flex items-start justify-between gap-4 py-3 pr-6 pl-16 transition-colors duration-200 hover:bg-stone/30"
                          >
                            <div className="flex min-w-0 items-start gap-2">
                              <span
                                aria-hidden="true"
                                className={`mt-1.5 ${GRIP_CLASSES}`}
                              >
                                <GripVertical
                                  className="size-4"
                                  strokeWidth={1.5}
                                />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm text-charcoal">
                                  {child.name}
                                </p>
                                <RowMeta
                                  parts={[
                                    `Slug: ${child.slug}`,
                                    `Sort order: ${child.sortOrder}`,
                                    `Parent: ${group.name}`,
                                  ]}
                                />
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <CategoryRenameForm
                                categoryId={child.id}
                                name={child.name}
                              />
                              <DeleteAction
                                onClick={() => openDelete(child, group.id)}
                              />
                            </div>
                          </div>
                        ))}
                        <div className="py-3 pr-6 pl-16">
                          <DisabledAction label="+ Add sub-category" tone="red" />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </AdminCard>
      <CategoryDeleteDialog
        key={dialogKey}
        target={deleteTarget}
        groups={groups}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
      />
    </>
  );
}
