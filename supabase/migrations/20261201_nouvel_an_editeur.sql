-- New Year Advent of Code : l'élève écrit ses fonctions dans l'éditeur du site, plus de fichier de données.
-- « Vérifier » lance les exemples de l'énoncé (tests du jour), puis les fonctions de l'élève sur ses données
-- personnelles, tirées au moment de la vérification avec sa graine. Le code est enregistré à chaque vérification.

-- Tests tirés des exemples de l'énoncé (assert), lancés après le code de l'élève.
alter table public.nyaoc_days add column if not exists tests text not null default '' check (char_length(tests) <= 60000);

-- Code de départ du premier jour de chaque version : { premiere: texte, terminale: texte }.
alter table public.nyaoc_editions add column if not exists starter jsonb not null default '{}'::jsonb;

-- Données de l'élève (littéral Python du dictionnaire `d`), expression de contrôle et dernier code vérifié.
alter table public.nyaoc_inputs add column if not exists check_expr text;
alter table public.nyaoc_inputs add column if not exists code text check (char_length(code) <= 60000);
