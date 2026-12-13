/* eslint-disable @next/next/no-img-element -- static brand SVG */
import type { Metadata } from "next";
import Link from "next/link";
import { Banner, Card } from "@/components/ui/surface";
import { apiRequest } from "@/lib/api/server";
import type { AdminInviteAcceptPreview } from "@/lib/api/types";
import { AcceptForm } from "./accept-form";

export const metadata: Metadata = { title: "Accept invite" };

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center bg-surface-muted px-6 py-12">
      <div className="w-full max-w-md">
        <img src="/brand/markt-logo.svg" alt="Markt" className="mx-auto mb-8 h-10 w-auto" />
        <Card title="Accept your invite" description="Join the Markt staff console.">
          {children}
        </Card>
      </div>
    </main>
  );
}

function InvalidState({ message }: { message: string }) {
  return (
    <div className="flex flex-col gap-5">
      <Banner tone="danger" title="This invite can't be used">
        {message}
      </Banner>
      <p className="text-sm text-fg-muted">
        Ask whoever invited you to send a fresh link, or{" "}
        <Link href="/login" className="font-medium text-brand-strong hover:underline">
          go to sign in
        </Link>{" "}
        if you already have an account.
      </p>
    </div>
  );
}

export default async function AcceptInvitePage({ searchParams }: PageProps<"/accept-invite">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : undefined;

  if (!token) {
    return (
      <Frame>
        <InvalidState message="This link is missing its invite code. Open the link from your invitation email exactly as it was sent." />
      </Frame>
    );
  }

  const result = await apiRequest<AdminInviteAcceptPreview>("/admin/invites/accept", { query: { token } });

  if (!result.ok) {
    const message =
      result.error.status === 0
        ? "We couldn't reach the server. Check your connection and try the link again."
        : result.error.message || "This invite link is invalid, already used, or has expired.";
    return (
      <Frame>
        <InvalidState message={message} />
      </Frame>
    );
  }

  return (
    <Frame>
      <AcceptForm token={token} preview={result.data} />
    </Frame>
  );
}
