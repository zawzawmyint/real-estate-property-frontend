"use server";
import { z } from "zod";
import { getStaffSession } from "@/lib/auth/server";
import { getSavedIds, getLinkStatus, getClientSession } from "./server";
import type { LinkStatus } from "./types";

export async function readSaveState(
  id: string,
  clientId: string,
): Promise<boolean | null> {
  if (
    !z.uuid().safeParse(id).success ||
    !z.string().min(1).safeParse(clientId).success
  )
    return null;
  try {
    if ((await getClientSession())?.id !== clientId) return null;
    return (await getSavedIds())?.has(id) ?? null;
  } catch {
    return null;
  }
}
export async function readLeadConnection(
  id: string,
): Promise<LinkStatus | null> {
  if (!z.uuid().safeParse(id).success) return null;
  try {
    if (!(await getStaffSession())) return null;
    return await getLinkStatus(id);
  } catch {
    return null;
  }
}
