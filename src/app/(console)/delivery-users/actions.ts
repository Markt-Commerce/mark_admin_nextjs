"use server";

import type { ApiResult } from "@/lib/api/errors";
import type { DeliveryBulkResult, DeliveryUser, DeliveryVehicleType } from "@/lib/api/types";
import { adminMutate } from "@/lib/dal";

/**
 * Delivery-user actions. Riders never self-register: a staff member with
 * delivery.register creates the account here, and the rider then signs in
 * with phone + OTP. Each call hits one admin endpoint and returns the API's
 * response untouched; permission checks happen on the API.
 */

export interface RegisterDeliveryInput {
  name: string;
  phone_number: string;
  email: string;
  vehicle_type?: DeliveryVehicleType;
}

export async function registerDeliveryUser(input: RegisterDeliveryInput): Promise<ApiResult<DeliveryUser>> {
  return adminMutate<DeliveryUser>("/admin/delivery-users", { method: "POST", body: input });
}

export async function bulkRegisterDeliveryUsers(
  users: RegisterDeliveryInput[],
): Promise<ApiResult<DeliveryBulkResult>> {
  return adminMutate<DeliveryBulkResult>("/admin/delivery-users/bulk", { method: "POST", body: { users } });
}
