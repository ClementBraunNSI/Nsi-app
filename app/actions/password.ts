"use server";

import { createClient } from "@/utils/supabase/server";
import { getAuthContext } from "@/lib/auth";
import { checkNewPassword, clearTemporaryPasswordFlag, passwordUpdateError } from "@/lib/temporary-password";

export async function changeTemporaryPassword(
  password: string,
  confirm: string,
): Promise<{ error: string | null }> {
  const auth = await getAuthContext();
  if (!auth.user || !auth.mustChangePassword) return { error: "forbidden" };
  if (auth.role !== "student" || auth.hasPrivateLessons) return { error: "forbidden" };

  const checked = checkNewPassword(password, confirm);
  if ("error" in checked) return { error: checked.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: checked.password });
  if (error) return { error: passwordUpdateError(error) };

  if (!(await clearTemporaryPasswordFlag(auth.user.id))) return { error: "save_failed" };
  return { error: null };
}
