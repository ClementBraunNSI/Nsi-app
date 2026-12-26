import Link from "@/components/Lien";
import { BookOpen, GraduationCap } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { GAME_NAME } from "@/app/foxtest/academy/meta";

const LINKS = [
  { href: "/", label: "Accueil", text: "Parcourir les parcours publics. Chaque exercice s'ouvre depuis sa fiche.", icon: BookOpen },
  { href: "/academie", label: GAME_NAME, text: "Guider le renard jusqu'à la poule, en Python.", icon: GraduationCap },
];

export function InvitePreview({ name }: { name: string }) {
  return (
    <div className="min-h-screen bg-[var(--bg)] p-4 md:p-8 text-[var(--fg)]">
      <div className="max-w-3xl mx-auto space-y-6">
        <PageHeader
          eyebrow="Aperçu invité"
          title={name}
          description="Les pages publiques du site sont ouvertes à la visite."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {LINKS.map((item) => (
            <Link key={item.href} href={item.href}>
              <Card className="h-full hover:border-[var(--accent)] transition-colors">
                <item.icon className="text-[var(--accent)] mb-3" size={20} />
                <p className="font-semibold">{item.label}</p>
                <p className="text-sm text-[var(--muted)] mt-1">{item.text}</p>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
