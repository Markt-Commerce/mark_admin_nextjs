"use server";

import { apiRequest } from "@/lib/api/server";
import type { ApiResult } from "@/lib/api/errors";
import type { AdminInviteAcceptResult } from "@/lib/api/types";

/**
 * Accept an admin invite. Public: the single-use token in the link is the
 * only credential, so this never goes through the authenticated DAL. The new
 * admin then signs in normally; nothing here creates a session.
 */
export async function acceptInvite(input: {
  token: string;
  password?: string;
  username?: string;
}): Promise<ApiResult<AdminInviteAcceptResult>> {
  const body: Record<string, string> = { token: input.token };
  if (input.password) body.password = input.password;
  if (input.username) body.username = input.username;
  return apiRequest<AdminInviteAcceptResult>("/admin/invites/accept", { method: "POST", body });
}
