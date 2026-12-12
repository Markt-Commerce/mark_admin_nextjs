"use client";

import { MoreHorizontal, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ActionDialog, AuditNotice } from "@/components/patterns/action-dialog";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/menu";
import { Modal } from "@/components/ui/modal";
import { Banner } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast";
import type { ApiError } from "@/lib/api/errors";
import type { AdminInvite } from "@/lib/api/types";
import { roleLabel } from "@/lib/status";
import { resendInvite, revokeInvite } from "./actions";
import { InviteResult } from "./invite-link";

const triggerClass =
  "inline-flex size-control items-center justify-center rounded-md text-fg-muted hover:bg-surface-hover hover:text-fg";

/**
 * Row actions for a pending invite: resend (rotates the link) or revoke.
 * Invites that are already accepted, revoked or expired have nothing to do,
 * so the menu renders nothing.
 */
export function InviteRowActions({ invite }: { invite: AdminInvite }) {
  const [dialog, setDialog] = useState<"resend" | "revoke" | null>(null);
  const router = useRouter();
  const toast = useToast();

  if (invite.status !== "pending") return null;

  return (
    <>
      <Menu
        label={`Actions for ${invite.email}`}
        align="end"
        triggerClassName={triggerClass}
        trigger={<MoreHorizontal aria-hidden className="size-5" />}
        sections={[
          {
            label: "Invite",
            items: [
              { label: "Resend invitation", icon: <RefreshCw />, onSelect: () => setDialog("resend") },
              { label: "Revoke invitation", icon: <Trash2 />, danger: true, onSelect: () => setDialog("revoke") },
            ],
          },
        ]}
      />

      <ResendInviteDialog open={dialog === "resend"} invite={invite} onClose={() => setDialog(null)} onResent={() => router.refresh()} />

      <ActionDialog<AdminInvite>
        open={dialog === "revoke"}
        onClose={() => setDialog(null)}
        title="Revoke invitation"
        description={`This cancels the invite for ${invite.email}. Their link stops working immediately.`}
        confirmLabel="Revoke invite"
        tone="danger"
        onConfirm={() => revokeInvite(invite.id)}
        onSuccess={() => {
          toast.success(`Revoked the invite for ${invite.email}.`);
          router.refresh();
        }}
      />
    </>
  );
}

interface ResendProps {
  open: boolean;
  invite: AdminInvite;
  onClose: () => void;
  onResent: () => void;
}

function ResendInviteDialog(props: ResendProps) {
  return props.open ? <ResendInviteModal {...props} /> : null;
}

/** Confirm → result: resending rotates the token, so a fresh link appears. */
function ResendInviteModal({ open, invite, onClose, onResent }: ResendProps) {
  const [error, setError] = useState<ApiError | null>(null);
  const [resent, setResent] = useState<AdminInvite | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await resendInvite(invite.id);
      if (result.ok) {
        setResent(result.data);
        onResent();
      } else {
        setError(result.error);
      }
    });
  };

  if (resent) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="Invite resent"
        description={`A new link was created for ${resent.email}. The previous link no longer works.`}
        footer={
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <InviteResult invite={resent} />
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={pending}
      title="Resend invitation"
      description={`Send ${invite.email} a fresh link to accept as ${roleLabel(invite.admin_role) ?? invite.admin_role}.`}
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} loading={pending}>
            Resend invite
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Banner tone="info" title="Before you continue">
          This creates a new single-use link and invalidates the old one, in case the first was lost or never arrived.
        </Banner>
        {error && (
          <Banner tone="danger" title="Couldn't resend the invite">
            {error.message}
          </Banner>
        )}
        <AuditNotice />
      </div>
    </Modal>
  );
}
