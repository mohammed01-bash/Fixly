

begin;

alter table public.missions
    add column if not exists mode_paiement   text,
    add column if not exists statut_paiement text not null default 'en_attente';

alter table public.rendezvous
    add column if not exists mode_paiement   text,
    add column if not exists statut_paiement text not null default 'en_attente';

alter table public.missions   drop constraint if exists missions_mode_paiement_check;
alter table public.missions   drop constraint if exists missions_statut_paiement_check;
alter table public.rendezvous drop constraint if exists rendezvous_mode_paiement_check;
alter table public.rendezvous drop constraint if exists rendezvous_statut_paiement_check;

alter table public.missions
    add constraint missions_mode_paiement_check
        check (mode_paiement is null or mode_paiement in ('baridimob', 'cib', 'edahabia', 'especes', 'cheque')),
    add constraint missions_statut_paiement_check
        check (statut_paiement in ('en_attente', 'paye'));

alter table public.rendezvous
    add constraint rendezvous_mode_paiement_check
        check (mode_paiement is null or mode_paiement in ('baridimob', 'cib', 'edahabia', 'especes', 'cheque')),
    add constraint rendezvous_statut_paiement_check
        check (statut_paiement in ('en_attente', 'paye'));

create or replace function public.enforce_mission_cloture()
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


    if old.statut = 'terminee'
       and (new.statut          is distinct from old.statut
         or new.mode_paiement   is distinct from old.mode_paiement
         or new.statut_paiement is distinct from old.statut_paiement) then
        raise exception 'Cette mission est clôturée et ne peut plus être modifiée.'
            using errcode = 'P0001';
    end if;


    if new.statut = 'terminee' and old.statut is distinct from 'terminee' then
        if uid <> old.client_id then
            raise exception 'Seul le client propriétaire peut clôturer la mission.'
                using errcode = 'P0001';
        end if;
        if old.statut <> 'en_cours' then
            raise exception 'Seule une mission en cours peut être clôturée (statut actuel : %).', old.statut
                using errcode = 'P0001';
        end if;
        if new.mode_paiement is null or new.statut_paiement <> 'paye' then
            raise exception 'La clôture exige un mode de paiement et statut_paiement = ''paye''.'
                using errcode = 'P0001';
        end if;
        return new;
    end if;


    if new.mode_paiement   is distinct from old.mode_paiement
       or new.statut_paiement is distinct from old.statut_paiement then
        raise exception 'Le paiement ne peut être renseigné qu''à la clôture de la mission.'
            using errcode = 'P0001';
    end if;

    return new;
end;
$$;

revoke all on function public.enforce_mission_cloture() from public;

drop trigger if exists missions_cloture_regles on public.missions;
create trigger missions_cloture_regles
    before update on public.missions
    for each row execute function public.enforce_mission_cloture();

create or replace function public.enforce_rdv_paiement()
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

    if (new.mode_paiement   is distinct from old.mode_paiement
     or new.statut_paiement is distinct from old.statut_paiement)
       and not (uid = old.client_id and old.statut = 'accepte' and new.statut = 'termine') then
        raise exception 'Le paiement ne peut être renseigné que par le client, à la clôture.'
            using errcode = 'P0001';
    end if;

    return new;
end;
$$;

revoke all on function public.enforce_rdv_paiement() from public;

drop trigger if exists rdv_paiement_regles on public.rendezvous;
create trigger rdv_paiement_regles
    before update on public.rendezvous
    for each row execute function public.enforce_rdv_paiement();

drop policy if exists "avis_insert_apres_chantier" on public.avis;
create policy "avis_insert_apres_chantier" on public.avis
for insert to authenticated
with check (
    client_id = (select auth.uid())
    and (
        exists (
            select 1 from public.rendezvous r
            where r.client_id      = avis.client_id
              and r.prestataire_id = avis.prestataire_id
              and r.statut         = 'termine'
        )
        or exists (
            select 1
            from public.missions m
            join public.propositions pr on pr.mission_id = m.id
            where m.client_id       = avis.client_id
              and m.statut          = 'terminee'
              and pr.prestataire_id = avis.prestataire_id
              and pr.statut         = 'acceptee'
        )
    )
);

commit;

notify pgrst, 'reload schema';
