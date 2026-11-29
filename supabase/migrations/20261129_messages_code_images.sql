-- Messagerie : en plus du texte, un message peut contenir du code (Python) ou une image (capture, photo).
-- Le code reste dans body. L'image est rangée dans le bucket privé message-images, sous le dossier de l'élève
-- de la conversation : <id élève>/<uuid>.<png|jpg|webp>. Seuls cet élève et l'enseignant la lisent,
-- l'affichage passe par des URL signées.

alter table public.messages add column if not exists kind text not null default 'text';
alter table public.messages add column if not exists attachment_path text;

alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text', 'code', 'image'));

-- Texte : 1 à 2000 caractères (inchangé). Code : jusqu'à 8000. Image : légende facultative de 500 au plus.
alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages add constraint messages_body_check check (
  case kind
    when 'text' then char_length(body) between 1 and 2000
    when 'code' then char_length(body) between 1 and 8000
    else char_length(body) <= 500
  end
);

-- Une image a toujours un chemin, les autres messages jamais. Le chemin est dans le dossier d'un des deux
-- participants (en pratique celui de l'élève), pour qu'un message ne puisse pas pointer vers le dossier d'un autre.
alter table public.messages drop constraint if exists messages_attachment_check;
alter table public.messages add constraint messages_attachment_check check (
  (kind = 'image') = (attachment_path is not null)
  and (
    attachment_path is null
    or (
      attachment_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
      and split_part(attachment_path, '/', 1) in (sender_id::text, recipient_id::text)
    )
  )
);

-- Le trigger protect_message_update (déjà en place) remet le contenu d'origine à chaque UPDATE : seul read_at change.
-- Il couvre aussi les deux nouvelles colonnes.
create or replace function private.protect_message_update()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  new.id := old.id;
  new.sender_id := old.sender_id;
  new.recipient_id := old.recipient_id;
  new.body := old.body;
  new.kind := old.kind;
  new.attachment_path := old.attachment_path;
  new.created_at := old.created_at;
  return new;
end;
$$;

-- Bucket privé : png, jpeg ou webp, 5 Mo au plus.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('message-images', 'message-images', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Lecture : l'élève lit son dossier, l'enseignant lit tout le bucket.
drop policy if exists message_images_select on storage.objects;
create policy message_images_select on storage.objects for select to authenticated using (
  bucket_id = 'message-images'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select private.is_elevated())
  )
);

-- Dépôt : l'élève dans son propre dossier, l'enseignant dans le dossier d'un élève. Nom au format attendu.
drop policy if exists message_images_insert on storage.objects;
create policy message_images_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'message-images'
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|webp)$'
  and (
    (
      (storage.foldername(name))[1] = (select auth.uid())::text
      and exists (
        select 1 from public.profiles me
        where me.id = (select auth.uid()) and me.role = 'student'
      )
    )
    or (
      (select private.is_elevated())
      and exists (
        select 1 from public.profiles p
        where p.id::text = (storage.foldername(name))[1] and p.role = 'student'
      )
    )
  )
);

-- Suppression : celui qui a déposé le fichier (nettoyage si l'envoi du message échoue), ou l'enseignant.
drop policy if exists message_images_delete on storage.objects;
create policy message_images_delete on storage.objects for delete to authenticated using (
  bucket_id = 'message-images'
  and (owner_id = (select auth.uid())::text or (select private.is_elevated()))
);
