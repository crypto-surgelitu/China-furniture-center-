import { AdminShell } from "@/components/admin/admin-shell";
import { AdminCard } from "@/components/admin/admin-card";

/**
 * Dashboard loading state (owner step 3.4): token-surface skeletons inside
 * the same AdminShell frame while the server queries resolve, so the chrome
 * never flashes away. Reduced motion respected.
 */
export default function AdminDashboardLoading() {
  return (
    <AdminShell>
      <div className="animate-pulse space-y-8 motion-reduce:animate-none md:space-y-10">
        <div className="space-y-3 border-b border-hairline pb-6">
          <div className="h-9 w-56 bg-stone" />
          <div className="h-4 w-28 bg-stone" />
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <AdminCard key={i} className="p-6">
              <div className="h-3 w-24 bg-stone" />
              <div className="mt-3 h-9 w-16 bg-stone" />
            </AdminCard>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <AdminCard className="h-96 lg:col-span-7" />
          <AdminCard className="h-96 lg:col-span-5" />
        </div>
      </div>
    </AdminShell>
  );
}
