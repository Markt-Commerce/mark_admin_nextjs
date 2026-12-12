"use server";

import type { ApiResult } from "@/lib/api/errors";
import type { AdminInvite } from "@/lib/api/types";
import { adminMutate } from "@/lib/dal";

/**
 * Admin-invite actions. Only a super admin (user.manage_staff) reaches these;
 * the API enforces it, the UI only hides the buttons. Each call hits one
 * endpoint and returns the API's response untouched.
 *
 * The invite's raw token lives only in the create and resend responses
 * (`accept_url`): it is stored hashed, so a listed invite has no link to copy.
 * Resend rotates the token and is the only way to get a fresh link later.
 */

const path = (id: number, action = "") => `/admin/invites/${id}${action}`;

export async function createInvite(input: { email: string; admin_role: string }): Promise<ApiResult<AdminInvite>> {
  return adminMutate<AdminInvite>("/admin/invites", { method: "POST", body: input });
}

export async function resendInvite(id: number): Promise<ApiResult<AdminInvite>> {
  return adminMutate<AdminInvite>(path(id, "/resend"), { method: "POST" });
}

export async function revokeInvite(id: number): Promise<ApiResult<AdminInvite>> {
  return adminMutate<AdminInvite>(path(id, "/revoke"), { method: "POST" });
}
