import Link from "@/components/Lien";
import { Plus } from "lucide-react";
import { mondayOf, mondayPlan } from "@/lib/admin-week";

const mondayLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

type Challenge = Parameters<typeof mondayPlan>[1][number];

/** Défis des prochains lundis, une ligne par classe : une case vide est un défi à créer. */
export function MondayGrid({ classes, challenges, now }: { classes: string[]; challenges: Challenge[]; now: Date }) {
  const plan = mondayPlan(classes, challenges, now);
  const thisMonday = mondayOf(undefined, now);
  return (
    <section className="admin-card" aria-labelledby="plan-mondays">
      <h2 id="plan-mondays" className="admin-card-h">
        Prochains lundis <small>une case vide = un défi à créer</small>
      </h2>
      {plan.rows.length ? (
        <div className="admin-mondays">
          <table className="admin-mgrid">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Classe</span>
                </th>
                {plan.mondays.map((day) => (
                  <th key={day} scope="col" className={day === thisMonday ? "is-now" : ""}>
                    {day === thisMonday ? "Cette semaine · " : ""}
                    {mondayLabel.format(new Date(`${day}T12:00:00Z`))}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plan.rows.map((row) => (
                <tr key={row.classe}>
                  <th scope="row">{row.classe}</th>
                  {row.slots.map((slot) => (
                    <td key={slot.monday}>
                      {slot.challenge ? (
                        <Link href={`/admin/defis/${slot.challenge.id}`} className={`admin-slot ${slot.challenge.open ? "is-open" : "is-planned"}`}>
                          <b>{slot.challenge.title}</b>
                          {slot.challenge.open ? "En cours" : Date.parse(`${slot.monday}T12:00:00Z`) < now.getTime() ? "Terminé" : "Programmé · 7 h 30"}
                        </Link>
                      ) : (
                        <Link href={`/admin/defis?nouveau=1&jour=${slot.monday}&classe=${encodeURIComponent(row.classe)}`} className="admin-slot is-missing">
                          <Plus size={14} aria-hidden /> Créer le défi
                        </Link>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="admin-muted">Pas de défi du lundi pour les cours particuliers.</p>
      )}
    </section>
  );
}
