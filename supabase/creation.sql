

do $$
begin
  perform cron.unschedule('nettoyage-rendez-vous-expires');
exception when others then
  null;
end $$;


drop trigger if exists on_auth_user_created on auth.users;
drop view if exists public.bilan_financier;
drop function if exists public.annuler_rendez_vous_expires() cascade;
drop function if exists public.trigger_set_timestamp() cascade;
drop function if exists public.enforce_rdv_rules() cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.delete_own_account() cascade;


drop table if exists
  public.avis,
  public.evaluations,
  public.messages,
  public.realisations,
  public.rendezvous,
  public.rendez_vous,
  public.services,
  public.disponibilites,
  public.documents_prestataires,
  public.contact_messages,
  public.profils
cascade;


drop policy if exists "Lecture publique avatars" on storage.objects;
drop policy if exists "Upload avatars" on storage.objects;
drop policy if exists "Update avatars" on storage.objects;
drop policy if exists "Lecture publique realisations" on storage.objects;
drop policy if exists "Upload realisations" on storage.objects;
drop policy if exists "Update realisations" on storage.objects;
drop policy if exists "Droits complets sur cv_bucket" on storage.objects;
drop policy if exists "Droits complets sur portfolio_bucket" on storage.objects;
drop policy if exists "Lecture publique des images du portfolio" on storage.objects;
drop policy if exists "avatars_select_proprietaire" on storage.objects;
drop policy if exists "avatars_insert_proprietaire" on storage.objects;
drop policy if exists "avatars_update_proprietaire" on storage.objects;
drop policy if exists "avatars_delete_proprietaire" on storage.objects;
drop policy if exists "realisations_select_proprietaire" on storage.objects;
drop policy if exists "realisations_insert_proprietaire" on storage.objects;
drop policy if exists "realisations_update_proprietaire" on storage.objects;
drop policy if exists "realisations_delete_proprietaire" on storage.objects;
drop policy if exists "cv_proprietaire_seulement" on storage.objects;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars',      'avatars',      true,  2097152,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('realisations', 'realisations', true,  5242880,
     array['image/jpeg', 'image/png', 'image/webp']),
  ('cv_bucket',    'cv_bucket',    false, 5242880,
     array['application/pdf',
           'application/msword',
           'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create table public.profils (
  id                uuid primary key references auth.users (id) on delete cascade,
  nom_complet       text not null check (char_length(nom_complet) between 1 and 100),
  telephone         text,
  role              text not null default 'client'
                      check (role in ('client', 'prestataire')),
  region            text,
  service_principal text,
  experience_annees integer check (experience_annees is null or experience_annees >= 0),
  tarif_horaire     numeric(10, 2) check (tarif_horaire is null or tarif_horaire >= 0),
  biographie        text check (biographie is null or char_length(biographie) <= 2000),
  planning          jsonb,
  avatar_url        text,
  cv_file_path      text,
  verified          boolean not null default false,
  created_at        timestamptz not null default now()
);


create table public.services (
  id             uuid primary key default gen_random_uuid(),
  prestataire_id uuid not null references public.profils (id) on delete cascade,
  titre          text not null,
  categorie      text not null,
  tarif_horaire  numeric(10, 2) check (tarif_horaire is null or tarif_horaire >= 0)
);


create table public.rendezvous (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references public.profils (id) on delete cascade,
  prestataire_id uuid not null references public.profils (id) on delete cascade,
  date_rdv       date not null,
  heure_rdv      text not null check (heure_rdv ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  adresse        text not null check (char_length(adresse) between 1 and 300),
  description    text check (description is null or char_length(description) <= 2000),
  statut         text not null default 'en_attente'
                   check (statut in ('en_attente', 'accepte', 'refuse', 'termine')),
  prix_final     numeric(12, 2) not null default 0 check (prix_final >= 0),
  created_at     timestamptz not null default now(),
  constraint rdv_parties_differentes check (client_id <> prestataire_id)
);

create table public.avis (
  id             uuid primary key default gen_random_uuid(),
  client_id      uuid not null references public.profils (id) on delete cascade,
  prestataire_id uuid not null references public.profils (id) on delete cascade,
  note           integer not null check (note between 1 and 5),
  commentaire    text check (commentaire is null or char_length(commentaire) <= 1000),
  created_at     timestamptz not null default now(),
  constraint avis_parties_differentes check (client_id <> prestataire_id),
  constraint avis_un_par_client_et_pro unique (client_id, prestataire_id)
);


create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  sender_id   uuid not null references public.profils (id) on delete cascade,
  receiver_id uuid not null references public.profils (id) on delete cascade,
  texte       text not null check (char_length(texte) between 1 and 2000),
  created_at  timestamptz not null default now(),
  constraint messages_parties_differentes check (sender_id <> receiver_id)
);


create table public.realisations (
  id         uuid primary key default gen_random_uuid(),
  profil_id  uuid not null references public.profils (id) on delete cascade,
  image_url  text not null,
  titre      text,
  created_at timestamptz not null default now()
);


create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  nom        text not null check (char_length(nom) between 1 and 100),
  prenom     text not null check (char_length(prenom) between 1 and 100),
  email      text not null check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  message    text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index idx_services_prestataire   on public.services (prestataire_id);
create index idx_rendezvous_client      on public.rendezvous (client_id);
create index idx_rendezvous_prestataire on public.rendezvous (prestataire_id);
create index idx_avis_prestataire       on public.avis (prestataire_id);
create index idx_messages_sender        on public.messages (sender_id, created_at desc);
create index idx_messages_receiver      on public.messages (receiver_id, created_at desc);
create index idx_realisations_profil    on public.realisations (profil_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text  := case when meta->>'role' = 'prestataire' then 'prestataire' else 'client' end;
begin
  insert into public.profils
    (id, nom_complet, telephone, role, region, service_principal, experience_annees, tarif_horaire)
  values (
    new.id,
    coalesce(
      nullif(trim(meta->>'nom_complet'), ''),
      nullif(trim(meta->>'full_name'), ''),
      nullif(trim(meta->>'name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Utilisateur'
    ),
    nullif(meta->>'telephone', ''),
    v_role,
    nullif(meta->>'region', ''),
    case when v_role = 'prestataire' then nullif(meta->>'service_principal', '') end,
    case when v_role = 'prestataire' and meta->>'experience_annees' ~ '^[0-9]+$'
         then (meta->>'experience_annees')::integer end,
    case when v_role = 'prestataire' and meta->>'tarif_horaire' ~ '^[0-9]+(\.[0-9]+)?$'
         then (meta->>'tarif_horaire')::numeric end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.enforce_rdv_rules()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin


  if uid is null then
    return new;
  end if;

  if new.client_id      <> old.client_id
     or new.prestataire_id <> old.prestataire_id
     or new.date_rdv       <> old.date_rdv
     or new.heure_rdv      <> old.heure_rdv
     or new.adresse        <> old.adresse
     or new.description is distinct from old.description then
    raise exception 'Seuls le statut et le prix final peuvent être modifiés';
  end if;

  if new.statut is distinct from old.statut then
    if uid = old.prestataire_id
       and old.statut = 'en_attente'
       and new.statut in ('accepte', 'refuse') then
      null;
    elsif uid = old.client_id
          and old.statut = 'accepte'
          and new.statut = 'termine' then
      null;
    else
      raise exception 'Transition de statut non autorisée (% -> %)', old.statut, new.statut;
    end if;
  end if;

  if new.prix_final is distinct from old.prix_final
     and not (uid = old.client_id and old.statut = 'accepte' and new.statut = 'termine') then
    raise exception 'Le prix final ne peut être renseigné que par le client, à la clôture';
  end if;

  return new;
end;
$$;

create trigger rdv_regles
before update on public.rendezvous
for each row execute function public.enforce_rdv_rules();

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Non authentifié';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_own_account() from public, anon;
grant  execute on function public.delete_own_account() to authenticated;

revoke insert, update, delete on public.profils from anon, authenticated;

grant update (
  nom_complet, telephone, role, region, service_principal,
  experience_annees, tarif_horaire, biographie, planning,
  avatar_url, cv_file_path
) on public.profils to authenticated;

alter table public.profils          enable row level security;
alter table public.services         enable row level security;
alter table public.rendezvous       enable row level security;
alter table public.avis             enable row level security;
alter table public.messages         enable row level security;
alter table public.realisations     enable row level security;
alter table public.contact_messages enable row level security;


create policy "profils_select_public" on public.profils
for select to anon, authenticated
using (true);

create policy "profils_update_own" on public.profils
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));


create policy "services_select_public" on public.services
for select to anon, authenticated
using (true);

create policy "services_insert_own" on public.services
for insert to authenticated
with check (prestataire_id = (select auth.uid()));

create policy "services_update_own" on public.services
for update to authenticated
using (prestataire_id = (select auth.uid()))
with check (prestataire_id = (select auth.uid()));

create policy "services_delete_own" on public.services
for delete to authenticated
using (prestataire_id = (select auth.uid()));

create policy "rdv_select_parties" on public.rendezvous
for select to authenticated
using (client_id = (select auth.uid()) or prestataire_id = (select auth.uid()));

create policy "rdv_insert_client" on public.rendezvous
for insert to authenticated
with check (
  client_id = (select auth.uid())
  and statut = 'en_attente'
  and prix_final = 0
  and exists (
    select 1 from public.profils p
    where p.id = rendezvous.prestataire_id and p.role = 'prestataire'
  )
);

create policy "rdv_update_parties" on public.rendezvous
for update to authenticated
using (client_id = (select auth.uid()) or prestataire_id = (select auth.uid()))
with check (client_id = (select auth.uid()) or prestataire_id = (select auth.uid()));


create policy "avis_select_public" on public.avis
for select to anon, authenticated
using (true);

create policy "avis_insert_apres_chantier" on public.avis
for insert to authenticated
with check (
  client_id = (select auth.uid())
  and exists (
    select 1 from public.rendezvous r
    where r.client_id      = avis.client_id
      and r.prestataire_id = avis.prestataire_id
      and r.statut         = 'termine'
  )
);


create policy "messages_select_own" on public.messages
for select to authenticated
using (sender_id = (select auth.uid()) or receiver_id = (select auth.uid()));

create policy "messages_insert_regles" on public.messages
for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1
    from public.profils s, public.profils r
    where s.id = messages.sender_id
      and r.id = messages.receiver_id
      and not (s.role = 'client' and r.role = 'client')
  )
);


create policy "realisations_select_public" on public.realisations
for select to anon, authenticated
using (true);

create policy "realisations_insert_own" on public.realisations
for insert to authenticated
with check (profil_id = (select auth.uid()));

create policy "realisations_delete_own" on public.realisations
for delete to authenticated
using (profil_id = (select auth.uid()));

create policy "contact_insert_public" on public.contact_messages
for insert to anon, authenticated
with check (true);

create policy "avatars_select_proprietaire" on storage.objects
for select to authenticated
using (bucket_id = 'avatars'
       and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_insert_proprietaire" on storage.objects
for insert to authenticated
with check (bucket_id = 'avatars'
            and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_update_proprietaire" on storage.objects
for update to authenticated
using (bucket_id = 'avatars'
       and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'avatars'
            and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars_delete_proprietaire" on storage.objects
for delete to authenticated
using (bucket_id = 'avatars'
       and (storage.foldername(name))[1] = (select auth.uid())::text);


create policy "realisations_select_proprietaire" on storage.objects
for select to authenticated
using (bucket_id = 'realisations'
       and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "realisations_insert_proprietaire" on storage.objects
for insert to authenticated
with check (bucket_id = 'realisations'
            and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "realisations_update_proprietaire" on storage.objects
for update to authenticated
using (bucket_id = 'realisations'
       and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'realisations'
            and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "realisations_delete_proprietaire" on storage.objects
for delete to authenticated
using (bucket_id = 'realisations'
       and (storage.foldername(name))[1] = (select auth.uid())::text);


create policy "cv_proprietaire_seulement" on storage.objects
for all to authenticated
using (bucket_id = 'cv_bucket'
       and name like ((select auth.uid())::text || '%'))
with check (bucket_id = 'cv_bucket'
            and name like ((select auth.uid())::text || '%'));

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when others then
  raise notice 'Realtime non activé pour messages : %', sqlerrm;
end $$;

insert into public.profils (id, nom_complet, role)
select
  u.id,
  coalesce(nullif(split_part(coalesce(u.email, ''), '@', 1), ''), 'Utilisateur'),
  'client'
from auth.users u
on conflict (id) do nothing;

notify pgrst, 'reload schema';
