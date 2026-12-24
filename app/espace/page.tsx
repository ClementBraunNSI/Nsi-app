import { redirect } from "next/navigation";
import { getStudentEspaceData } from "@/app/actions/espace";
import { getMyProgression } from "@/app/actions/progression";
import { ProgressionView } from "@/components/espace/progression/ProgressionView";
import { getAuthContext } from "@/lib/auth";
import { parisDayOf } from "@/lib/espace";
import { firstNameOf } from "@/lib/first-name";
import { saisonDe } from "@/lib/seasons";
import { createClient } from "@/utils/supabase/server";
import { InvitePreview } from "./InvitePreview";

export const metadata = { title: "Espace élève", robots: { index: false } };

/** Nombres des pastilles de la barre du site ; zéro si la base ne répond pas. */
async function pendingCount(name: "announcement_unread_count" | "challenge_pending_count") {
  const supabase = await createClient();
  const { data } = await supabase.rpc(name);
  return typeof data === "number" ? data : 0;
}

export default async function StudentDashboard({ searchParams }: { searchParams: Promise<{ saison?: string }> }) {
  const auth = await getAuthContext();
  if (auth.role === "invite") {
    return <InvitePreview name={auth.fullName || "Invité"} />;
  }
  const [{ saison }, data, progression, unread, challenge] = await Promise.all([
    searchParams,
    getStudentEspaceData(),
    getMyProgression(),
    pendingCount("announcement_unread_count"),
    pendingCount("challenge_pending_count"),
  ]);
  if (!data || !progression) redirect("/connexion?next=/espace");

  const now = new Date();
  return (
    <ProgressionView
      data={progression}
      firstName={firstNameOf(data.profile.full_name) ?? ""}
      progress={data.progress}
      badges={data.badges}
      achievements={data.achievements}
      unread={unread}
      challenge={challenge > 0}
      today={parisDayOf(now.toISOString())}
      saison={saisonDe(saison, now)}
    />
  );
}
