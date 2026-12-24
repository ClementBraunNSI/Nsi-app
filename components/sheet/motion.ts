/**
 * Mouvements de la fiche d'exercices : ce qui change de place y glisse, avec un léger ressort.
 * Rien ne bouge si l'élève a demandé moins d'animations sur son appareil. Les animations CSS sont dans fiche-large.css.
 */

const SPRING =
  "linear(0, 0.046, 0.153, 0.289, 0.43, 0.562, 0.678, 0.775, 0.851, 0.91, 0.952, 0.982, 1.001, 1.012, 1.018, 1.02, 1.019, 1.017, 1.015, 1.012, 1.009, 1.007, 1.005, 1.003, 1.002, 1.001, 1, 1, 1)";

export function calm() {
  return typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Part des positions données et arrive à l'état normal de l'élément. `null` sans animation. */
export function glide(element: Element | null | undefined, frames: Keyframe[], duration: number, delay = 0): Animation | null {
  if (!element || calm()) return null;
  try {
    return element.animate(frames, { duration, delay, easing: SPRING, fill: "backwards" });
  } catch {
    // Navigateur qui ne connaît pas linear() : le changement se fait d'un coup.
    return null;
  }
}

/** Fait passer un bloc d'une hauteur à l'autre ; `from` vaut 0 pour un bloc qui se déplie. */
export function unfold(element: HTMLElement | null | undefined, from = 0) {
  if (!element) return;
  const height = element.offsetHeight;
  if (Math.abs(height - from) < 2) return;
  const start: Keyframe = from > 0
    ? { height: `${from}px`, minHeight: `${from}px` }
    : { height: 0, minHeight: 0, opacity: 0, marginBlock: 0, paddingBlock: 0 };
  const end: Keyframe = from > 0 ? { height: `${height}px`, minHeight: `${height}px` } : { height: `${height}px`, minHeight: 0, opacity: 1 };
  const animation = glide(element, [start, end], 420);
  if (!animation) return;
  element.style.overflow = "hidden";
  const restore = () => { element.style.overflow = ""; };
  animation.onfinish = restore;
  animation.oncancel = restore;
}

/** Garde un bloc visible dans la zone défilante de l'énoncé pendant qu'il se déplie, avec `after`, placé dessous. */
export function follow(element: HTMLElement | null | undefined, after?: HTMLElement | null) {
  const area = element?.closest<HTMLElement>(".fiche-sujet");
  if (!element || !area) return;
  const start = performance.now();
  const step = () => {
    const frame = area.getBoundingClientRect();
    const low = (after ?? element).getBoundingClientRect().bottom - frame.bottom + 20;
    const high = element.getBoundingClientRect().top - frame.top - 12;
    const gap = Math.min(low, high);
    if (gap > 0) area.scrollTop += gap;
    if (performance.now() - start < 460) requestAnimationFrame(step);
  };
  step();
}

/**
 * L'énoncé quitté s'efface pendant que le suivant entre : pas d'écran vide entre les deux.
 * La copie vit dans `host`, un élément laissé vide par React.
 */
export function fadeCopy(source: HTMLElement | null, host: HTMLElement | null, direction: number) {
  if (!source || !host || calm() || window.innerWidth < 768) return;
  const copy = source.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
  host.replaceChildren(copy);
  copy.scrollTop = source.scrollTop;
  const animation = copy.animate(
    [{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-direction * 24}px)` }],
    { duration: 90, easing: "ease-out", fill: "forwards" },
  );
  animation.onfinish = () => copy.remove();
}
