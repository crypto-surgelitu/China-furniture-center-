"use client";

import { useState } from "react";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateStaffPassword } from "@/server/auth-actions";

/**
 * Admin Settings "Account" section (Phase 4.3b) — its own form because it
 * cannot nest inside the site-settings form. Wired to
 * `updateStaffPassword(newPassword)` (src/server/auth-actions.ts,
 * backend-owned). The action proves identity from the live staff session
 * ONLY and takes no current-password argument ("no current-password
 * verification is performed (and none is invented)"), so the Current
 * password field is optional, never submitted, and says so in its helper
 * text. New + confirm mirror the server's newPasswordSchema (1–200 — keep
 * in sync) with a client-side match check. Success clears the fields and
 * renders the action's own message; errors render the action's generic
 * message verbatim (AGENTS.md §7).
 */

const passwordChangeSchema = z
  .object({
    newPassword: z.string().min(1, "Password is required.").max(200),
    confirmNewPassword: z
      .string()
      .min(1, "Please confirm your password.")
      .max(200),
  })
  .refine((values) => values.newPassword === values.confirmNewPassword, {
    message: "Passwords do not match.",
    path: ["confirmNewPassword"],
  });

type PasswordChangeValues = z.input<typeof passwordChangeSchema>;

const LABEL_CLASSES = "mb-2 block text-xs font-medium tracking-label text-charcoal";
const INPUT_CLASSES = "h-11 bg-ivory px-3.5 placeholder:text-taupe";
const SECTION_CLASSES = "space-y-6 border border-hairline bg-stone p-6 md:p-8";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

export function SettingsPasswordForm() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordChangeValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { newPassword: "", confirmNewPassword: "" },
  });

  async function onSubmit(values: PasswordChangeValues) {
    if (isSubmitting) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await updateStaffPassword(values.newPassword);

      if (!result.success) {
        setErrorMessage(result.error);
        return;
      }

      setSuccessMessage(result.message);
      reset();
    } catch {
      // Transport failure only — matches the action's generic copy
      // (AGENTS.md §7: no internal detail ever reaches the UI).
      setErrorMessage("Unable to update the password. Please try again.");
    }
  }

  return (
    <section className={SECTION_CLASSES}>
      <div className="border-b border-hairline pb-4">
        <h2 className="font-heading text-2xl tracking-tight text-charcoal">
          Account
        </h2>
        <p className="mt-1 text-sm text-taupe">Change password</p>
      </div>

      {successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-stone px-4 py-3"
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
          id="password-change-error"
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-stone px-4 py-3"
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
          <label htmlFor="current-password" className={LABEL_CLASSES}>
            Current password
          </label>
          <Input
            id="current-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter current password"
            aria-describedby="current-password-help"
            className={INPUT_CLASSES}
          />
          <p id="current-password-help" className="mt-2 text-sm text-taupe">
            Not required — your signed-in session verifies this change.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="new-password" className={LABEL_CLASSES}>
              New password
            </label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Enter new password"
              aria-invalid={errors.newPassword ? true : undefined}
              aria-describedby={
                errors.newPassword ? "new-password-error" : undefined
              }
              className={INPUT_CLASSES}
              {...register("newPassword")}
            />
            <FieldError
              id="new-password-error"
              message={errors.newPassword?.message}
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className={LABEL_CLASSES}>
              Confirm new password
            </label>
            <Input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              placeholder="Confirm new password"
              aria-invalid={errors.confirmNewPassword ? true : undefined}
              aria-describedby={
                errors.confirmNewPassword ? "confirm-password-error" : undefined
              }
              className={INPUT_CLASSES}
              {...register("confirmNewPassword")}
            />
            <FieldError
              id="confirm-password-error"
              message={errors.confirmNewPassword?.message}
            />
          </div>
        </div>
        <div className="pt-2">
          <Button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="h-11 px-8 tracking-label"
          >
            {isSubmitting ? (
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
    </section>
  );
}
