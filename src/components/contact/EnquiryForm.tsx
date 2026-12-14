"use client";

import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

/**
 * Contact enquiry form — Stitch export (project 5487036220347946674, screen
 * dd947c6e346f4112b7d618349a8172f2), VISUAL ONLY (owner instruction 2026-12-14):
 * all 7 export controls are standard HTML/shadcn inputs with NO validation logic
 * (no react-hook-form, no zod, no required rules) and NO submission handling —
 * the submit button itself calls preventDefault() and shows a temporary alert
 * ("Enquiry system launching soon."), which Phase 3 replaces with the real
 * submitEnquiry/Brevo wiring. Owner decisions 2026-12-14: "Product of interest"
 * is a dropdown instead of the export's text input; the phone placeholder avoids
 * the export's +86 hint. Copy, labels and placeholders are the export's own.
 */

const INTEREST_OPTIONS = [
  "Home Furniture",
  "Office Furniture",
  "Outdoor Furniture & More",
  "Showroom Appointment",
  "General Enquiry",
] as const;

const NOTICE = "Enquiry system launching soon.";

export function EnquiryForm() {
  const [notice, setNotice] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // The button cancels the form's native submit (Enter acts as a button click);
  // there is no submission logic beyond this.
  function handleSubmit(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    setNotice(NOTICE);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setNotice(null), 5000);
  }

  return (
    <div id="enquiry-form" className="rounded-lg border border-border bg-secondary p-8 md:p-10">
      <h2 className="mb-2 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
        Send an enquiry
      </h2>
      <p className="mb-8 text-sm text-foreground">
        Our showroom specialists will respond within one business day.
      </p>
      <form className="space-y-6">
        <div>
          <label
            htmlFor="full-name"
            className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground"
          >
            Full name
          </label>
          <Input
            id="full-name"
            name="full_name"
            type="text"
            placeholder="Enter your full name"
            className="min-h-11 bg-background"
          />
        </div>

        <div>
          <label
            htmlFor="phone-number"
            className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground"
          >
            Phone number
          </label>
          <Input
            id="phone-number"
            name="phone_number"
            type="tel"
            placeholder="+254 XXX XXX XXX"
            className="min-h-11 bg-background"
          />
          <p className="mt-1.5 text-sm text-foreground">
            Include country code for WhatsApp or international callbacks.
          </p>
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground"
          >
            Email <span className="font-normal">(optional)</span>
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            className="min-h-11 bg-background"
          />
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground">
            I am interested in
          </span>
          <Select defaultValue={INTEREST_OPTIONS[0]}>
            <SelectTrigger className="min-h-11 w-full bg-background" aria-label="I am interested in">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INTEREST_OPTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground">
            Product of interest <span className="font-normal">(optional)</span>
          </span>
          <Select>
            <SelectTrigger
              className="min-h-11 w-full bg-background"
              aria-label="Product of interest"
            >
              <SelectValue placeholder="Select a product (optional)" />
            </SelectTrigger>
            <SelectContent>
              {/* MOCK option: replaced by real catalogue data when the products
                  contract lands (Phase 3) — DESIGN.md §11 placeholder until then */}
              <SelectItem value="placeholder-product">[PRODUCT NAME HERE]</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label
            htmlFor="message"
            className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground"
          >
            Message
          </label>
          <Textarea
            id="message"
            name="message"
            rows={4}
            placeholder="Tell us about your space, preferred materials, or timeline..."
            className="bg-background"
          />
        </div>

        <div className="flex items-start gap-3">
          <input
            id="consent"
            name="consent"
            type="checkbox"
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <label htmlFor="consent" className="text-sm text-foreground">
            I agree to Foshan Furniture Industry Limited contacting me regarding this enquiry.
          </label>
        </div>

        <Button
          type="submit"
          onClick={handleSubmit}
          className="min-h-11 w-full text-xs font-medium uppercase tracking-label"
        >
          Send enquiry
        </Button>

        {notice ? (
          <div role="status" className="rounded-lg border border-border bg-background p-4 text-sm text-foreground">
            {notice}
          </div>
        ) : null}
      </form>
    </div>
  );
}
