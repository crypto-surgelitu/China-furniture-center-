"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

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
import { submitEnquiry } from "@/features/enquiries/actions";

/**
 * Contact enquiry form — Stitch export (project 5487036220347946674, screen
 * dd947c6e346f4112b7d618349a8172f2).
 *
 * Phase 3.2 (owner wiring): the form submits to the submitEnquiry server
 * action (Zod-validated, rate-limited, Brevo emails best-effort) with
 * loading/error states; on success the visitor is redirected to
 * /enquiry-confirmation. Field errors come back per-field; a honeypot field
 * stays empty for humans. "Product of interest" options are the published
 * catalogue rows ({ id, name }) passed from the Contact page — the selected
 * id is submitted as productId so enquiries carry a real product reference.
 */

const INTEREST_OPTIONS = [
  "Home Furniture",
  "Office Furniture",
  "Outdoor Furniture & More",
  "Showroom Appointment",
  "General Enquiry",
] as const;

const NO_PRODUCT = "__no_product__";

export function EnquiryForm({
  products,
}: {
  products?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(
    null,
  );
  const [interest, setInterest] = useState<string>(INTEREST_OPTIONS[4]);
  const [product, setProduct] = useState<string>(NO_PRODUCT);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setErrorMessage(null);
    setFieldErrors(null);
    setPending(true);

    const form = new FormData(event.currentTarget);

    try {
      const result = await submitEnquiry({
        name: String(form.get("full_name") ?? ""),
        phone: String(form.get("phone_number") ?? ""),
        email: String(form.get("email") ?? ""),
        message: String(form.get("message") ?? ""),
        interest:
          product !== NO_PRODUCT
            ? products?.find((p) => p.id === product)?.name ?? interest
            : interest,
        productId:
          product !== NO_PRODUCT ? product : undefined,
        website: String(form.get("website") ?? ""),
      });

      if (!result.ok) {
        setErrorMessage(result.error.message);
        setFieldErrors(result.error.fieldErrors ?? null);
        setPending(false);
        return;
      }

      router.push("/enquiry-confirmation");
    } catch {
      setErrorMessage(
        "Your enquiry could not be sent. Please try again shortly.",
      );
      setPending(false);
    }
  }

  return (
    <div id="enquiry-form" className="rounded-lg border border-border bg-secondary p-8 md:p-10">
      <h2 className="mb-2 font-heading text-3xl tracking-tight text-foreground md:text-4xl">
        Send an enquiry
      </h2>
      <p className="mb-8 text-sm text-foreground">
        Our showroom specialists will respond within one business day.
      </p>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Honeypot: humans never see or fill this field (docs/API.md §3). */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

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
            required
            aria-invalid={Boolean(fieldErrors?.name?.length)}
            className="min-h-11 bg-background"
          />
          {fieldErrors?.name ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {fieldErrors.name[0]}
            </p>
          ) : null}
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
            required
            aria-invalid={Boolean(fieldErrors?.phone?.length)}
            className="min-h-11 bg-background"
          />
          <p className="mt-1.5 text-sm text-foreground">
            Include country code for WhatsApp or international callbacks.
          </p>
          {fieldErrors?.phone ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {fieldErrors.phone[0]}
            </p>
          ) : null}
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
            aria-invalid={Boolean(fieldErrors?.email?.length)}
            className="min-h-11 bg-background"
          />
          {fieldErrors?.email ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {fieldErrors.email[0]}
            </p>
          ) : null}
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground">
            I am interested in
          </span>
          <Select
            value={interest}
            onValueChange={(value) => setInterest(value ?? INTEREST_OPTIONS[4])}
          >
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
          <Select
            value={product}
            onValueChange={(value) => setProduct(value ?? NO_PRODUCT)}
          >
            <SelectTrigger
              className="min-h-11 w-full bg-background"
              aria-label="Product of interest"
            >
              <SelectValue placeholder="Select a product (optional)" />
            </SelectTrigger>
            <SelectContent>
              {(products ?? []).map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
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
            required
            placeholder="Tell us about your space, preferred materials, or timeline..."
            aria-invalid={Boolean(fieldErrors?.message?.length)}
            className="bg-background"
          />
          {fieldErrors?.message ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {fieldErrors.message[0]}
            </p>
          ) : null}
        </div>

        <div className="flex items-start gap-3">
          <input
            id="consent"
            name="consent"
            type="checkbox"
            required
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <label htmlFor="consent" className="text-sm text-foreground">
            I agree to Foshan Furniture Industry Limited contacting me regarding this enquiry.
          </label>
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="min-h-11 w-full text-xs font-medium uppercase tracking-label"
        >
          {pending ? "Sending…" : "Send enquiry"}
        </Button>

        {errorMessage ? (
          <div role="alert" className="rounded-lg border border-border bg-background p-4 text-sm text-foreground">
            {errorMessage}
          </div>
        ) : null}
      </form>
    </div>
  );
}
