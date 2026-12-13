"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreateInviteDialog } from "./create-invite-dialog";

/**
 * The "Invite an admin" button and its dialog. The list is a Server
 * Component, so a new invite refreshes the route to pull the row from the API.
 */
export function InviteControls() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="primary" icon={<Plus aria-hidden className="size-4" />} onClick={() => setOpen(true)}>
        Invite an admin
      </Button>
      <CreateInviteDialog open={open} onClose={() => setOpen(false)} onCreated={() => router.refresh()} />
    </>
  );
}
