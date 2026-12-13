import type { Metadata } from "next";
import { ListPanel } from "@/components/patterns/layout";
import { NoPermission } from "@/components/shell/no-permission";
import { Avatar } from "@/components/ui/avatar";
import { Badge, DeliveryStatusPill } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FilterChips } from "@/components/ui/filter-chips";
import { SearchBox } from "@/components/ui/list-controls";
import { Pagination } from "@/components/ui/pagination";
import { type Column, DataTable } from "@/components/ui/table";
import { DELIVERY_STATUSES, type DeliveryUser, type Page } from "@/lib/api/types";
import { adminGet, getMe } from "@/lib/dal";
import { formatDate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { compact, oneOf, pageNumber, str } from "@/lib/search-params";
import { DELIVERY_STATUS, DELIVERY_VEHICLE_LABEL } from "@/lib/status";
import { RegisterControls } from "./register-controls";

export const metadata: Metadata = { title: "Delivery users" };

const PER_PAGE = 20;
const PATH = "/delivery-users";

function href(params: Record<string, string | undefined>) {
  const qs = new URLSearchParams(compact(params)).toString();
  return qs ? `${PATH}?${qs}` : PATH;
}

export default async function DeliveryUsersPage({ searchParams }: PageProps<"/delivery-users">) {
  const me = await getMe();
  if (!can(me, "delivery.view")) return <NoPermission what="delivery users" />;
  const canRegister = can(me, "delivery.register");

  const sp = await searchParams;
  const q = str(sp, "q");
  const status = oneOf(sp, "status", DELIVERY_STATUSES);
  const page = pageNumber(sp);
  const params = compact({ q, status });
  const filtered = Object.keys(params).length > 0;

  const result = await adminGet<Page<DeliveryUser>>("/admin/delivery-users", { ...params, page, per_page: PER_PAGE });

  return (
    <ListPanel
      title="Delivery users"
      actions={canRegister ? <RegisterControls /> : undefined}
      chips={
        <FilterChips
          label="Status"
          items={[
            { label: "All", href: href({ q }), active: !status },
            ...DELIVERY_STATUSES.map((s) => ({
              label: DELIVERY_STATUS[s].label,
              href: href({ q, status: s }),
              active: status === s,
              tone: DELIVERY_STATUS[s].tone,
            })),
          ]}
        />
      }
      search={<SearchBox pathname={PATH} params={params} label="Search delivery users" placeholder="Search by name, phone, email or ID" />}
    >
      <DataTable
        caption="Delivery users"
        columns={COLUMNS}
        rows={result.ok ? result.data.items : []}
        rowKey={(u) => u.id}
        minWidth="52rem"
        error={result.ok ? undefined : { message: result.error.message, action: <ButtonLink href={PATH}>Try again</ButtonLink> }}
        empty={
          result.ok && result.data.total_items > 0
            ? {
                title: "No delivery users on this page",
                description: "The list has fewer pages than this.",
                action: <ButtonLink href={href(params)}>Go to the first page</ButtonLink>,
              }
            : filtered
              ? {
                  title: "No delivery users match",
                  description: "Try a different search, or clear the filters.",
                  action: <ButtonLink href={PATH}>Clear search and filters</ButtonLink>,
                }
              : {
                  title: "No delivery users yet",
                  description: canRegister
                    ? "Register a rider to get started. They'll sign in with their phone number and a one-time code."
                    : "Riders appear here once a logistics admin registers them.",
                }
        }
      />
      {result.ok && (
        <Pagination
          pathname={PATH}
          params={params}
          page={result.data.page}
          perPage={result.data.per_page}
          totalItems={result.data.total_items}
          totalPages={result.data.total_pages}
          noun="delivery user"
        />
      )}
    </ListPanel>
  );
}

const COLUMNS: Column<DeliveryUser>[] = [
  {
    key: "name",
    header: "Rider",
    cell: (u) => (
      <span className="flex items-center gap-3">
        <Avatar src={u.profile_picture} name={u.name} size="sm" />
        <span className="truncate font-medium text-fg">{u.name}</span>
      </span>
    ),
  },
  {
    key: "phone",
    header: "Phone",
    className: "whitespace-nowrap",
    cell: (u) =>
      u.phone_number ? (
        <span className="flex items-center gap-0.5">
          <span>{u.phone_number}</span>
          <CopyButton value={u.phone_number} label="phone number" />
        </span>
      ) : (
        <Dash />
      ),
  },
  {
    key: "email",
    header: "Email",
    cell: (u) =>
      u.email ? (
        <span className="flex items-center gap-0.5">
          <span className="truncate">{u.email}</span>
          <CopyButton value={u.email} label="email address" />
        </span>
      ) : (
        <Dash />
      ),
  },
  {
    key: "vehicle",
    header: "Vehicle",
    cell: (u) => (u.vehicle_type ? <Badge tone="neutral">{DELIVERY_VEHICLE_LABEL[u.vehicle_type] ?? u.vehicle_type}</Badge> : <Dash />),
  },
  { key: "status", header: "Status", cell: (u) => <DeliveryStatusPill status={u.status} /> },
  {
    key: "created",
    header: "Registered",
    className: "whitespace-nowrap",
    cell: (u) => formatDate(u.created_at) ?? <Dash />,
  },
];

function Dash() {
  return (
    <span className="text-fg-muted" aria-label="Not set">
      —
    </span>
  );
}
