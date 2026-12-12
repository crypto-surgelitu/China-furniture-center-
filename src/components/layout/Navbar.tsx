"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "cn";

import { siteConfig } from "@/config/site";

/**
 * Shared public header — DESIGN.md §5 and §5a.
 * Desktop: 80px, shrinking to 72px on scroll (both leave ≥¼ logo diameter clear).
 * Mobile (below lg): 64px, logo left and menu icon right per DESIGN.md §10.
 */
export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b border-border bg-background transition-all duration-300 motion-reduce:transition-none",
        scrolled ? "h-16 lg:h-18" : "h-16 lg:h-20",
      )}
    >
      <div className="mx-auto flex h-full max-w-content items-center gap-4 px-4 md:px-6">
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

        <nav aria-label="Primary navigation" className="hidden lg:flex lg:items-center lg:gap-6">
          {siteConfig.navLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative px-1 py-3 text-sm font-medium transition-colors hover:text-brand-red",
                  active ? "text-brand-red" : "text-foreground",
                )}
              >
                {link.label}
                {active ? (
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-1 h-px bg-brand-red" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Link
            href="/collections"
            aria-label="Browse the collection"
            className="flex size-11 items-center justify-center text-foreground transition-colors hover:text-brand-red"
          >
            <Search aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </Link>
          <Link
            href="/contact"
            className="flex min-h-11 items-center rounded border border-border px-4 text-sm font-medium text-foreground transition-colors hover:border-brand-red hover:text-brand-red"
          >
            Enquire
          </Link>
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
          className="ml-auto flex size-11 items-center justify-center text-foreground transition-colors hover:text-brand-red lg:hidden"
        >
          {menuOpen ? (
            <X aria-hidden="true" className="size-6" strokeWidth={1.5} />
          ) : (
            <Menu aria-hidden="true" className="size-6" strokeWidth={1.5} />
          )}
        </button>
      </div>

      <div
        id="mobile-menu"
        className={cn(
          "absolute inset-x-0 top-full border-b border-border bg-background lg:hidden",
          menuOpen ? "block" : "hidden",
        )}
      >
        <nav aria-label="Mobile navigation" className="mx-auto max-w-content px-4 py-2 md:px-6">
          <ul className="flex flex-col">
            {siteConfig.navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center border-b border-border text-base font-medium transition-colors hover:text-brand-red",
                      active ? "text-brand-red" : "text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center gap-3 py-4">
            <Link
              href="/collections"
              aria-label="Browse the collection"
              onClick={() => setMenuOpen(false)}
              className="flex size-11 items-center justify-center text-foreground transition-colors hover:text-brand-red"
            >
              <Search aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </Link>
            <Link
              href="/contact"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-11 flex-1 items-center justify-center rounded border border-border px-4 text-sm font-medium text-foreground transition-colors hover:border-brand-red hover:text-brand-red"
            >
              Enquire
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
