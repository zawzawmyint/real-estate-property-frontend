import "server-only";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "@/i18n/navigation";
import { getStaffSessionFromBackend } from "@/lib/api/server";

// React cache deduplicates within a render request; it does not share identities.
export const getStaffSession = cache(async () => {
  const cookieStore = await cookies();

  return getStaffSessionFromBackend(cookieStore.getAll());
});

export async function requireStaffSession() {
  const staff = await getStaffSession();

  if (!staff) return redirect({ href: "/login", locale: await getLocale() });

  return staff;
}
