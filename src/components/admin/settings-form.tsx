"use client";

import { useState } from "react";
import type { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateSiteSettings } from "@/features/settings/actions";
import { siteSettingsSchema } from "@/features/settings/schemas";
import type { SiteSettings } from "@/features/settings/types";

/**
 * Admin Settings form (DESIGN.md §9 screen 13, Phase 3.11). RHF +
 * zodResolver on the real backend contract `siteSettingsSchema`
 * (docs/DECISIONS.md "Admin Forms Standard") so client and server validate
 * field for field; submit calls the live `updateSiteSettings(input)` staff
 * action (requireStaff + redacted audit + `settings` tag revalidation).
 * Prefill arrives as props from the server page (AGENTS.md §4 — components
 * never call Supabase). Empty fields save as `null` so the public UI keeps
 * its src/config/site.ts placeholder fallbacks (settings/types.ts
 * EMPTY_SETTINGS). The export's "Social links" and "Account (change
 * password)" sections have NO backend contract (no site_settings columns, no
 * auth action) — they render DISABLED and are flagged NEEDS-BACKEND in
 * docs/TASKS.md §6.
 */

type SettingsFormValues = z.input<typeof siteSettingsSchema>;
type SettingsPayload = z.output<typeof siteSettingsSchema>;

const LABEL_CLASSES = "mb-2 block text-xs font-medium tracking-label text-charcoal";
const INPUT_CLASSES = "h-11 bg-ivory px-3.5 placeholder:text-taupe";
const TEXTAREA_CLASSES = "min-h-28 bg-ivory px-3.5 py-3 placeholder:text-taupe";
const SECTION_CLASSES = "space-y-6 border border-hairline bg-stone p-6 md:p-8";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

function Banner({
  tone,
  children,
}: {
  tone: "error" | "success";
  children: string;
}) {
  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className="flex items-start gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-stone px-4 py-3"
    >
      {isError ? (
        <CircleAlert
          className="mt-0.5 size-4 shrink-0 text-brand-red"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ) : (
        <CircleCheck
          className="mt-0.5 size-4 shrink-0 text-charcoal"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      )}
      <p className={isError ? "text-sm text-brand-red" : "text-sm text-charcoal"}>
        {children}
      </p>
    </div>
  );
}

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SettingsFormValues, unknown, SettingsPayload>({
    resolver: zodResolver(siteSettingsSchema),
    defaultValues: {
      whatsapp: settings.whatsapp ?? "",
      phone: settings.phone ?? "",
      email: settings.email ?? "",
      address: settings.address ?? "",
      hours: settings.hours ?? "",
    },
  });

  async function onSubmit(values: SettingsPayload) {
    if (pending) return;
    setPending(true);
    setFormError(null);
    setSaved(false);
    try {
      const result = await updateSiteSettings({
        whatsapp: values.whatsapp ? values.whatsapp : null,
        phone: values.phone ? values.phone : null,
        email: values.email ? values.email : null,
        address: values.address ? values.address : null,
        hours: values.hours ? values.hours : null,
      });
      if (!result.ok) {
        setFormError(result.error.message);
        return;
      }
      setSaved(true);
    } catch {
      // A server action promise rejects on transport failure; the message
      // stays generic (AGENTS.md §7 — never leak internals).
      setFormError("The settings could not be saved. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      {formError ? <Banner tone="error">{formError}</Banner> : null}
      {saved ? <Banner tone="success">Settings saved.</Banner> : null}

      <section className={SECTION_CLASSES}>
        <div className="border-b border-hairline pb-4">
          <h2 className="font-heading text-2xl tracking-tight text-charcoal">
            Contact details
          </h2>
        </div>
        <div className="space-y-5">
          <div>
            <label htmlFor="whatsapp" className={LABEL_CLASSES}>
              WhatsApp number
            </label>
            <Input
              id="whatsapp"
              maxLength={30}
              aria-invalid={errors.whatsapp ? true : undefined}
              aria-describedby={errors.whatsapp ? "whatsapp-error" : undefined}
              className={INPUT_CLASSES}
              {...register("whatsapp")}
            />
            <FieldError id="whatsapp-error" message={errors.whatsapp?.message} />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="phone" className={LABEL_CLASSES}>
                Phone
              </label>
              <Input
                id="phone"
                maxLength={30}
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                className={INPUT_CLASSES}
                {...register("phone")}
              />
              <FieldError id="phone-error" message={errors.phone?.message} />
            </div>
            <div>
              <label htmlFor="email" className={LABEL_CLASSES}>
                Email
              </label>
              <Input
                id="email"
                maxLength={254}
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "email-error" : undefined}
                className={INPUT_CLASSES}
                {...register("email")}
              />
              <FieldError id="email-error" message={errors.email?.message} />
            </div>
          </div>
        </div>
      </section>

      <section className={SECTION_CLASSES}>
        <div className="border-b border-hairline pb-4">
          <h2 className="font-heading text-2xl tracking-tight text-charcoal">
            Showroom
          </h2>
        </div>
        <div className="space-y-5">
          <div>
            <label htmlFor="address" className={LABEL_CLASSES}>
              Address
            </label>
            <Textarea
              id="address"
              maxLength={300}
              aria-invalid={errors.address ? true : undefined}
              aria-describedby={errors.address ? "address-error" : undefined}
              className={TEXTAREA_CLASSES}
              {...register("address")}
            />
            <FieldError id="address-error" message={errors.address?.message} />
          </div>
          <div>
            <label htmlFor="hours" className={LABEL_CLASSES}>
              Opening hours
            </label>
            <Input
              id="hours"
              maxLength={500}
              aria-invalid={errors.hours ? true : undefined}
              aria-describedby={errors.hours ? "hours-error" : undefined}
              className={INPUT_CLASSES}
              {...register("hours")}
            />
            <FieldError id="hours-error" message={errors.hours?.message} />
          </div>
        </div>
      </section>

      {/* No contract: site_settings has no social columns and siteConfig
          socials are owner placeholders — NEEDS-BACKEND (docs/TASKS.md §6). */}
      <fieldset disabled className={SECTION_CLASSES}>
        <div className="border-b border-hairline pb-4">
          <h2 className="font-heading text-2xl tracking-tight text-charcoal">
            Social links
          </h2>
        </div>
        <div className="space-y-5">
          <div>
            <label htmlFor="facebook" className={LABEL_CLASSES}>
              Facebook URL
            </label>
            <Input
              id="facebook"
              placeholder="https://facebook.com/foshanfurniture"
              className={INPUT_CLASSES}
            />
          </div>
          <div>
            <label htmlFor="instagram" className={LABEL_CLASSES}>
              Instagram URL
            </label>
            <Input
              id="instagram"
              placeholder="https://instagram.com/foshanfurniture"
              className={INPUT_CLASSES}
            />
          </div>
          <div>
            <label htmlFor="youtube" className={LABEL_CLASSES}>
              YouTube URL
            </label>
            <Input
              id="youtube"
              placeholder="https://youtube.com/@foshanfurniture"
              className={INPUT_CLASSES}
            />
          </div>
        </div>
      </fieldset>

      {/* No contract: no staff password action exists (auth-actions has
          signIn/signOut only) — NEEDS-BACKEND (docs/TASKS.md §6). */}
      <fieldset disabled className={SECTION_CLASSES}>
        <div className="border-b border-hairline pb-4">
          <h2 className="font-heading text-2xl tracking-tight text-charcoal">
            Account
          </h2>
          <p className="mt-1 text-sm text-taupe">Change password</p>
        </div>
        <div className="space-y-5">
          <div>
            <label htmlFor="current-password" className={LABEL_CLASSES}>
              Current password
            </label>
            <Input
              id="current-password"
              type="password"
              placeholder="Enter current password"
              className={INPUT_CLASSES}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="new-password" className={LABEL_CLASSES}>
                New password
              </label>
              <Input
                id="new-password"
                type="password"
                placeholder="Enter new password"
                className={INPUT_CLASSES}
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className={LABEL_CLASSES}>
                Confirm new password
              </label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Confirm new password"
                className={INPUT_CLASSES}
              />
            </div>
          </div>
        </div>
      </fieldset>

      <div className="pt-2">
        <Button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="h-11 px-8 tracking-label"
        >
          {pending ? (
            <>
              <LoaderCircle
                className="size-4 animate-spin motion-reduce:animate-none"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}
