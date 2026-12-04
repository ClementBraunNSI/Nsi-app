import { useMemo, useState } from 'react';
import type { Exercise } from '../api';
import { renderMarkdown, renderStatement } from '../markdown';
import { IconBulb, IconNext } from '../icons';

/*
 * Énoncé d'un exercice, découpé comme dans l'éditeur du site (components/lab/ExerciseStatement.tsx) : l'énoncé avec
 * ses pense-bêtes à côté, les consignes ouvertes, l'indice et les exemples repliés, les indices à ouvrir un par un.
 */

function Html({ markdown, site, className }: { markdown: string; site: string; className?: string }) {
  const html = useMemo(() => renderMarkdown(markdown, site), [markdown, site]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function Fold({ title, hint = false, defaultOpen = false, markdown, site }: { title: string; hint?: boolean; defaultOpen?: boolean; markdown: string; site: string }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`fold${hint ? ' is-hint' : ''}`}>
      <button type="button" className="fold-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {hint ? <IconBulb size={16} /> : null}
        <span>{title}</span>
        <span className={`fold-chevron${open ? ' is-open' : ''}`} aria-hidden><IconNext size={16} /></span>
      </button>
      {open ? <Html className="fold-body" markdown={markdown} site={site} /> : null}
    </section>
  );
}

/** Indices révélés un par un, comme <Indices> sur le site (components/mdx/Indices.tsx) : le dernier donne le pseudo-code. */
function HintSteps({ hints, site }: { hints: string[]; site: string }) {
  const [shown, setShown] = useState(0);
  const count = hints.length;
  const nextLabel = shown === count - 1 ? 'Afficher le pseudo-code' : `Afficher l’indice ${shown + 1} sur ${count - 1}`;
  return (
    <section className="hints">
      {hints.slice(0, shown).map((hint, index) => (
        <div key={index} className={`hint-step${index === count - 1 ? ' is-pseudo' : ''}`}>
          <span className="hint-name">{index === count - 1 ? 'Pseudo-code' : `Indice ${index + 1}`}</span>
          <Html markdown={hint} site={site} />
        </div>
      ))}
      <div className="hint-bar">
        {shown < count ? (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setShown((value) => Math.min(value + 1, count))}>
            <IconBulb size={15} /> {nextLabel}
          </button>
        ) : (
          <span className="muted">Il reste à traduire le pseudo-code en Python.</span>
        )}
        {shown > 0 ? (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setShown(0)}>Masquer les indices</button>
        ) : null}
      </div>
    </section>
  );
}

export function Statement({ exercise, site }: { exercise: Exercise; site: string }) {
  const parts = exercise.statement;
  const legacy = useMemo(() => (parts ? '' : renderStatement(exercise.content, site)), [parts, exercise.content, site]);
  if (!parts) return <article className="statement" dangerouslySetInnerHTML={{ __html: legacy }} />;
  return (
    // La clé remet les replis et les indices à zéro d'un exercice à l'autre.
    <article className="statement" key={exercise.id}>
      <div className={parts.postIts?.length ? 'statement-layout has-postits' : 'statement-layout'}>
        <div className="statement-main">{parts.enonce ? <Html markdown={parts.enonce} site={site} /> : null}</div>
        {parts.postIts?.length ? (
          <aside className="postits">
            {parts.postIts.map((note, index) => <Html key={index} className="postit" markdown={note} site={site} />)}
          </aside>
        ) : null}
      </div>
      {parts.consignes ? <Fold title="Consignes" defaultOpen markdown={parts.consignes} site={site} /> : null}
      {parts.indice ? <Fold title={parts.indiceTitle || 'Indice'} hint markdown={parts.indice} site={site} /> : null}
      {parts.exemples ? <Fold title="Exemples" markdown={parts.exemples} site={site} /> : null}
      {parts.hints?.length ? <HintSteps hints={parts.hints} site={site} /> : null}
    </article>
  );
}
