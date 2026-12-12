"use client";

import { useId, useState, useTransition } from "react";
import { AuditNotice } from "@/components/patterns/action-dialog";
import { Button } from "@/components/ui/button";
import { describedBy, Field, Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Banner } from "@/components/ui/surface";
import type { ApiError } from "@/lib/api/errors";
import { ADMIN_ROLES, type AdminInvite } from "@/lib/api/types";
import { roleLabel } from "@/lib/status";
import { createInvite } from "./actions";
import { InviteResult } from "./invite-link";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called once the invite is created, so the list can refresh. */
  onCreated: () => void;
}

/** Mounted only while open, so the form always starts empty. */
export function CreateInviteDialog(props: Props) {
  return props.open ? <CreateInviteModal {...props} /> : null;
}

function CreateInviteModal({ open, onClose, onCreated }: Props) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("support");
  const [error, setError] = useState<ApiError | null>(null);
  const [created, setCreated] = useState<AdminInvite | null>(null);
  const [pending, startTransition] = useTransition();
  const ids = useId();
  const id = (f: string) => `${ids}-${f}`;

  const field = (f: string) => error?.fieldErrors?.[f];
  const ready = email.trim() !== "";

  const submit = () => {
    if (!ready) return;
    setError(null);
    startTransition(async () => {
      const result = await createInvite({ email: email.trim(), admin_role: role });
      if (result.ok) {
        setCreated(result.data);
        onCreated();
      } else {
        setError(result.error);
      }
    });
  };

  if (created) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="Invite sent"
        description={`${created.email} can now accept as ${roleLabel(created.admin_role) ?? created.admin_role}.`}
        footer={
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        }
      >
        <InviteResult invite={created} />
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={pending}
      title="Invite an admin"
      description="Send someone a link to join the console. They set their own password when they accept; nobody here sees it."
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} loading={pending} disabled={!ready}>
            Send invite
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field id={id("email")} label="Email" required error={field("email")}>
          <Input
            id={id("email")}
            data-autofocus
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. new.admin@markt.com"
            {...describedBy(id("email"), { error: field("email") })}
          />
        </Field>

        <Field
          id={id("role")}
          label="Role"
          required
          hint="The role sets what they can do in the console. Super admin holds every permission."
          error={field("admin_role")}
        >
          <Select
            id={id("role")}
            value={role}
            onChange={(e) => setRole(e.target.value)}
            {...describedBy(id("role"), { hint: true, error: field("admin_role") })}
          >
            {ADMIN_ROLES.map((r) => (
              <option key={r} value={r}>
                {roleLabel(r) ?? r}
              </option>
            ))}
          </Select>
        </Field>

        {error && !error.fieldErrors && (
          <Banner tone="danger" title="Couldn't send the invite">
            {error.message}
          </Banner>
        )}
        <AuditNotice />
      </form>
    </Modal>
  );
}
