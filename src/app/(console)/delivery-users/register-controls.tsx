"use client";

import { Plus, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { DeliveryBulkResult, DeliveryUser } from "@/lib/api/types";
import { BulkRegisterDeliveryDialog } from "./bulk-register-dialog";
import { RegisterDeliveryDialog } from "./register-dialog";

/**
 * The "Register delivery user" / "Bulk register" buttons and their dialogs.
 * The list is a Server Component, so a successful register refreshes the
 * route to pull the new rows from the API rather than guessing them.
 */
export function RegisterControls() {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState<"single" | "bulk" | null>(null);

  const onRegistered = (user: DeliveryUser) => {
    toast.success(`Registered ${user.name}.`);
    router.refresh();
  };

  const onBulkRegistered = (result: DeliveryBulkResult) => {
    toast.success(`Registered ${result.created_count} delivery user${result.created_count === 1 ? "" : "s"}.`);
    router.refresh();
  };

  return (
    <>
      <Button variant="secondary" icon={<Upload aria-hidden className="size-4" />} onClick={() => setOpen("bulk")}>
        Bulk register
      </Button>
      <Button variant="primary" icon={<Plus aria-hidden className="size-4" />} onClick={() => setOpen("single")}>
        Register delivery user
      </Button>

      <RegisterDeliveryDialog open={open === "single"} onClose={() => setOpen(null)} onRegistered={onRegistered} />
      <BulkRegisterDeliveryDialog open={open === "bulk"} onClose={() => setOpen(null)} onRegistered={onBulkRegistered} />
    </>
  );
}
