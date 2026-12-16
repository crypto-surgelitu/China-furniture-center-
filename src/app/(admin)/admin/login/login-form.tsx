"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn } from "@/server/auth-actions";

/**
 * Admin login card (client leaf; the page wrapper is a server component so
 * the server-action import stays out of the page's prerender graph). Phase
 * 3.13c: `signIn(email, password)` RETURNS the AAL signal instead of
 * navigating — `{ success: true, redirectTo }` sends password-only sign-ins
 * of MFA-enrolled staff to the TOTP challenge and everyone else to the admin
 * dashboard (owner brief STEP 3). `loginSchema` is a client MIRROR of the
 * server's non-exported `signInSchema` (src/server/auth-actions.ts,
 * backend-owned — keep the two in sync): the server validates again, so this
 * copy is UX only. Field-level errors render in-page from `formState.errors`
 * (`noValidate` + kept `required` semantics), while sign-in failures keep the
 * ONE generic banner — no account enumeration.
 */

const loginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1, "Password is required.").max(200),
});

type LoginFormValues = z.input<typeof loginSchema>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-brand-red">
      {message}
    </p>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    if (pending) return;
    setPending(true);
    setErrorMessage(null);

    try {
      const result = await signIn(values.email, values.password);

      if (!result.success) {
        // One generic message for every failure mode (wrong email, wrong
        // password, rate limit) — no account enumeration.
        setErrorMessage(result.error);
        setPending(false);
        return;
      }

      // Phase 3.13c: signIn returns the AAL signal instead of navigating.
      // MFA-enrolled staff land on the TOTP challenge; everyone else on the
      // admin dashboard (owner brief STEP 3). NOTE: the action's own
      // DASHBOARD_REDIRECT constant is '/staff/dashboard', which has no
      // route — the brief mandates /admin/dashboard (flagged in
      // docs/TASKS.md §6).
      if (result.redirectTo === "/admin/login/totp") {
        router.push("/admin/login/totp");
        return;
      }
      router.push("/admin/dashboard");
    } catch {
      // Transport failure only — the message stays generic (AGENTS.md §7).
      setErrorMessage("Sign-in failed. Please try again.");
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
          Sign in
        </h1>
      </div>

      {errorMessage ? (
        <div
          id="login-error"
          role="alert"
          className="mb-6 flex items-center gap-2.5 rounded-lg border border-hairline border-l-2 border-l-brand-red bg-ivory px-4 py-3"
        >
          <CircleAlert
            className="size-4 shrink-0 text-brand-red"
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
            aria-describedby={
              [errors.email ? "email-error" : null, errorMessage ? "login-error" : null]
                .filter(Boolean)
                .join(" ") || undefined
            }
            className="h-11 bg-ivory px-3.5 placeholder:text-taupe"
            {...register("email")}
          />
          <FieldError id="email-error" message={errors.email?.message} />
        </div>
        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-xs font-medium tracking-label text-charcoal"
          >
            Password
          </label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                [
                  errors.password ? "password-error" : null,
                  errorMessage ? "login-error" : null,
                ]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              className="h-11 bg-ivory pl-3.5 pr-11 placeholder:text-taupe"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-taupe transition-colors duration-200 hover:text-charcoal focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {showPassword ? (
                <EyeOff
                  className="size-5"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              ) : (
                <Eye className="size-5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
          <FieldError id="password-error" message={errors.password?.message} />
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
                Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </div>
        <div className="pt-1 text-center">
          {/* Phase 3.13: the link is live — /admin/login/forgot-password
              renders the reset-request screen. Its submit action is still
              NEEDS-BACKEND (docs/TASKS.md §6). The post-password TOTP
              redirect (→ /admin/login/totp) cannot be wired yet: signIn()
              hard-redirects to /admin/dashboard server-side and exposes no
              AAL/factor signal (also flagged in docs/TASKS.md §6). */}
          <Link
            href="/admin/login/forgot-password"
            className="inline-flex min-h-11 items-center justify-center text-sm text-foreground transition-colors duration-200 hover:text-brand-red focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            Forgot password?
          </Link>
        </div>
      </form>
    </div>
  );
}
