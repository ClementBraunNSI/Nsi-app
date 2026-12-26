import type { Metadata } from "next";
import Link from "@/components/Lien";
import { Mail } from "lucide-react";
import ColleaguePanorama from "@/components/ColleaguePanorama";
import { COLLEAGUES } from "@/lib/colleagues";

export const metadata: Metadata = {
  title: "Autres cours NSI",
  description:
    "Sites de cours tenus par d'autres enseignants de SNT et de NSI en France, en complément de La tanière du code.",
  alternates: {
    canonical: "https://www.clementbraun.info/autres-cours-nsi",
  },
};

export default function AutresCoursNsiPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] pb-24 font-sans selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
      <section className="coll-hero mx-auto max-w-6xl px-4 sm:px-8">
        <div>
          <p className="coll-kicker">Autres cours NSI</p>
          <h1>
            Les terriers <span>des collègues</span>
          </h1>
        </div>
        <div>
          <p className="coll-hero-lead">
            Autour de la tanière vivent d'autres renards : des enseignants de SNT et de NSI qui publient leurs cours en
            France. Le sentier monte de la Seconde jusqu'au bac, et chaque terrier mène à un site.
          </p>
          <p className="coll-hero-note">
            {COLLEAGUES.length} terriers à visiter ·{" "}
            <Link href="/a-propos#contact" className="coll-hero-link">
              <Mail size={14} aria-hidden /> proposer le vôtre
            </Link>
          </p>
        </div>
      </section>
      <ColleaguePanorama />
    </div>
  );
}
