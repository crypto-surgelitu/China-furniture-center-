"use client";

import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Reset-password form (Phase 3.13) — reached from the emailed recovery link,
 * consuming the Supabase recovery session. RHF + zodResolver per the
 * docs/DECISIONS.md "Admin Forms Standard"; the confirm-match check is
 * client-side structure only (no invented strength policy — the password
 * rules mirror the existing signInSchema: 1–200).
 *
 * ⚠️ NEEDS-BACKEND (docs/TASKS.md §6, Phase 3.13): no password-update action
 * exists in src/server/auth-actions.ts (the brief's `updateUser({ password })`
 * is not there — the file holds signIn/signOut only), so the submit button is
 * DISABLED and the seam below is empty; nothing here may claim the password
 * was updated. When the action lands: enable the button and call it with the
 * recovery session, then redirect to /admin/login with the "Password updated"
 * message.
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
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit() {
    // NEEDS-BACKEND seam: call the recovery-session password update here with
    // the form values, then redirect to /admin/login with "Password updated".
    // See the header comment.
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
            disabled
            className="h-11 w-full tracking-label"
          >
            Update password
          </Button>
        </div>
      </form>
    </div>
  );
}
