"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  LayoutDashboard,
  Mail,
  Package,
  Settings,
  Tags,
} from "lucide-react";

/**
 * The ONE admin nav (owner directive — write once, every admin screen
 * reuses it): a fixed 240px warm-stone sidebar at lg+ (Stitch export) and
 * the SAME items as a horizontal snap-scroll strip under the top header
 * below lg. No drawer, no overlay, no open/close state — the responsive
 * rule lives in docs/DESIGN.md §10 "Admin panel responsive" and must not be
 * re-decided per screen. Current-route indicator is preserved in both
 * variants (left rule in the sidebar, bottom rule in the strip); every item
 * is ≥44px with a visible focus ring. Destinations that have no route yet
 * render as inert spans — repo precedent: never link a route that would
 * notFound() (docs/TASKS.md §7); flip `built` to true as each screen lands.
 */

type NavItem = {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  built: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, built: true },
  { label: "Products", href: "/admin/products", icon: Package, built: false },
  { label: "Categories", href: "/admin/categories", icon: Tags, built: false },
  { label: "Enquiries", href: "/admin/enquiries", icon: Mail, built: false },
  { label: "Settings", href: "/admin/settings", icon: Settings, built: false },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav() {
  const pathname = usePathname();

  return (
    <>
      {/* lg+: fixed 240px sidebar (export-exact) */}
      <aside className="fixed top-16 bottom-0 left-0 z-30 hidden w-60 flex-col justify-between border-r border-hairline bg-stone p-6 lg:flex">
        <nav aria-label="Admin sections" className="space-y-1.5">
          {NAV_ITEMS.map(({ label, href, icon: Icon, built }) => {
            const active = built && isActive(pathname, href);
            const classes = `flex min-h-11 items-center gap-3 border-l-2 px-3 py-2.5 text-xs font-medium tracking-label transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none ${
              active
                ? "border-brand-red text-brand-red"
                : "border-transparent text-charcoal hover:text-brand-red"
            }`;
            return built ? (
              <Link key={href} href={href} aria-current={active ? "page" : undefined} className={classes}>
                <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
                {label}
              </Link>
            ) : (
              <span key={href} className={classes}>
                <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
                {label}
              </span>
            );
          })}
        </nav>
        <div className="border-t border-hairline pt-4">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center gap-3 px-3 py-2.5 text-xs font-medium tracking-label text-charcoal transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ExternalLink className="size-5" strokeWidth={1.5} aria-hidden="true" />
            View website
          </Link>
        </div>
      </aside>

      {/* below lg: the same items as a horizontal snap-scroll strip */}
      <nav
        aria-label="Admin sections"
        className="flex snap-x gap-1 overflow-x-auto border-b border-hairline bg-stone px-4 py-2 lg:hidden"
      >
        {NAV_ITEMS.map(({ label, href, icon: Icon, built }) => {
          const active = built && isActive(pathname, href);
          const classes = `flex min-h-11 shrink-0 snap-start items-center gap-2 border-b-2 px-3 text-xs font-medium whitespace-nowrap tracking-label transition-colors duration-200 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none ${
            active
              ? "border-brand-red text-brand-red"
              : "border-transparent text-charcoal hover:text-brand-red"
          }`;
          return built ? (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={classes}>
              <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
              {label}
            </Link>
          ) : (
            <span key={href} className={classes}>
              <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
              {label}
            </span>
          );
        })}
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 shrink-0 snap-start items-center gap-2 border-b-2 border-transparent px-3 text-xs font-medium whitespace-nowrap tracking-label text-charcoal transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ExternalLink className="size-5" strokeWidth={1.5} aria-hidden="true" />
          View website
        </Link>
        {/* End-padding spacer so the last item is never clipped */}
        <div aria-hidden="true" className="w-4 shrink-0" />
      </nav>
    </>
  );
}
