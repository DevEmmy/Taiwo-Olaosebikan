import "server-only";

import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/clients";

export type AdminContext = {
  db: NonNullable<Awaited<ReturnType<typeof createSessionClient>>>;
  userId: string;
  email: string | null;
};

/**
 * Returns the signed-in administrator, or null. Membership is checked against
 * `admin_users` through the database's `is_admin()` function, so a valid
 * Supabase session alone is not enough.
 */
export async function getAdmin(): Promise<AdminContext | null> {
  const db = await createSessionClient();
  if (!db) return null;
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const { data: isAdmin, error } = await db.rpc("is_admin");
  if (error || !isAdmin) return null;
  return { db, userId: user.id, email: user.email ?? null };
}

/** For admin pages: redirect to the login page unless an administrator. */
export async function requireAdminPage(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (admin) return admin;
  const db = await createSessionClient();
  const user = db ? (await db.auth.getUser()).data.user : null;
  redirect(user ? "/admin/login?error=unauthorized" : "/admin/login");
}

export class UnauthorizedError extends Error {
  constructor() {
    super("You need to be signed in as an administrator.");
  }
}

/** For server actions: throws unless an administrator. */
export async function requireAdminAction(): Promise<AdminContext> {
  const admin = await getAdmin();
  if (!admin) throw new UnauthorizedError();
  return admin;
}
