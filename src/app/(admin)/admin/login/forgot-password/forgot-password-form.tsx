"use client";

import Link from "next/link";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Forgot-password request form (Phase 3.13). RHF + zodResolver per the
 * docs/DECISIONS.md "Admin Forms Standard".
 *
 * ⚠️ NEEDS-BACKEND (docs/TASKS.md §6, Phase 3.13): `sendPasswordResetEmail`
 * does NOT exist in src/server/auth-actions.ts (it holds signIn/signOut only),
 * so the submit button is DISABLED and the seam below is empty. The form must
 * never show the generic "reset link sent" message until a real send happens —
 * claiming an email that was never sent is forbidden (AGENTS.md §2.4 and the
 * Phase 3.2 mock ethics). When the action lands: enable the button and call
 * `sendPasswordResetEmail(values.email)` in onSubmit, then show the message.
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit() {
    // NEEDS-BACKEND seam: call sendPasswordResetEmail(values.email) here and
    // then render the generic confirmation message. See the header comment.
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
            disabled
            className="h-11 w-full tracking-label"
          >
            Send reset link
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
