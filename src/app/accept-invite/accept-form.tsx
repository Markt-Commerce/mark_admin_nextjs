"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { ButtonLink, Button } from "@/components/ui/button";
import { describedBy, Field, Input } from "@/components/ui/field";
import { Banner } from "@/components/ui/surface";
import type { ApiError } from "@/lib/api/errors";
import { type AdminInviteAcceptPreview, type AdminInviteAcceptResult, LIMITS } from "@/lib/api/types";
import { roleLabel } from "@/lib/status";
import { acceptInvite } from "./actions";

export function AcceptForm({ token, preview }: { token: string; preview: AdminInviteAcceptPreview }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [username, setUsername] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<AdminInviteAcceptResult | null>(null);
  const [pending, startTransition] = useTransition();
  const ids = useId();
  const id = (f: string) => `${ids}-${f}`;

  const role = roleLabel(preview.admin_role) ?? preview.admin_role;
  const needsPassword = preview.needs_password;

  const tooShort = needsPassword && password.length > 0 && password.length < LIMITS.adminPasswordMin;
  const mismatch = needsPassword && confirm.length > 0 && password !== confirm;
  const ready = needsPassword ? password.length >= LIMITS.adminPasswordMin && password === confirm : true;

  const field = (f: string) => error?.fieldErrors?.[f];

  const submit = () => {
    if (!ready) return;
    setError(null);
    startTransition(async () => {
      const result = await acceptInvite({
        token,
        password: needsPassword ? password : undefined,
        username: needsPassword && username.trim() ? username.trim() : undefined,
      });
      if (result.ok) {
        setDone(result.data);
      } else {
        setError(result.error);
      }
    });
  };

  if (done) {
    return (
      <div className="flex flex-col gap-6">
        <Banner tone="success" title={done.created ? "Your account is ready" : "Access granted"}>
          {done.created
            ? `You're set up as ${role}. Sign in with ${done.email} and the password you just chose.`
            : `Your account now has ${role} access to the console. Sign in to continue.`}
        </Banner>
        <ButtonLink href="/login" variant="brand" className="min-w-52 px-10 text-base">
          Go to sign in
        </ButtonLink>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Banner tone="info" title={`Invited as ${role}`}>
        This link is for <span className="font-medium">{preview.email}</span>.
      </Banner>

      {needsPassword ? (
        <>
          <Field
            id={id("password")}
            label="Choose a password"
            required
            hint="At least 8 characters, with an uppercase letter, a lowercase letter and a number."
            error={field("password") ?? (tooShort ? `Use at least ${LIMITS.adminPasswordMin} characters.` : undefined)}
          >
            <div className="relative">
              <Input
                id={id("password")}
                data-autofocus
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
                {...describedBy(id("password"), { hint: true, error: field("password") ?? tooShort })}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-pressed={show}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-0 inline-flex size-control -translate-y-1/2 items-center justify-center rounded-md text-fg-muted hover:text-fg"
              >
                {show ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
              </button>
            </div>
          </Field>

          <Field
            id={id("confirm")}
            label="Confirm password"
            required
            error={mismatch ? "The two passwords don't match." : undefined}
          >
            <Input
              id={id("confirm")}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              {...describedBy(id("confirm"), { error: mismatch })}
            />
          </Field>

          <Field
            id={id("username")}
            label="Username"
            optional
            hint="How you'll show up in the console. We'll pick one for you if you leave this blank."
            error={field("username")}
          >
            <Input
              id={id("username")}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              minLength={LIMITS.usernameMin}
              maxLength={LIMITS.usernameMax}
              placeholder="e.g. ada"
              {...describedBy(id("username"), { hint: true, error: field("username") })}
            />
          </Field>
        </>
      ) : (
        <p className="text-sm text-fg-muted">
          You already have a Markt account for this email. Accepting adds {role} access to it, and you keep your current
          password.
        </p>
      )}

      {error && !error.fieldErrors && (
        <Banner tone="danger" title="Couldn't accept the invite">
          {error.message}
        </Banner>
      )}

      <div className="pt-1">
        <Button type="submit" variant="brand" loading={pending} disabled={!ready} className="min-w-52 px-10 text-base">
          {needsPassword ? "Create my account" : "Accept invite"}
        </Button>
      </div>

      <p className="text-sm text-fg-muted">
        Not you, or did not expect this?{" "}
        <Link href="/login" className="font-medium text-brand-strong hover:underline">
          Go to sign in
        </Link>{" "}
        instead.
      </p>
    </form>
  );
}
