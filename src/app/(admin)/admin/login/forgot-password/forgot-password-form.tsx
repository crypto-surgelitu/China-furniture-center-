"use client";

import Link from "next/link";
import { useState } from "react";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendPasswordResetEmail } from "@/server/auth-actions";

/**
 * Forgot-password request form (Phase 3.13, wired in 3.13c). RHF +
 * zodResolver per the docs/DECISIONS.md "Admin Forms Standard"; submit calls
 * the live `sendPasswordResetEmail(email)` staff action, which answers with
 * ONE generic message for every outcome (no account enumeration) — the
 * contract's own message is rendered verbatim. Errors (rate limit, invalid
 * email) render in the brand-red banner.
 */

const forgotPasswordSchema = z.object({
  email: z.email().max(254),
});

type ForgotPasswordValues = z.input<typeof forgotPasswordSchema>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    setSent(null);
    try {
      const result = await sendPasswordResetEmail(values.email);
      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }
      setSent(result.message);
    } catch {
      // Transport failure only — the message stays generic (AGENTS.md §7).
      setErrorMessage("Your request could not be sent. Please try again shortly.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-hairline bg-stone p-8 sm:p-10">
      <div className="mb-8">
        <p className="mb-2 text-xs font-medium tracking-label text-foreground">
          ADMIN
        </p>
        <h1 className="font-heading text-3xl tracking-tight text-charcoal">
          Forgot password
        </h1>
      </div>

      {sent ? (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-ivory px-4 py-3"
        >
          <CircleCheck
            className="mt-0.5 size-4 shrink-0 text-charcoal"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-charcoal">{sent}</p>
        </div>
      ) : null}
      {errorMessage ? (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-ivory px-4 py-3"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0 text-brand-red"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-brand-red">{errorMessage}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-xs font-medium tracking-label text-charcoal"
          >
            Email
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            placeholder="name@foshanfurniture.com"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
            className="h-11 bg-ivory px-3.5 placeholder:text-taupe"
            {...register("email")}
          />
          <FieldError id="email-error" message={errors.email?.message} />
        </div>
        <div className="pt-2">
          <Button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="h-11 w-full tracking-label"
          >
            {pending ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                Sending…
              </>
            ) : (
              "Send reset link"
            )}
          </Button>
        </div>
        <div className="pt-1 text-center">
          <Link
            href="/admin/login"
            className="inline-flex min-h-11 items-center justify-center gap-2 text-sm text-foreground transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      </form>
    </div>
  );
}
