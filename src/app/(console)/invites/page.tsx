import type { Metadata } from "next";
import { ListPanel } from "@/components/patterns/layout";
import { NoPermission } from "@/components/shell/no-permission";
import { InviteStatusPill, RoleChip } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { FilterChips } from "@/components/ui/filter-chips";
import { Pagination } from "@/components/ui/pagination";
import { type Column, DataTable } from "@/components/ui/table";
import { ADMIN_INVITE_STATUSES, type AdminInvite, type Page } from "@/lib/api/types";
import { adminGet, getMe } from "@/lib/dal";
import { formatDate, formatDateTime } from "@/lib/format";
import { can } from "@/lib/permissions";
import { compact, oneOf, pageNumber } from "@/lib/search-params";
import { ADMIN_INVITE_STATUS, roleLabel } from "@/lib/status";
import { InviteControls } from "./invite-controls";
import { InviteRowActions } from "./invite-row-actions";

export const metadata: Metadata = { title: "Admin invites" };

const PER_PAGE = 20;
const PATH = "/invites";

function href(params: Record<string, string | undefined>) {
  const qs = new URLSearchParams(compact(params)).toString();
  return qs ? `${PATH}?${qs}` : PATH;
}

export default async function InvitesPage({ searchParams }: PageProps<"/invites">) {
  const me = await getMe();
  if (!can(me, "user.manage_staff")) return <NoPermission what="admin invites" />;

  const sp = await searchParams;
  const status = oneOf(sp, "status", ADMIN_INVITE_STATUSES);
  const page = pageNumber(sp);
  const params = compact({ status });
  const filtered = Object.keys(params).length > 0;

  const result = await adminGet<Page<AdminInvite>>("/admin/invites", { ...params, page, per_page: PER_PAGE });

  return (
    <ListPanel
      title="Admin invites"
      actions={<InviteControls />}
      chips={
        <FilterChips
          label="Invite status"
          items={[
            { label: "All", href: PATH, active: !status },
            ...ADMIN_INVITE_STATUSES.map((s) => ({
              label: ADMIN_INVITE_STATUS[s].label,
              href: href({ status: s }),
              active: status === s,
              tone: ADMIN_INVITE_STATUS[s].tone,
            })),
          ]}
        />
      }
    >
      <DataTable
        caption="Admin invites"
        columns={COLUMNS}
        rows={result.ok ? result.data.items : []}
        rowKey={(i) => i.id}
        stickyLastColumn
        minWidth="58rem"
        error={result.ok ? undefined : { message: result.error.message, action: <ButtonLink href={PATH}>Try again</ButtonLink> }}
        empty={
          result.ok && result.data.total_items > 0
            ? {
                title: "No invites on this page",
                description: "The list has fewer pages than this.",
                action: <ButtonLink href={href(params)}>Go to the first page</ButtonLink>,
              }
            : filtered
              ? {
                  title: "No invites match",
                  description: "Try a different status, or clear the filter.",
                  action: <ButtonLink href={PATH}>Clear filter</ButtonLink>,
                }
              : {
                  title: "No invites yet",
                  description: "Invite an admin to give someone access to the console. They set their own password when they accept.",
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
          noun="invite"
        />
      )}
    </ListPanel>
  );
}

const COLUMNS: Column<AdminInvite>[] = [
  {
    key: "email",
    header: "Email",
    cell: (i) => (
      <span className="flex items-center gap-0.5">
        <span className="truncate font-medium text-fg">{i.email}</span>
        <CopyButton value={i.email} label="email address" />
      </span>
    ),
  },
  {
    key: "role",
    header: "Role",
    cell: (i) => (
      <RoleChip tone={i.admin_role === "super_admin" ? "brand" : "info"}>{roleLabel(i.admin_role) ?? i.admin_role}</RoleChip>
    ),
  },
  { key: "status", header: "Status", cell: (i) => <InviteStatusPill status={i.status} /> },
  {
    key: "invited_by",
    header: "Invited by",
    cell: (i) => (i.invited_by_email ? <span className="truncate">{i.invited_by_email}</span> : <Dash />),
  },
  {
    key: "when",
    header: "Link expires",
    className: "whitespace-nowrap",
    cell: (i) =>
      i.status === "accepted" ? (
        <span className="text-fg-muted">Accepted {formatDate(i.accepted_at) ?? ""}</span>
      ) : (
        (formatDateTime(i.expires_at) ?? <Dash />)
      ),
  },
  {
    key: "actions",
    header: <span className="sr-only">Actions</span>,
    className: "text-right",
    cell: (i) => (
      <div className="flex justify-end">
        <InviteRowActions invite={i} />
      </div>
    ),
  },
];

function Dash() {
  return (
    <span className="text-fg-muted" aria-label="Not set">
      —
    </span>
  );
}
