"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CircleAlert, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { verifyPin } from "@/server/pin-actions";

/**
 * PIN gate form (client leaf; the page wrapper is a server component so the
 * server-action import stays out of that page's prerender graph — same
 * split as login-form.tsx). Calls the backend contract verifyPin(pin) →
 * { success: true } | { success: false, error } (src/server/pin-actions.ts,
 * read-only for frontend): success means the action already set the
 * httpOnly `admin_pin_verified` cookie, so routing to /admin/login passes
 * the checkPinCookie() guard there. Failures surface the action's own
 * generic message ("Invalid PIN.", rate limit) in the ONE alert banner — no
 * PIN echo, no internal detail (AGENTS.md §7).
 */

export function GateForm() {
  const [pin, setPin] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setErrorMessage(null);

    try {
      const result = await verifyPin(pin);

      if (!result.success) {
        setErrorMessage(result.error);
        setPending(false);
        return;
      }

      // Phase 13o: full-document navigation, not router.push(). The App
      // Router's client cache can replay an earlier soft redirect from
      // /admin/login to /admin/gate (the same cached-redirect bounce fixed
      // for signOut in Phase 12d), making a correct first PIN look ignored
      // even though verifyPin() already set the cookie. A document request
      // bypasses that cache and sends the fresh cookie straight to the login
      // page's server guard; replace() also keeps the gate out of history.
      // Resetting local state first prevents a stale "Verifying…" + leftover
      // PIN from resurfacing on back navigation.
      setPin("");
      setPending(false);
      window.location.replace("/admin/login");
    } catch {
      // Transport failure only — the message stays generic (AGENTS.md §7).
      setErrorMessage("Verification failed. Please try again.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {errorMessage ? (
        <div
          id="gate-error"
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-ivory px-4 py-3"
        >
          <CircleAlert
            className="size-4 shrink-0 text-brand-red"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <p className="text-sm text-brand-red">{errorMessage}</p>
        </div>
      ) : null}

      <div>
        {/* Visible label and aria-label carry the identical string so the
            accessible name matches what sighted users read (WCAG 2.5.3). */}
        <label
          htmlFor="staff-pin"
          className="mb-2 block text-xs font-medium tracking-label text-charcoal"
        >
          Staff access PIN
        </label>
        <Input
          id="staff-pin"
          type="password"
          autoComplete="current-password"
          aria-label="Staff access PIN"
          required
          value={pin}
          onChange={(event) => setPin(event.target.value)}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? "gate-error" : undefined}
          className="h-11 bg-ivory px-3.5 placeholder:text-taupe"
        />
      </div>

      <div>
        {/* text-label-md is deliberately NOT used: tailwind-merge treats the
            custom token as a colour class and strips text-primary-foreground,
            leaving charcoal text on the brand-red button (Phase 12c). */}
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
            <>
              <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden="true" />
              Continue
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
