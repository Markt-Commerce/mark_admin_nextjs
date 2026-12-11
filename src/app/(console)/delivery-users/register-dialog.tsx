"use client";

import { useId, useState, useTransition } from "react";
import { AuditNotice } from "@/components/patterns/action-dialog";
import { Button } from "@/components/ui/button";
import { describedBy, Field, Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Banner } from "@/components/ui/surface";
import type { ApiError } from "@/lib/api/errors";
import { DELIVERY_VEHICLE_TYPES, type DeliveryUser, type DeliveryVehicleType, LIMITS } from "@/lib/api/types";
import { DELIVERY_VEHICLE_LABEL } from "@/lib/status";
import { registerDeliveryUser } from "./actions";

interface Props {
  open: boolean;
  onClose: () => void;
  onRegistered: (user: DeliveryUser) => void;
}

/** Mounted only while open, so the form always starts empty. */
export function RegisterDeliveryDialog(props: Props) {
  return props.open ? <RegisterDeliveryModal {...props} /> : null;
}

function RegisterDeliveryModal({ open, onClose, onRegistered }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [vehicle, setVehicle] = useState<DeliveryVehicleType>("BIKE");
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, startTransition] = useTransition();
  const ids = useId();
  const id = (f: string) => `${ids}-${f}`;

  const field = (f: string) => error?.fieldErrors?.[f];
  const ready = name.trim() !== "" && phone.trim() !== "" && email.trim() !== "";

  const submit = () => {
    if (!ready) return;
    setError(null);
    startTransition(async () => {
      const result = await registerDeliveryUser({
        name: name.trim(),
        phone_number: phone.trim(),
        email: email.trim(),
        vehicle_type: vehicle,
      });
      if (result.ok) {
        onRegistered(result.data);
        onClose();
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={pending}
      title="Register a delivery user"
      description="Create a rider's account. They'll sign in to the rider app with their phone number and a one-time code."
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} loading={pending} disabled={!ready}>
            Register delivery user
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
        <Field id={id("name")} label="Full name" required error={field("name")} counter={`${name.length} / ${LIMITS.deliveryNameMax}`}>
          <Input
            id={id("name")}
            data-autofocus
            value={name}
            maxLength={LIMITS.deliveryNameMax}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ada Obi"
            {...describedBy(id("name"), { error: field("name") })}
          />
        </Field>

        <Field
          id={id("phone")}
          label="Phone number"
          required
          hint="The number the rider signs in with. 10–15 digits; a leading + is fine."
          error={field("phone_number")}
        >
          <Input
            id={id("phone")}
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +2348012345678"
            {...describedBy(id("phone"), { hint: true, error: field("phone_number") })}
          />
        </Field>

        <Field id={id("email")} label="Email" required error={field("email")}>
          <Input
            id={id("email")}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. ada@example.com"
            {...describedBy(id("email"), { error: field("email") })}
          />
        </Field>

        <Field id={id("vehicle")} label="Vehicle" error={field("vehicle_type")}>
          <Select
            id={id("vehicle")}
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value as DeliveryVehicleType)}
            {...describedBy(id("vehicle"), { error: field("vehicle_type") })}
          >
            {DELIVERY_VEHICLE_TYPES.map((v) => (
              <option key={v} value={v}>
                {DELIVERY_VEHICLE_LABEL[v]}
              </option>
            ))}
          </Select>
        </Field>

        {error && !error.fieldErrors && (
          <Banner tone="danger" title="Couldn't register this delivery user">
            {error.message}
          </Banner>
        )}
        <AuditNotice />
      </form>
    </Modal>
  );
}
