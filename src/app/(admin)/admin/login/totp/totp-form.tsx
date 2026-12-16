"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyTotp } from "@/server/auth-actions";

/**
 * TOTP challenge form (Phase 3.13, wired in 3.13c) — the 6-digit verification
 * step after a password sign-in. RHF + zodResolver per the docs/DECISIONS.md
 * "Admin Forms Standard"; the single formatted input uses
 * `autoComplete="one-time-code"` so authenticator/OTP autofill works. The
 * factorId arrives as a prop, resolved server-side from the AAL1 session
 * (page.tsx — see its AGENTS §4 deviation note).
 *
 * `verifyTotp(factorId, otp)` throws user-facing messages for every failure
 * (invalid code, rate limit, ended session) and resolves `{ success: true }`
 * when AAL2 is reached — then we route to the admin dashboard. The thrown
 * message is shown verbatim with "Invalid code" as the fallback.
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

export function TotpForm({ factorId }: { factorId: string | null }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TotpValues>({
    resolver: zodResolver(totpSchema),
    defaultValues: { code: "" },
  });

  async function onSubmit(values: TotpValues) {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    try {
      if (!factorId) {
        // Same condition the action reports for a session without a verified
        // factor — the copy is the backend's own (not invented).
        setErrorMessage(
          "Two-factor sign-in is not available for this session. Sign in again to continue.",
        );
        setPending(false);
        return;
      }
      await verifyTotp(factorId, values.code);
      router.push("/admin/dashboard");
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message ? error.message : "Invalid code",
      );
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
          Two-factor verification
        </h1>
      </div>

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
                Verifying…
              </>
            ) : (
              "Verify code"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
