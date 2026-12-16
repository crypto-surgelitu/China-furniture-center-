import { AdminCard } from "./admin-card";

/**
 * Dashboard metric card (Phase 3.6, Stitch export "Summary Metric Cards").
 * `value` is a live number or the export's [00] design placeholder while the
 * admin counts contract is missing (docs/TASKS.md §7 NEEDS-BACKEND: no query
 * exposes total/draft counts — anonymous RLS hides drafts).
 */
export function StatCard({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <AdminCard className="p-6">
      <p className="text-xs font-medium tracking-label text-taupe">{label}</p>
      <p
        className={`mt-3 font-heading text-4xl tracking-tight ${accent ? "text-brand-red" : "text-charcoal"}`}
      >
        {value}
      </p>
    </AdminCard>
  );
}
