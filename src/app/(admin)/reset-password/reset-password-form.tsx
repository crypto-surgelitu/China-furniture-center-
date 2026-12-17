"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePassword } from "@/server/auth-actions";

/**
 * Reset-password form (Phase 4.1b) — reached from the emailed recovery link,
 * consuming the Supabase recovery session. RHF + zodResolver per the
 * docs/DECISIONS.md "Admin Forms Standard"; the confirm-match check is
 * client-side structure only (no invented strength policy — the password
 * rules mirror the server's newPasswordSchema: 1–200).
 *
 * Submit calls `updatePassword(newPassword)` (src/server/auth-actions.ts,
 * backend-owned): success renders the action's own message and redirects to
 * /admin/login; failures render the action's generic error verbatim — never
 * a raw throw.
 */

const resetPasswordSchema = z
  .object({
    password: z.string().min(1, "Password is required.").max(200),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password.")
      .max(200),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ResetPasswordValues = z.input<typeof resetPasswordSchema>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordValues) {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await updatePassword(values.password);

      if (!result.success) {
        setErrorMessage(result.error);
        setPending(false);
        return;
      }

      // The action's own success message, then the brief's redirect to the
      // sign-in screen (short delay so the success state is visible).
      setSuccessMessage(result.message);
      window.setTimeout(() => router.push("/admin/login"), 2000);
    } catch {
      // Transport failure only — matches the action's generic copy
      // (AGENTS.md §7: no internal detail ever reaches the UI).
      setErrorMessage("Unable to update the password. Please try again.");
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
          Reset password
        </h1>
      </div>

      {successMessage ? (
        <div
          role="status"
          className="mb-6 flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-ivory px-4 py-3"
        >
          <CircleCheck
            className="mt-0.5 size-4 shrink-0 text-charcoal"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-charcoal">{successMessage}</p>
        </div>
      ) : null}

      {errorMessage ? (
        <div
          id="reset-error"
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
            htmlFor="new-password"
            className="mb-2 block text-xs font-medium tracking-label text-charcoal"
          >
            New password
          </label>
          <Input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Enter new password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "new-password-error" : undefined}
            className="h-11 bg-ivory px-3.5 placeholder:text-taupe"
            {...register("password")}
          />
          <FieldError
            id="new-password-error"
            message={errors.password?.message}
          />
        </div>
        <div>
          <label
            htmlFor="confirm-password"
            className="mb-2 block text-xs font-medium tracking-label text-charcoal"
          >
            Confirm password
          </label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            placeholder="Confirm new password"
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={
              errors.confirmPassword ? "confirm-password-error" : undefined
            }
            className="h-11 bg-ivory px-3.5 placeholder:text-taupe"
            {...register("confirmPassword")}
          />
          <FieldError
            id="confirm-password-error"
            message={errors.confirmPassword?.message}
          />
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
                Updating…
              </>
            ) : (
              "Update password"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
