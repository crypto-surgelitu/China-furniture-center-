"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Shared public header — DESIGN.md §5 and §5a, structure, link placement and
 * hover states matched to the approved Stitch Home export (screen
 * 0ee4ba0ff813468aa291b1e3d02ebdaa). label-md typography = Inter 12px/16px,
 * 0.12em tracking, weight 500 (DESIGN.md §4 → text-xs + tracking-label).
 * Bar is 64px mobile / 80px desktop, shrinking to 72px on scroll (both keep
 * at least a quarter of the logo diameter clear, DESIGN.md §2).
 */

// site.ts lists Home first, then the three category links, then About and Contact.
const companyLinks = siteConfig.navLinks.filter(
  (link) => !link.href.startsWith("/collections"),
);
const categoryLinks = siteConfig.navLinks.filter((link) =>
  link.href.startsWith("/collections"),
);

// "All Furniture" (the unfiltered catalogue) comes from the Stitch export;
// its route is screen 2 in docs/TASKS.md §2.
const furnitureLinks = [
  { label: "All Furniture", href: "/collections" },
  ...categoryLinks,
];

// Derived by href rather than array position so a navLinks reorder cannot
// silently mislabel the header (frontend-auditor round 2, L2).
const homeLink = companyLinks.find((link) => link.href === "/");
const trailingCompanyLinks = companyLinks.filter((link) => link.href !== "/");
const drawerLinks = [
  ...(homeLink ? [homeLink] : []),
  { label: "Furniture", href: "/collections" },
  ...trailingCompanyLinks,
];

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [furnitureOpen, setFurnitureOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const furnitureRef = useRef<HTMLDivElement>(null);

  // Framer Motion owns the scroll position (Phase 5.1): one shared motion
  // value drives the bar's slight shrink and its grounding shadow
  // (DESIGN.md §5 "shrinks slightly on scroll"). useScroll measures the
  // current offset when it starts, so a mid-page reload is covered by the
  // same "change" subscription — no extra effect needed.
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (latest) => setScrolled(latest > 8));

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        // Restore focus to the toggle so keyboard users do not land on <body>.
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  const navLinkClasses = (active: boolean) =>
    cn(
      // Phase 5.1 hover: subtle opacity shift + a hairline underline that draws
      // in (DESIGN.md §6 motion budget; brand red stays a sparse accent).
      "group relative py-2 text-xs font-medium leading-4 tracking-label transition-colors duration-300 hover:text-brand-red",
      active ? "text-brand-red" : "text-foreground opacity-80 hover:opacity-100",
    );

  // Shared underline snippet (not a component): one shape for active + hover.
  const renderNavUnderline = (active: boolean) => (
    <span
      aria-hidden="true"
      className={cn(
        "absolute inset-x-0 bottom-1 h-0.5 origin-left bg-brand-red transition-transform duration-300 ease-out motion-reduce:transition-none",
        active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
      )}
    />
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background">
      <div
        className={cn(
          // Phase 5.1: the slight scroll-shrink (DESIGN.md §5) plus a grounding
          // hairline shadow. Heights stay 64px mobile / 80px desktop at rest
          // and 72px scrolled (clear space ≥ ¼ logo diameter, DESIGN.md §2).
          "flex h-16 items-center justify-between px-6 transition-all duration-300 ease-in-out motion-reduce:transition-none md:h-20",
          scrolled ? "shadow-sm md:h-18" : "shadow-none",
        )}
      >
        <Link href="/" onClick={() => setMenuOpen(false)} className="flex-none p-1">
          <Image
            src="/brand/foshan_logo_mark_transparent.png"
            alt="Foshan Furniture Industry Limited"
            width={492}
            height={491}
            priority
            className="h-10 w-auto object-contain lg:h-12"
          />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {homeLink ? (
            <Link
              href={homeLink.href}
              aria-current={isActive(homeLink.href) ? "page" : undefined}
              className={navLinkClasses(isActive(homeLink.href))}
            >
              {homeLink.label}
              {renderNavUnderline(isActive(homeLink.href))}
            </Link>
          ) : null}

          <div
            ref={furnitureRef}
            className="group relative"
            onMouseEnter={() => setFurnitureOpen(true)}
            onMouseLeave={() => {
              // Keep the panel open while keyboard focus is still inside it.
              if (!furnitureRef.current?.contains(document.activeElement)) {
                setFurnitureOpen(false);
              }
            }}
            onFocus={() => setFurnitureOpen(true)}
            onBlur={(event) => {
              const next = event.relatedTarget;
              if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
                setFurnitureOpen(false);
              }
            }}
          >
            <Link
              href="/collections"
              aria-expanded={furnitureOpen}
              aria-controls="furniture-menu"
              aria-current={pathname === "/collections" ? "page" : undefined}
              className={cn(
                navLinkClasses(isActive("/collections")),
                "inline-flex items-center gap-1",
              )}
            >
              Furniture
              <ChevronDown aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {renderNavUnderline(isActive("/collections"))}
            </Link>
            <div
              id="furniture-menu"
              className="absolute top-full left-0 z-50 hidden w-48 border border-border bg-background py-2 group-focus-within:block group-hover:block"
            >
              <ul>
                {furnitureLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={isActive(link.href) ? "page" : undefined}
                      className={cn(
                        "block px-4 py-2 text-sm leading-5 transition-colors duration-200 hover:text-brand-red",
                        isActive(link.href) ? "text-brand-red" : "text-foreground",
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {trailingCompanyLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={navLinkClasses(isActive(link.href))}
            >
              {link.label}
              {renderNavUnderline(isActive(link.href))}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-5">
          {/* Phase 5.3a: the Stitch export's header keeps a search icon
              (DESIGN.md §5) but no search feature exists yet — a visually
              clean, explicitly non-functional control (aria-disabled) instead
              of a misleading dead link. 44px target, centred with the nav
              items, subtle brand-red hover. */}
          <button
            type="button"
            aria-disabled="true"
            aria-label="Search"
            className="flex min-h-11 min-w-11 items-center justify-center text-foreground transition-colors duration-300 hover:text-brand-red"
          >
            <Search aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </button>
          <Link
            href="/contact"
            className="hidden min-h-11 items-center text-xs font-medium leading-4 tracking-label text-foreground transition-colors duration-200 hover:text-brand-red sm:inline-flex"
          >
            Enquire
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex size-11 items-center justify-center text-foreground transition-colors duration-200 hover:text-brand-red md:hidden"
          >
            {menuOpen ? (
              <X aria-hidden="true" className="size-6" strokeWidth={1.5} />
            ) : (
              <Menu aria-hidden="true" className="size-6" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      <nav
        id="mobile-menu"
        aria-label="Mobile navigation"
        className={cn(
          // Phase 5.1: generous drawer rhythm (py-8, one 44px row per link).
          "border-t border-border bg-background px-6 py-8 md:hidden",
          menuOpen ? "block" : "hidden",
        )}
      >
        <ul className="space-y-1">
          {drawerLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex min-h-11 w-full items-center text-xs font-medium leading-4 tracking-label transition-colors duration-300 hover:text-brand-red",
                    active
                      ? "text-brand-red"
                      : "text-foreground opacity-80 hover:opacity-100",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
