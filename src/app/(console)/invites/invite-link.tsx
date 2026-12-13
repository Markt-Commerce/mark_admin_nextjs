import { CopyButton } from "@/components/ui/copy-button";
import { Banner } from "@/components/ui/surface";
import type { AdminInvite } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { roleLabel } from "@/lib/status";

/**
 * Shown right after an invite is created or resent — the one moment the
 * single-use link exists in clear. Whether or not the email was sent, the
 * link is always offered to copy, so a super admin can pass it on by hand.
 */
export function InviteResult({ invite }: { invite: AdminInvite }) {
  const link = invite.accept_url ?? "";
  const role = roleLabel(invite.admin_role) ?? invite.admin_role;
  const expires = formatDateTime(invite.expires_at);

  return (
    <div className="flex flex-col gap-4">
      {invite.email_sent ? (
        <Banner tone="success" title="Invite emailed">
          We sent <span className="font-medium">{invite.email}</span> a link to accept as {role}. You can also copy the
          link below and pass it on.
        </Banner>
      ) : (
        <Banner tone="warning" title="Couldn't send the email">
          The invite was created, but the email did not go out. Copy the link below and send it to{" "}
          <span className="font-medium">{invite.email}</span> yourself.
        </Banner>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-fg">Accept link</p>
        <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2.5">
          <code className="min-w-0 flex-1 text-sm break-all text-fg">{link}</code>
          <CopyButton value={link} label="invite link" />
        </div>
        <p className="text-sm text-fg-muted">
          Single use, and it {expires ? `expires ${expires}` : "expires soon"}. Anyone with the link can accept, so share
          it only with {invite.email}.
        </p>
      </div>
    </div>
  );
}
