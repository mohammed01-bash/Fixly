

begin;

create table if not exists public.categories (
    id          serial primary key,
    slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    titre       text not null check (char_length(titre) between 2 and 80),
    description text,
    icone       text,
    ordre       int  not null default 0
);

alter table public.categories enable row level security;

drop policy if exists "categories_lecture_publique" on public.categories;
create policy "categories_lecture_publique"
    on public.categories for select
    to anon, authenticated
    using (true);

revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;

insert into public.categories (slug, titre, description, icone, ordre) values
    ('developpement-web-mobile', 'Développement Web & Mobile', 'Sites vitrines, e-commerce, applications mobiles et API.',        'fa-code',          1),
    ('design-ui-ux',             'Design UI/UX',               'Maquettes, identité visuelle, prototypes et ergonomie.',          'fa-pen-ruler',     2),
    ('marketing-redaction',      'Marketing & Rédaction',      'Rédaction web, réseaux sociaux, SEO et campagnes publicitaires.', 'fa-bullhorn',      3),
    ('informatique-reseau',      'Informatique & Réseau',      'Dépannage PC, installation réseau, maintenance et sécurité.',     'fa-network-wired', 4),
    ('plomberie-chauffage',      'Plomberie & Chauffage',      'Fuites, sanitaires, chauffe-eau, chaudières et radiateurs.',      'fa-faucet',        5),
    ('electricite',              'Électricité',                'Installation, mise aux normes, pannes et éclairage.',             'fa-plug',          6),
    ('climatisation',            'Climatisation',              'Pose, entretien et recharge de climatiseurs.',                    'fa-snowflake',     7),
    ('mecanique',                'Mécanique',                  'Entretien et réparation automobile, diagnostic à domicile.',      'fa-car',           8),
    ('coaching-cours',           'Coaching & Cours',           'Cours particuliers, soutien scolaire, coaching sportif.',         'fa-book-open',     9),
    ('travaux-renovation',       'Travaux & Rénovation',       'Peinture, maçonnerie, carrelage et petits travaux.',              'fa-paint-roller', 10)
on conflict (slug) do nothing;

create table if not exists public.missions (
    id           uuid primary key default gen_random_uuid(),
    client_id    uuid not null references public.profils(id) on delete cascade,
    categorie_id int  references public.categories(id) on delete set null,
    titre        text not null check (char_length(titre) between 5 and 150),
    description  text not null check (char_length(description) between 10 and 3000),
    budget_min   numeric(12,2) check (budget_min is null or budget_min >= 0),
    budget_max   numeric(12,2) check (budget_max is null or budget_max >= 0),
    mode_travail text not null default 'sur_place' check (mode_travail in ('sur_place', 'a_distance')),
    wilaya       text,
    date_limite  date,
    statut       text not null default 'ouverte' check (statut in ('ouverte', 'en_cours', 'terminee', 'annulee')),
    created_at   timestamptz not null default now(),
    constraint missions_budget_coherent check (
        budget_min is null or budget_max is null or budget_max >= budget_min
    )
);

create index if not exists missions_client_id_idx    on public.missions (client_id);
create index if not exists missions_categorie_id_idx on public.missions (categorie_id);
create index if not exists missions_statut_idx       on public.missions (statut);

create table if not exists public.propositions (
    id              uuid primary key default gen_random_uuid(),
    mission_id      uuid not null references public.missions(id) on delete cascade,
    prestataire_id  uuid not null references public.profils(id) on delete cascade,
    montant_propose numeric(12,2) not null check (montant_propose > 0),
    delai_jours     int not null check (delai_jours > 0),
    message         text not null check (char_length(message) between 10 and 2000),
    statut          text not null default 'en_attente' check (statut in ('en_attente', 'acceptee', 'refusee')),
    created_at      timestamptz not null default now(),
    constraint propositions_unique_par_prestataire unique (mission_id, prestataire_id)
);

create index if not exists propositions_mission_id_idx     on public.propositions (mission_id);
create index if not exists propositions_prestataire_id_idx on public.propositions (prestataire_id);


create unique index if not exists propositions_une_acceptee_par_mission
    on public.propositions (mission_id) where statut = 'acceptee';

create or replace function public.est_client_de_mission(p_mission_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
    select exists (
        select 1 from public.missions m
        where m.id = p_mission_id and m.client_id = auth.uid()
    );
$$;

create or replace function public.est_prestataire_retenu(p_mission_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
    select exists (
        select 1 from public.propositions pr
        where pr.mission_id = p_mission_id
          and pr.prestataire_id = auth.uid()
          and pr.statut = 'acceptee'
    );
$$;

create or replace function public.peut_proposer_sur_mission(p_mission_id uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
    select exists (
        select 1
        from public.missions m
        join public.profils pf on pf.id = auth.uid()
        where m.id = p_mission_id
          and m.statut = 'ouverte'
          and m.client_id <> auth.uid()
          and pf.role = 'prestataire'
    );
$$;

revoke all on function public.est_client_de_mission(uuid)     from public;
revoke all on function public.est_prestataire_retenu(uuid)    from public;
revoke all on function public.peut_proposer_sur_mission(uuid) from public;
grant execute on function public.est_client_de_mission(uuid)     to anon, authenticated;
grant execute on function public.est_prestataire_retenu(uuid)    to anon, authenticated;
grant execute on function public.peut_proposer_sur_mission(uuid) to authenticated;

alter table public.missions enable row level security;

drop policy if exists "missions_lecture"       on public.missions;
drop policy if exists "missions_creation"      on public.missions;
drop policy if exists "missions_maj_client"    on public.missions;
drop policy if exists "missions_suppr_client"  on public.missions;

create policy "missions_lecture"
    on public.missions for select
    to anon, authenticated
    using (
        statut = 'ouverte'
        or client_id = auth.uid()
        or public.est_prestataire_retenu(id)
    );


create policy "missions_creation"
    on public.missions for insert
    to authenticated
    with check (client_id = auth.uid() and statut = 'ouverte');


create policy "missions_maj_client"
    on public.missions for update
    to authenticated
    using (client_id = auth.uid())
    with check (client_id = auth.uid());

create policy "missions_suppr_client"
    on public.missions for delete
    to authenticated
    using (client_id = auth.uid());

revoke all on public.missions from anon, authenticated;
grant select on public.missions to anon, authenticated;
grant insert, update, delete on public.missions to authenticated;

alter table public.propositions enable row level security;

drop policy if exists "propositions_lecture"          on public.propositions;
drop policy if exists "propositions_creation"         on public.propositions;
drop policy if exists "propositions_maj_client"       on public.propositions;
drop policy if exists "propositions_retrait_auteur"   on public.propositions;


create policy "propositions_lecture"
    on public.propositions for select
    to authenticated
    using (
        prestataire_id = auth.uid()
        or public.est_client_de_mission(mission_id)
    );

create policy "propositions_creation"
    on public.propositions for insert
    to authenticated
    with check (
        prestataire_id = auth.uid()
        and statut = 'en_attente'
        and public.peut_proposer_sur_mission(mission_id)
    );

create policy "propositions_maj_client"
    on public.propositions for update
    to authenticated
    using (public.est_client_de_mission(mission_id))
    with check (public.est_client_de_mission(mission_id));


create policy "propositions_retrait_auteur"
    on public.propositions for delete
    to authenticated
    using (prestataire_id = auth.uid() and statut = 'en_attente');

revoke all on public.propositions from anon, authenticated;
grant select, insert, delete on public.propositions to authenticated;
grant update (statut) on public.propositions to authenticated;

create or replace function public.handle_proposition_acceptee()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
    v_statut_mission text;
begin
    select statut into v_statut_mission
    from public.missions
    where id = new.mission_id
    for update;

    if v_statut_mission is distinct from 'ouverte' then
        raise exception 'La mission % n''est plus ouverte (statut : %).', new.mission_id, v_statut_mission
            using errcode = 'P0001';
    end if;

    update public.missions
       set statut = 'en_cours'
     where id = new.mission_id;

    update public.propositions
       set statut = 'refusee'
     where mission_id = new.mission_id
       and id <> new.id
       and statut = 'en_attente';

    return new;
end;
$$;

revoke all on function public.handle_proposition_acceptee() from public;

drop trigger if exists on_proposition_accepted on public.propositions;
create trigger on_proposition_accepted
    after update of statut on public.propositions
    for each row
    when (old.statut = 'en_attente' and new.statut = 'acceptee')
    execute function public.handle_proposition_acceptee();

commit;

notify pgrst, 'reload schema';
