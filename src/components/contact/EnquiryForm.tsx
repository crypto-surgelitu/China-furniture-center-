"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, type Path } from "react-hook-form";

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
import { enquiryInputSchema } from "@/features/enquiries/schemas";

/**
 * Contact enquiry form — Stitch export (project 5487036220347946674, screen
 * dd947c6e346f4112b7d618349a8172f2).
 *
 * Phase 3.12: RHF + zodResolver per the docs/DECISIONS.md "Admin Forms
 * Standard" — validation runs on the real backend contract
 * (`enquiryInputSchema`) plus two UI-only view fields (`consent`, the product
 * select's "none" sentinel) declared in `enquiryFormSchema` below. Field-level
 * errors render in-page from `formState.errors` (`noValidate` + kept `required`
 * semantics), and server-side field errors are folded back into the same error
 * state via `setError`. Submission behaviour is unchanged since Phase 3.2:
 * the live `submitEnquiry` server action (Zod-validated again server-side,
 * rate-limited, Brevo emails best-effort), one generic error banner, honeypot
 * empty for humans, and on success a redirect to /enquiry-confirmation.
 * "Product of interest" options are the published catalogue rows ({ id, name })
 * passed from the Contact page; the selected id is submitted as productId so
 * enquiries carry a real product reference.
 */

const INTEREST_OPTIONS = [
  "Home Furniture",
  "Office Furniture",
  "Outdoor Furniture & More",
  "Showroom Appointment",
  "General Enquiry",
] as const;

const NO_PRODUCT = "__no_product__";

const enquiryFormSchema = enquiryInputSchema.extend({
  // UI-only view fields (never sent as-is): `product` is the select's "none"
  // sentinel mapped to the contract's optional productId at submit, and
  // `consent` is a client-side gate — the contract has no consent field.
  product: z.string(),
  consent: z
    .boolean()
    .refine((value) => value, "Please agree before sending your enquiry."),
});

type EnquiryFormValues = z.input<typeof enquiryFormSchema>;
type EnquiryPayload = z.output<typeof enquiryFormSchema>;

export function EnquiryForm({
  products,
}: {
  products?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EnquiryFormValues, unknown, EnquiryPayload>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      message: "",
      interest: INTEREST_OPTIONS[4],
      website: "",
      product: NO_PRODUCT,
      consent: false,
    },
  });

  async function onSubmit(values: EnquiryPayload) {
    if (pending) return;

    setErrorMessage(null);
    setPending(true);

    const hasProduct = values.product !== NO_PRODUCT && values.product !== "";

    try {
      const result = await submitEnquiry({
        name: values.name,
        phone: values.phone,
        email: values.email ?? "",
        message: values.message,
        interest: hasProduct
          ? products?.find((p) => p.id === values.product)?.name ??
            values.interest ??
            ""
          : values.interest ?? "",
        productId: hasProduct ? values.product : undefined,
        website: values.website ?? "",
      });

      if (!result.ok) {
        setErrorMessage(result.error.message);
        // Fold server-side field errors into the RHF error state so they
        // render through the same in-page field-error path as client checks.
        const fieldErrors = result.error.fieldErrors;
        if (fieldErrors) {
          for (const [key, messages] of Object.entries(fieldErrors)) {
            const message = messages?.[0];
            if (message) {
              setError(key as Path<EnquiryFormValues>, { message });
            }
          }
        }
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
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* Honeypot: humans never see or fill this field (docs/API.md §3). */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            {...register("website")}
          />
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
            type="text"
            placeholder="Enter your full name"
            required
            aria-invalid={errors.name ? true : undefined}
            className="min-h-11 bg-background"
            {...register("name")}
          />
          {errors.name?.message ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {errors.name.message}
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
            type="tel"
            placeholder="+254 XXX XXX XXX"
            required
            aria-invalid={errors.phone ? true : undefined}
            className="min-h-11 bg-background"
            {...register("phone")}
          />
          <p className="mt-1.5 text-sm text-foreground">
            Include country code for WhatsApp or international callbacks.
          </p>
          {errors.phone?.message ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {errors.phone.message}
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
            type="email"
            placeholder="you@example.com"
            aria-invalid={errors.email ? true : undefined}
            className="min-h-11 bg-background"
            {...register("email")}
          />
          {errors.email?.message ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground">
            I am interested in
          </span>
          <Controller
            control={control}
            name="interest"
            render={({ field }) => (
              <Select
                value={field.value ?? INTEREST_OPTIONS[4]}
                onValueChange={(value) =>
                  field.onChange(value ?? INTEREST_OPTIONS[4])
                }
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
            )}
          />
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground">
            Product of interest <span className="font-normal">(optional)</span>
          </span>
          <Controller
            control={control}
            name="product"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => field.onChange(value ?? NO_PRODUCT)}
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
            )}
          />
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
            rows={4}
            required
            placeholder="Tell us about your space, preferred materials, or timeline..."
            aria-invalid={errors.message ? true : undefined}
            className="bg-background"
            {...register("message")}
          />
          {errors.message?.message ? (
            <p role="alert" className="mt-1.5 text-sm text-primary">
              {errors.message.message}
            </p>
          ) : null}
        </div>

        <div className="flex items-start gap-3">
          <input
            id="consent"
            type="checkbox"
            required
            aria-invalid={errors.consent ? true : undefined}
            className="mt-1 size-5 shrink-0 accent-primary"
            {...register("consent")}
          />
          <div>
            <label htmlFor="consent" className="text-sm text-foreground">
              I agree to Foshan Furniture Industry Limited contacting me regarding this enquiry.
            </label>
            {errors.consent?.message ? (
              <p role="alert" className="mt-1.5 text-sm text-primary">
                {errors.consent.message}
              </p>
            ) : null}
          </div>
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
