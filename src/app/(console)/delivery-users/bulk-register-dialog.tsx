"use client";

import { useId, useMemo, useState, useTransition } from "react";
import { AuditNotice } from "@/components/patterns/action-dialog";
import { Button } from "@/components/ui/button";
import { describedBy, Field, Textarea } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Banner } from "@/components/ui/surface";
import type { ApiError } from "@/lib/api/errors";
import { DELIVERY_VEHICLE_TYPES, type DeliveryBulkResult, type DeliveryVehicleType, LIMITS } from "@/lib/api/types";
import { bulkRegisterDeliveryUsers, type RegisterDeliveryInput } from "./actions";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called when at least one rider was created, so the list can refresh. */
  onRegistered: (result: DeliveryBulkResult) => void;
}

/** One parsed line: the rider to send plus the source line for error mapping. */
interface ParsedRow {
  line: number;
  input: RegisterDeliveryInput;
}

const VEHICLES = new Set<string>(DELIVERY_VEHICLE_TYPES);

/** `name, phone, email[, vehicle]` per line. Blank lines are ignored. */
function parse(text: string): { rows: ParsedRow[]; malformed: number[] } {
  const rows: ParsedRow[] = [];
  const malformed: number[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    if (!raw.trim()) return;
    const parts = raw.split(",").map((p) => p.trim());
    const [name, phone, email, vehicleRaw] = parts;
    if (!name || !phone || !email) {
      malformed.push(line);
      return;
    }
    const vehicle = (vehicleRaw ?? "").toUpperCase();
    const input: RegisterDeliveryInput = { name, phone_number: phone, email };
    if (vehicle) {
      if (!VEHICLES.has(vehicle)) {
        malformed.push(line);
        return;
      }
      input.vehicle_type = vehicle as DeliveryVehicleType;
    }
    rows.push({ line, input });
  });
  return { rows, malformed };
}

export function BulkRegisterDeliveryDialog(props: Props) {
  return props.open ? <BulkRegisterModal {...props} /> : null;
}

function BulkRegisterModal({ open, onClose, onRegistered }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [result, setResult] = useState<DeliveryBulkResult | null>(null);
  const [sent, setSent] = useState<ParsedRow[] | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();

  const { rows, malformed } = useMemo(() => parse(text), [text]);
  const tooMany = rows.length > LIMITS.deliveryBulkMax;
  const ready = rows.length > 0 && malformed.length === 0 && !tooMany;

  const parseHint =
    malformed.length > 0
      ? `Line${malformed.length > 1 ? "s" : ""} ${malformed.join(", ")} need name, phone and email (vehicle optional).`
      : rows.length > 0
        ? `${rows.length} rider${rows.length > 1 ? "s" : ""} ready.`
        : undefined;

  const submit = () => {
    if (!ready) return;
    setError(null);
    setResult(null);
    const toSend = rows;
    startTransition(async () => {
      const res = await bulkRegisterDeliveryUsers(toSend.map((r) => r.input));
      if (res.ok) {
        setResult(res.data);
        setSent(toSend);
        if (res.data.created_count > 0) onRegistered(res.data);
        // Keep the created rows out of the box so a second submit can't
        // re-send them; leave only what still needs attention.
        if (res.data.error_count === 0) setText("");
      } else {
        setError(res.error);
      }
    });
  };

  // Map an API error's array index back to the source line the operator typed.
  const lineOf = (index: number) => sent?.[index]?.line ?? index + 1;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={pending}
      size="lg"
      title="Bulk register delivery users"
      description="One rider per line: name, phone, email, and optionally a vehicle (bike, car, van or truck)."
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            {result ? "Done" : "Cancel"}
          </Button>
          <Button variant="primary" onClick={submit} loading={pending} disabled={!ready}>
            {rows.length > 0 ? `Register ${rows.length} delivery user${rows.length > 1 ? "s" : ""}` : "Register delivery users"}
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
        <Field
          id={id}
          label="Riders"
          hint="e.g. Ada Obi, +2348012345678, ada@example.com, BIKE"
          error={tooMany ? `That's more than ${LIMITS.deliveryBulkMax} at once. Split it into smaller batches.` : parseHint && malformed.length > 0 ? parseHint : undefined}
        >
          <Textarea
            id={id}
            data-autofocus
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"Ada Obi, +2348012345678, ada@example.com, BIKE\nEmeka Udo, 08099887766, emeka@example.com"}
            className="font-mono"
            {...describedBy(id, { hint: true, error: tooMany || malformed.length > 0 })}
          />
        </Field>

        {parseHint && malformed.length === 0 && !tooMany && (
          <p className="text-sm text-fg-muted">{parseHint}</p>
        )}

        {result && (
          <Banner
            tone={result.error_count === 0 ? "success" : result.created_count === 0 ? "danger" : "warning"}
            title={`${result.created_count} registered${result.error_count ? `, ${result.error_count} skipped` : ""}`}
          >
            {result.error_count > 0 && (
              <ul className="mt-1 flex flex-col gap-1">
                {result.errors.map((e) => (
                  <li key={e.index}>
                    Line {lineOf(e.index)}
                    {e.name ? ` (${e.name})` : ""}: {e.message}
                  </li>
                ))}
              </ul>
            )}
          </Banner>
        )}

        {error && (
          <Banner tone="danger" title="Couldn't register these delivery users">
            {error.message}
          </Banner>
        )}
        <AuditNotice />
      </form>
    </Modal>
  );
}
