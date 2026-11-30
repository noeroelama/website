"use server";

import { revalidatePath } from "next/cache";
import { getAuditContext, getPrincipal } from "@/server/context";
import { publicPageActions } from "@/server/wiring";

export async function saveWelcomeAction(input: unknown) {
  const result = await publicPageActions().saveWelcome(getPrincipal, getAuditContext)(input);
  if (result.ok) revalidatePath("/public-page");
  return result;
}
