"use client";

import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * TOTP challenge form (Phase 3.13) — the 6-digit verification step after a
 * successful password sign-in. RHF + zodResolver per the docs/DECISIONS.md
 * "Admin Forms Standard"; the single formatted input uses
 * `autoComplete="one-time-code"` so authenticator/OTP autofill works.
 *
 * ⚠️ NEEDS-BACKEND (docs/TASKS.md §6, Phase 3.13): `verifyTotp(factorId, otp)`
 * does NOT exist in src/server/auth-actions.ts (it holds signIn/signOut only),
 * and nothing exposes the user's factorId to the client, so the submit button
 * is DISABLED and the seam below is empty. An auth verification must never be
 * mocked (a mock would be a fake MFA bypass). When the actions land: enable
 * the button and call `verifyTotp(factorId, values.code)` here — success
 * redirects to /admin/dashboard, failure renders "Invalid code".
 */

const totpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code.")
    .max(6),
});

type TotpValues = z.input<typeof totpSchema>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

export function TotpForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TotpValues>({
    resolver: zodResolver(totpSchema),
    defaultValues: { code: "" },
  });

  async function onSubmit() {
    // NEEDS-BACKEND seam: call verifyTotp(factorId, values.code) here, then
    // redirect to /admin/dashboard on success or render "Invalid code". See
    // the header comment.
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-hairline bg-stone p-8 sm:p-10">
      <div className="mb-8">
        <p className="mb-2 text-xs font-medium tracking-label text-foreground">
          ADMIN
        </p>
        <h1 className="font-heading text-3xl tracking-tight text-charcoal">
          Two-factor verification
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="code"
            className="mb-2 block text-xs font-medium tracking-label text-charcoal"
          >
            Verification code
          </label>
          <Input
            id="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            placeholder="123456"
            aria-invalid={errors.code ? true : undefined}
            aria-describedby={errors.code ? "code-error" : undefined}
            className="h-11 bg-ivory px-3.5 tracking-widest placeholder:tracking-normal placeholder:text-taupe"
            {...register("code")}
          />
          <FieldError id="code-error" message={errors.code?.message} />
        </div>
        <div className="pt-2">
          <Button
            type="submit"
            disabled
            className="h-11 w-full tracking-label"
          >
            Verify code
          </Button>
        </div>
      </form>
    </div>
  );
}
