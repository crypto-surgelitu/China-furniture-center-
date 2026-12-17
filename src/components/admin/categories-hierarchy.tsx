"use client";

import { useState } from "react";
import { ChevronDown, GripVertical, Tags } from "lucide-react";

import { AdminCard } from "@/components/admin/admin-card";
import { CategoryRenameForm } from "@/components/admin/category-rename-form";
import type { CategoryTree } from "@/features/categories/types";

/**
 * Admin Categories hierarchy card (DESIGN.md §9 screen 11, Stitch export
 * "Admin Categories"): top-level categories with their two-level children and
 * a per-group expand/collapse toggle. Phase 4.2b: Rename is wired to
 * `updateCategory(id, { name })` via CategoryRenameForm. The export's other
 * mutation affordances (drag to reorder, Delete, + Add sub-category) still
 * render DISABLED — no contracts exist (docs/TASKS.md, Option 3). The
 * export's "[24]" product-count badges are omitted — no product-count
 * contract exists (AGENTS.md §2.4, no invented numbers). Each row shows the
 * fields the admin brief requires: name, slug, sort order, and parent for
 * children. The list scrolls inside its own container below lg
 * (docs/DESIGN.md §10).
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

function RowMeta({ parts }: { parts: string[] }) {
  return (
    <p className="truncate text-sm text-taupe">{parts.join(" · ")}</p>
  );
}

export function CategoriesHierarchy({
  groups,
}: {
  groups: CategoryTree[];
}) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  return (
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
                      <DisabledAction label="Delete" tone="taupe" />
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
                            <DisabledAction label="Delete" tone="taupe" />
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
  );
}
