"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { EspaceAchievement, EspaceData } from "@/app/actions/espace";
import { AchievementMark } from "@/components/fox/AchievementMark";
import { SheetBadgeFox } from "@/components/fox/SheetBadgeFox";
import styles from "./Espace.module.css";

/** Fenêtre native : Échap, piège à focus et retour du focus sont ceux du navigateur. */
function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="espace-fenetre" onClose={onClose} onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}>
      <div className={styles.dialogTop}>
        <h2 id="espace-fenetre">{title}</h2>
        <button type="button" className={styles.close} aria-label="Fermer" onClick={() => dialog.current?.close()}>
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className={styles.dialogBody}>{children}</div>
    </dialog>
  );
}

/** Derniers badges, et les fenêtres qui montrent tous les badges et tous les succès. */
export function Rewards({ badges, achievements }: { badges: EspaceData["badges"]; achievements: EspaceAchievement[] }) {
  const [open, setOpen] = useState<"badges" | "succes" | null>(null);
  const earned = achievements.filter((achievement) => achievement.earned).length;
  return (
    <section aria-label="Badges et succès" className={styles.rewards}>
      {badges.length > 0 ? (
        <div className={styles.badges}>
          {badges.slice(0, 5).map((badge) => (
            <SheetBadgeFox key={badge.id} courseId={badge.course_id} title={badge.badge_name} size={52} />
          ))}
        </div>
      ) : null}
      <div className={styles.rewardLinks}>
        <button type="button" className={styles.link} aria-haspopup="dialog" onClick={() => setOpen("badges")}>
          Badges : {badges.length}
        </button>
        <button type="button" className={styles.link} aria-haspopup="dialog" onClick={() => setOpen("succes")}>
          Succès : {earned} sur {achievements.length}
        </button>
      </div>

      {open === "badges" ? (
        <Dialog title="Badges" onClose={() => setOpen(null)}>
          {badges.length === 0 ? (
            <p className={styles.empty}>Un badge est obtenu quand tous les exercices d&apos;une fiche sont validés.</p>
          ) : (
            <ul className={styles.badgeGrid}>
              {badges.map((badge) => (
                <li key={badge.id}>
                  <SheetBadgeFox courseId={badge.course_id} title={badge.badge_name} size={84} />
                  {badge.badge_name}
                </li>
              ))}
            </ul>
          )}
        </Dialog>
      ) : null}

      {open === "succes" ? (
        <Dialog title="Succès" onClose={() => setOpen(null)}>
          {achievements.length === 0 ? (
            <p className={styles.empty}>Un succès est obtenu quand une fiche est terminée.</p>
          ) : (
            <ul className={styles.achievements}>
              {achievements.map((achievement) => (
                <li key={achievement.id}>
                  <AchievementMark id={achievement.id} title={achievement.title} earned={achievement.earned} size={56} />
                  <div>
                    <b>{achievement.title}</b>
                    <p>{achievement.description}</p>
                    {achievement.earned ? null : <em>Pas encore obtenu</em>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Dialog>
      ) : null}
    </section>
  );
}
