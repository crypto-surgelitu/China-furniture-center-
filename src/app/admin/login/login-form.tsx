"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signIn } from "@/server/auth-actions";

/**
 * Admin login form (client leaf; the page wrapper is a server component so
 * the server-action import stays out of the page's prerender graph). One
 * generic error message — no account enumeration. On success signIn sets the
 * httpOnly session cookies and redirects to /admin/dashboard.
 */

export function LoginForm() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setErrorMessage(null);

    const form = new FormData(event.currentTarget);
    try {
      const result = await signIn({
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      });

      if (!result.ok) {
        setErrorMessage(result.error.message);
        setPending(false);
      }
      // Success never returns: signIn redirects to /admin/dashboard.
    } catch {
      setErrorMessage("Sign-in failed. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-lg border border-border bg-background p-8 md:p-10">
      <h1 className="mb-2 font-heading text-3xl tracking-tight text-foreground">
        Admin sign in
      </h1>
      <p className="mb-8 text-sm text-foreground">
        Staff access only.
      </p>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground"
          >
            Email
          </label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="min-h-11 bg-background"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-xs font-medium uppercase tracking-label text-foreground"
          >
            Password
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="min-h-11 bg-background"
          />
        </div>
        <Button
          type="submit"
          disabled={pending}
          className="min-h-11 w-full text-xs font-medium uppercase tracking-label"
        >
          {pending ? "Signing in…" : "Sign in"}
        </Button>
        {errorMessage ? (
          <p role="alert" className="text-sm text-primary">
            {errorMessage}
          </p>
        ) : null}
      </form>
    </div>
  );
}
