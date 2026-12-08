

begin;

create temp table seed_comptes (
    id                uuid primary key,
    email             text not null,
    nom_complet       text not null,
    telephone         text not null,
    role              text not null,
    region            text not null,
    service_principal text,
    experience_annees int,
    tarif_horaire     numeric(10, 2),
    biographie        text,
    planning          jsonb
) on commit drop;

insert into seed_comptes values

('f1a00000-0000-4000-8000-000000000001', 'karim.ouali@fixly-demo.test',
 'Karim Ouali', '+213 555 10 20 01', 'prestataire', 'Tizi Ouzou',
 'Plomberie & Chauffage', 14, 1800,
 'Plombier-chauffagiste depuis 14 ans à Tizi Ouzou et environs. Recherche de fuites, remplacement de chauffe-eau et chaudières murales, rénovation de salles de bain. Intervention rapide, devis gratuit et travail garanti.',
 '{"Samedi - Mercredi": "08:00 - 17:00", "Jeudi": "08:00 - 12:00", "Vendredi": "Urgences uniquement"}'),

('f1a00000-0000-4000-8000-000000000002', 'yacine.belkacem@fixly-demo.test',
 'Yacine Belkacem', '+213 661 30 40 02', 'prestataire', 'Alger',
 'Développement Web & Mobile — Next.js', 7, 3500,
 'Développeur full-stack spécialisé Next.js, React et Node.js. J''accompagne PME et startups algériennes : sites vitrines rapides, e-commerce avec paiement CIB/Edahabia, tableaux de bord sur mesure. Code propre, livraison itérative et suivi après mise en ligne.',
 '{"Dimanche - Jeudi": "09:00 - 18:00", "Samedi": "Sur rendez-vous"}'),

('f1a00000-0000-4000-8000-000000000003', 'sofiane.haddad@fixly-demo.test',
 'Sofiane Haddad', '+213 770 50 60 03', 'prestataire', 'Béjaïa',
 'Électricité', 11, 1600,
 'Électricien du bâtiment agréé. Installation complète, mise aux normes de tableaux électriques, dépannage de pannes et éclairage LED intérieur/extérieur. Travail soigné et sécurisé, matériel de qualité.',
 '{"Samedi - Jeudi": "08:00 - 18:00"}'),

('f1a00000-0000-4000-8000-000000000004', 'mourad.ait-ahmed@fixly-demo.test',
 'Mourad Aït Ahmed', '+213 555 70 80 04', 'prestataire', 'Dellys',
 'Jardinage', 9, 1200,
 'Jardinier paysagiste à Dellys et sur la côte de Boumerdès. Taille d''oliviers et d''arbres fruitiers, création de jardins, pose de gazon et d''arrosage goutte-à-goutte. Entretien régulier sous contrat possible.',
 '{"Samedi - Jeudi": "07:00 - 15:00"}'),

('f1a00000-0000-4000-8000-000000000005', 'rachid.benali@fixly-demo.test',
 'Rachid Benali', '+213 662 90 10 05', 'prestataire', 'Oran',
 'Climatisation', 12, 2000,
 'Frigoriste et climaticien à Oran. Pose de climatiseurs split et gainables, entretien avant l''été, recharge de gaz et diagnostic de pannes toutes marques. Intervention en 24 h dans la wilaya.',
 '{"Samedi - Jeudi": "08:00 - 19:00", "Vendredi": "Urgences été"}'),

('f1a00000-0000-4000-8000-000000000006', 'nadia.cherif@fixly-demo.test',
 'Nadia Cherif', '+213 771 11 22 06', 'prestataire', 'Alger',
 'Chef Traiteur', 10, 2500,
 'Cheffe traiteur pour mariages, fiançailles, baptêmes et événements d''entreprise. Cuisine algérienne traditionnelle (chorba, rechta, tajines, gâteaux secs) et buffets modernes. Menus personnalisés de 20 à 400 couverts.',
 '{"Tous les jours": "Sur réservation"}'),

('f1a00000-0000-4000-8000-000000000007', 'amar.meziane@fixly-demo.test',
 'Amar Meziane', '+213 556 33 44 07', 'prestataire', 'Tizi Ouzou',
 'Menuiserie — Travaux & Rénovation', 18, 1700,
 'Menuisier ébéniste en Kabylie depuis 18 ans. Portes, fenêtres, placards et cuisines en bois massif ou MDF, sur mesure. Restauration de meubles anciens et pose soignée.',
 '{"Samedi - Mercredi": "08:00 - 17:00", "Jeudi": "08:00 - 13:00"}'),

('f1a00000-0000-4000-8000-000000000008', 'hichem.boudiaf@fixly-demo.test',
 'Hichem Boudiaf', '+213 663 55 66 08', 'prestataire', 'Blida',
 'Mécanique auto', 13, 1500,
 'Mécanicien automobile, diagnostic électronique à domicile sur Blida et Alger. Vidange, freinage, distribution, embrayage. Spécialiste Renault, Peugeot, Hyundai et Volkswagen. Pièces d''origine ou équivalentes, prix transparents.',
 '{"Samedi - Jeudi": "08:30 - 18:00"}'),

('f1a00000-0000-4000-8000-000000000009', 'lyes.saidi@fixly-demo.test',
 'Lyes Saïdi', '+213 772 77 88 09', 'prestataire', 'Béjaïa',
 'Peinture & Déco — Travaux & Rénovation', 8, 1400,
 'Peintre décorateur : peinture intérieure et extérieure, enduits décoratifs, staff et placo. Conseil couleurs et finitions haut de gamme. Chantiers propres et délais respectés.',
 '{"Samedi - Jeudi": "08:00 - 17:00"}'),

('f1a00000-0000-4000-8000-000000000010', 'walid.mansouri@fixly-demo.test',
 'Walid Mansouri', '+213 557 99 00 10', 'prestataire', 'Oran',
 'Réparation Smartphone — Informatique', 6, 1300,
 'Technicien en réparation de smartphones et tablettes : écrans, batteries, connecteurs de charge, désoxydation. iPhone, Samsung, Xiaomi, Oppo. Réparation en moins d''une heure pour la plupart des pannes, garantie 3 mois.',
 '{"Samedi - Jeudi": "10:00 - 20:00"}'),


('f1a00000-0000-4000-8000-000000000101', 'amina.larbi@fixly-demo.test',
 'Amina Larbi', '+213 660 12 34 11', 'client', 'Alger', null, null, null, null, null),
('f1a00000-0000-4000-8000-000000000102', 'samir.kaci@fixly-demo.test',
 'Samir Kaci', '+213 551 23 45 12', 'client', 'Tizi Ouzou', null, null, null, null, null),
('f1a00000-0000-4000-8000-000000000103', 'lynda.hamidi@fixly-demo.test',
 'Lynda Hamidi', '+213 773 34 56 13', 'client', 'Béjaïa', null, null, null, null, null),
('f1a00000-0000-4000-8000-000000000104', 'farid.bensalem@fixly-demo.test',
 'Farid Bensalem', '+213 664 45 67 14', 'client', 'Oran', null, null, null, null, null);

insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
)
select
    '00000000-0000-0000-0000-000000000000',
    s.id, 'authenticated', 'authenticated', s.email,
    extensions.crypt('Fixly2026!', extensions.gen_salt('bf')),
    now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_strip_nulls(jsonb_build_object(
        'nom_complet',       s.nom_complet,
        'telephone',         s.telephone,
        'role',              s.role,
        'region',            s.region,
        'service_principal', s.service_principal,
        'experience_annees', s.experience_annees::text,
        'tarif_horaire',     s.tarif_horaire::text
    )),
    now(), now(), '', '', '', ''
from seed_comptes s
on conflict do nothing;


insert into auth.identities (
    provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
    s.id::text, s.id,
    jsonb_build_object('sub', s.id::text, 'email', s.email,
                       'email_verified', true, 'phone_verified', false),
    'email', now(), now(), now()
from seed_comptes s
on conflict do nothing;

delete from public.services
where prestataire_id in (select id from seed_comptes);

insert into public.profils (
    id, nom_complet, telephone, role, region, service_principal,
    experience_annees, tarif_horaire, biographie, planning,
    avatar_url, cv_file_path, verified, created_at
)
select
    s.id, s.nom_complet, s.telephone, s.role, s.region, s.service_principal,
    s.experience_annees, s.tarif_horaire, s.biographie, s.planning,
    null, null, true,
    now() - (row_number() over (order by s.id)) * interval '9 days'
from seed_comptes s
on conflict (id) do update set
    nom_complet       = excluded.nom_complet,
    telephone         = excluded.telephone,
    role              = excluded.role,
    region            = excluded.region,
    service_principal = excluded.service_principal,
    experience_annees = excluded.experience_annees,
    tarif_horaire     = excluded.tarif_horaire,
    biographie        = excluded.biographie,
    planning          = excluded.planning,
    cv_file_path      = null,
    verified          = true;

insert into public.services (prestataire_id, titre, categorie, tarif_horaire) values
('f1a00000-0000-4000-8000-000000000001', 'Recherche et réparation de fuite',           'Plomberie & Chauffage',      1800),
('f1a00000-0000-4000-8000-000000000001', 'Installation de chauffe-eau / chaudière',    'Plomberie & Chauffage',      2200),
('f1a00000-0000-4000-8000-000000000002', 'Site vitrine Next.js clé en main',           'Développement Web & Mobile', 3500),
('f1a00000-0000-4000-8000-000000000002', 'Boutique e-commerce avec paiement en ligne', 'Développement Web & Mobile', 4000),
('f1a00000-0000-4000-8000-000000000003', 'Mise aux normes du tableau électrique',      'Électricité',                1600),
('f1a00000-0000-4000-8000-000000000004', 'Taille d''oliviers et entretien de jardin',  'Jardinage',                  1200),
('f1a00000-0000-4000-8000-000000000005', 'Pose et entretien de climatiseur split',     'Climatisation',              2000),
('f1a00000-0000-4000-8000-000000000006', 'Buffet traditionnel pour fêtes et mariages', 'Chef Traiteur',              2500),
('f1a00000-0000-4000-8000-000000000007', 'Cuisine et placards sur mesure en bois',     'Travaux & Rénovation',       1700),
('f1a00000-0000-4000-8000-000000000008', 'Diagnostic et entretien auto à domicile',    'Mécanique',                  1500),
('f1a00000-0000-4000-8000-000000000009', 'Peinture intérieure et enduits décoratifs',  'Travaux & Rénovation',       1400),
('f1a00000-0000-4000-8000-000000000010', 'Remplacement d''écran et de batterie',       'Informatique & Réseau',      1300);

insert into public.avis (client_id, prestataire_id, note, commentaire, created_at) values
('f1a00000-0000-4000-8000-000000000102', 'f1a00000-0000-4000-8000-000000000001', 5, 'Fuite sous l''évier trouvée et réparée en moins d''une heure. Ponctuel, propre et prix honnête.',                       now() - interval '20 days'),
('f1a00000-0000-4000-8000-000000000101', 'f1a00000-0000-4000-8000-000000000002', 5, 'Yacine a livré notre site Next.js en trois semaines, rapide et très bien référencé. Je recommande vivement.',      now() - interval '18 days'),
('f1a00000-0000-4000-8000-000000000103', 'f1a00000-0000-4000-8000-000000000003', 5, 'Tableau électrique refait aux normes, explications claires et chantier laissé impeccable.',                      now() - interval '15 days'),
('f1a00000-0000-4000-8000-000000000104', 'f1a00000-0000-4000-8000-000000000005', 4, 'Climatiseur posé le jour même en pleine canicule. Petit retard à l''arrivée mais travail parfait.',                now() - interval '12 days'),
('f1a00000-0000-4000-8000-000000000101', 'f1a00000-0000-4000-8000-000000000006', 5, 'Buffet de fiançailles exceptionnel, nos invités ont adoré la rechta et les gâteaux. Merci Nadia !',               now() - interval '10 days'),
('f1a00000-0000-4000-8000-000000000102', 'f1a00000-0000-4000-8000-000000000007', 5, 'Placards sur mesure magnifiques, bois de qualité et finitions soignées. Un vrai artisan.',                           now() - interval '8 days'),
('f1a00000-0000-4000-8000-000000000104', 'f1a00000-0000-4000-8000-000000000010', 5, 'Écran de mon Samsung changé en 40 minutes, comme neuf. Prix correct et garantie incluse.',                         now() - interval '6 days'),
('f1a00000-0000-4000-8000-000000000103', 'f1a00000-0000-4000-8000-000000000009', 4, 'Très beau rendu sur le salon et la chambre, bons conseils couleurs. Chantier propre.',                             now() - interval '4 days'),
('f1a00000-0000-4000-8000-000000000101', 'f1a00000-0000-4000-8000-000000000008', 4, 'Vidange et plaquettes changées devant chez moi à Blida, gain de temps énorme.',                                     now() - interval '3 days'),
('f1a00000-0000-4000-8000-000000000102', 'f1a00000-0000-4000-8000-000000000004', 5, 'Oliviers taillés dans les règles de l''art et jardin remis en état. Travailleur et sérieux.',                       now() - interval '2 days')
on conflict on constraint avis_un_par_client_et_pro do update set
    note        = excluded.note,
    commentaire = excluded.commentaire;

insert into public.missions (
    id, client_id, categorie_id, titre, description,
    budget_min, budget_max, mode_travail, wilaya, date_limite, statut, created_at
) values
('f1a00000-0000-4000-8000-000000000201', 'f1a00000-0000-4000-8000-000000000101',
 (select id from public.categories where slug = 'developpement-web-mobile'),
 'Site vitrine pour un cabinet dentaire à Alger',
 'Création d''un site vitrine moderne (5 pages) avec prise de rendez-vous en ligne, version arabe/français et bonne visibilité sur Google. Hébergement et nom de domaine à conseiller.',
 60000, 120000, 'a_distance', 'Alger', current_date + 30, 'ouverte', now() - interval '2 days'),

('f1a00000-0000-4000-8000-000000000202', 'f1a00000-0000-4000-8000-000000000102',
 (select id from public.categories where slug = 'plomberie-chauffage'),
 'Rénovation complète d''une salle de bain',
 'Remplacement de la baignoire par une douche à l''italienne, changement des sanitaires et de la tuyauterie d''un appartement F3 à Tizi Ouzou. Carrelage déjà acheté.',
 80000, 150000, 'sur_place', 'Tizi Ouzou', current_date + 21, 'ouverte', now() - interval '1 day'),

('f1a00000-0000-4000-8000-000000000203', 'f1a00000-0000-4000-8000-000000000104',
 (select id from public.categories where slug = 'climatisation'),
 'Installation de 3 climatiseurs avant l''été',
 'Pose de trois climatiseurs split 12 000 BTU (salon et deux chambres) dans une villa à Oran, appareils fournis. Besoin d''un devis incluant tuyauterie et support extérieur.',
 25000, 45000, 'sur_place', 'Oran', current_date + 14, 'ouverte', now() - interval '5 hours')
on conflict (id) do update set
    titre       = excluded.titre,
    description = excluded.description,
    budget_min  = excluded.budget_min,
    budget_max  = excluded.budget_max,
    date_limite = excluded.date_limite,
    statut      = 'ouverte';

do $$
begin
    raise notice 'Fixly seed OK : % pros, % clients, % services, % missions ouvertes, % avis',
        (select count(*) from public.profils where id::text like 'f1a00000-%' and role = 'prestataire'),
        (select count(*) from public.profils where id::text like 'f1a00000-%' and role = 'client'),
        (select count(*) from public.services where prestataire_id::text like 'f1a00000-%'),
        (select count(*) from public.missions where id::text like 'f1a00000-%' and statut = 'ouverte'),
        (select count(*) from public.avis where client_id::text like 'f1a00000-%');
end $$;

commit;

notify pgrst, 'reload schema';

select 'Mot de passe commun' as info, 'Fixly2026!'                     as valeur
union all select 'Prestataire (Plomberie, Tizi Ouzou)', 'karim.ouali@fixly-demo.test'
union all select 'Prestataire (Next.js, Alger)',        'yacine.belkacem@fixly-demo.test'
union all select 'Client (Alger)',                       'amina.larbi@fixly-demo.test';
