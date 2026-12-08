import { supabase, getMeta, colonnesProfil, getSessionCached, normaliserTexte, lieuCorrespond, ajouterVillesRecherche, REGION_PAR_DEFAUT } from './app.js';


const SLUG_VERS_META = {
    'developpement-web-mobile': 'développeur',
    'design-ui-ux': 'design',
    'marketing-redaction': 'marketing',
    'informatique-reseau': 'informatique',
    'plomberie-chauffage': 'plomberie',
    'electricite': 'électricien',
    'climatisation': 'climatisation',
    'mecanique': 'mécanique',
    'coaching-cours': 'cours particuliers',
    'travaux-renovation': 'peinture'
};

let categoriesPromise = null;

function chargerCategories() {
    if (!categoriesPromise) {
        categoriesPromise = supabase
            .from('categories')
            .select('id, slug, titre, description, icone, ordre')
            .order('ordre', { ascending: true })
            .then(({ data, error }) => {
                if (error) throw error;
                return data || [];
            })
            .catch(err => { categoriesPromise = null; throw err; });
    }
    return categoriesPromise;
}
window.getCategories = chargerCategories;

function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function metaCategorie(cat) {
    const meta = getMeta(SLUG_VERS_META[cat.slug] || cat.titre);
    return { icon: cat.icone || meta.icon, photo: meta.photo };
}

function normaliser(txt) {
    return String(txt || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function radicauxCategorie(cat) {
    return normaliser(cat.titre)
        .split(/[^a-z0-9]+/)
        .filter(m => m.length >= 4)
        .map(m => m.slice(0, 5));
}

function proCorrespond(p, radicaux) {
    const textes = [p.service_principal, ...(p.services || []).flatMap(s => [s.categorie, s.titre])]
        .filter(Boolean)
        .map(normaliser);
    return textes.some(t => radicaux.some(r => t.includes(r)));
}

function carteCategorieHTML(cat, extraStyle = '') {
    const meta = metaCategorie(cat);
    return `
        <div class="service-card" style="${extraStyle}" onclick="window.openCategory(${Number(cat.id)})">
            <div class="svc-bg" style="background-image:url('${meta.photo}');"></div>
            <div class="svc-overlay"></div>
            <div class="service-card-content">
                <div class="svc-icon"><i class="fas ${esc(meta.icon)}"></i></div>
                <h3>${esc(cat.titre)}</h3>
                <p>${esc(cat.description || 'Découvrez nos spécialistes disponibles immédiatement.')}</p>
                <div class="svc-meta">
                    <span class="svc-count">Voir les pros & missions</span>
                    <div class="svc-arrow"><i class="fas fa-arrow-right"></i></div>
                </div>
            </div>
        </div>
    `;
}

const BOUTON_RETOUR = (libelle) => `
    <button class="mb-6 px-4 py-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 rounded-xl font-semibold text-sm transition-all shadow-sm" onclick="document.getElementById('servicePage').classList.remove('open'); document.body.style.overflow='auto';">
        <i class="fas fa-arrow-left mr-2"></i> ${libelle}
    </button>`;

window.showAllCategories = async function() {
    const page = document.getElementById('servicePage');
    if (!page) return;

    page.innerHTML = `
        <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
            ${BOUTON_RETOUR("Retour à l'accueil")}
            <h1 class="text-3xl font-black text-gray-900 mb-2">Toutes les spécialités</h1>
            <p class="text-gray-500 mb-8">Chargement des services...</p>
            <div class="text-center py-12 text-gray-400">
                <i class="fas fa-spinner animate-spin text-3xl mb-3 text-[#14C0BB]"></i>
            </div>
        </div>
    `;
    page.classList.add('open');
    document.body.style.overflow = 'hidden';

    try {
        const categories = await chargerCategories();

        page.innerHTML = `
            <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
                ${BOUTON_RETOUR("Retour à l'accueil")}
                <h1 class="text-3xl font-black text-gray-900 mb-2">Toutes les spécialités (<span class="text-[#14C0BB]">${categories.length}</span>)</h1>
                <p class="text-gray-500 mb-8">Sélectionnez une catégorie pour découvrir nos professionnels et les missions ouvertes.</p>

                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    ${categories.map((cat, i) => carteCategorieHTML(cat,
                        `opacity:0; transform:translateY(15px); animation: fadeInUpCat 0.4s ease ${i * 0.03}s forwards; cursor: pointer; min-width: auto;`
                    )).join('')}
                </div>
            </div>
            <style>
                @keyframes fadeInUpCat { to { opacity: 1; transform: translateY(0); } }
            </style>
        `;
    } catch (err) {
        console.error("Erreur d'affichage des catégories :", err.message);
        window.showToast("Impossible de charger les catégories.");
        page.classList.remove('open');
        document.body.style.overflow = 'auto';
    }
};

export function initAutoScroll() {
    const track = document.getElementById('servicesGrid');
    if (!track || track.dataset.autoScroll) return;
    track.dataset.autoScroll = '1';

    let paused = false;
    let visible = false;
    let frame = 0;
    const speed = 1;

    track.addEventListener('mouseenter', () => { paused = true; });
    track.addEventListener('mouseleave', () => { paused = false; });

    function scroll() {
        frame = 0;
        if (!visible) return;
        if (!paused) {
            const max = track.scrollWidth - track.clientWidth - 10;
            if (track.scrollLeft + speed >= max) track.scrollLeft = 0;
            else track.scrollLeft += speed;
        }
        frame = requestAnimationFrame(scroll);
    }

    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !frame) frame = requestAnimationFrame(scroll);
    }).observe(track);
}

window.renderServices = async function() {
    const track = document.getElementById('servicesGrid');
    if (!track) return;

    try {
        const categories = await chargerCategories();

        if (categories.length === 0) {
            track.innerHTML = `<div class="text-sm text-gray-400 p-6">Aucune catégorie disponible.</div>`;
            return;
        }

        const toutes = [...categories, ...categories, ...categories];
        track.innerHTML = toutes.map(cat => carteCategorieHTML(cat)).join('');

        initAutoScroll();
    } catch (err) {
        console.error("Erreur Supabase Catégories :", err.message);
        track.innerHTML = `<div class="text-sm text-gray-400 p-6">Impossible de charger les catégories.</div>`;
    }
};

function carteProHTML(p) {
    const mainService = p.services && p.services[0] ? p.services[0] : null;
    const metierAffichage = p.service_principal || (mainService ? mainService.titre : 'Artisan Spécialisé');
    const tarifHoraire = p.tarif_horaire || (mainService ? mainService.tarif_horaire : 0);
    const tarifText = tarifHoraire > 0 ? `${tarifHoraire} DZD/h` : 'Sur devis';

    return `
        <div class="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4" onclick="window.openProProfile('${p.id}')">
            <div class="flex items-center gap-4">
                <div class="w-14 h-14 rounded-full overflow-hidden bg-gray-100 border flex-shrink-0 flex items-center justify-center">
                    ${p.avatar_url
                        ? `<img loading="lazy" decoding="async" src="${esc(p.avatar_url)}" class="w-full h-full object-cover">`
                        : `<i class="fas fa-user text-gray-300 text-xl"></i>`}
                </div>
                <div>
                    <h3 class="font-bold text-gray-950 text-base mb-0.5">${esc(p.nom_complet)} ${p.verified ? '<i class="fas fa-circle-check text-[#14C0BB] text-xs" title="Profil vérifié"></i>' : ''}</h3>
                    <p class="text-xs text-gray-400 font-medium">${esc(metierAffichage)}</p>
                </div>
            </div>
            <div class="flex items-center justify-between text-xs border-t border-gray-50 pt-3 mt-1">
                <span class="text-gray-400"><i class="fas fa-location-dot mr-1 text-[#14C0BB]"></i>${esc(p.region || 'Tizi Ouzou')}</span>
                <span class="font-bold text-gray-900">${tarifText}</span>
            </div>
        </div>
    `;
}

window.openCategory = async function(categorieId) {
    const page = document.getElementById('servicePage');
    if (!page) return;

    page.innerHTML = `
        <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
            <div class="text-center py-12"><i class="fas fa-spinner animate-spin text-3xl text-[#14C0BB]"></i></div>
        </div>
    `;
    page.classList.add('open');
    document.body.style.overflow = 'hidden';

    try {
        const categories = await chargerCategories();
        const cat = categories.find(c => c.id === Number(categorieId));
        if (!cat) throw new Error('Catégorie introuvable');

        const { data: { session } } = await getSessionCached();

        const [prosRes, missionsRes] = await Promise.all([
            supabase
                .from('profils')
                .select(colonnesProfil(session, 'services(*)'))
                .eq('role', 'prestataire'),
            supabase
                .from('missions')
                .select('id, client_id, titre, description, budget_min, budget_max, mode_travail, wilaya, date_limite, statut, created_at, categorie_id, categories(id, titre, icone), client:profils!missions_client_id_fkey(id, nom_complet, avatar_url, verified)')
                .eq('statut', 'ouverte')
                .eq('categorie_id', cat.id)
                .order('created_at', { ascending: false })
        ]);

        if (prosRes.error) throw prosRes.error;
        if (missionsRes.error) console.error("Erreur missions de la catégorie :", missionsRes.error.message);

        const radicaux = radicauxCategorie(cat);
        const pros = (prosRes.data || []).filter(p => proCorrespond(p, radicaux));
        const missions = missionsRes.data || [];
        const userId = session?.user?.id || null;

        const prosHTML = pros.length > 0
            ? pros.map(carteProHTML).join('')
            : `<div class="col-span-full py-10 text-center text-gray-400 font-medium bg-white rounded-2xl border border-dashed border-gray-200">
                   <i class="fas fa-user-slash text-3xl block mb-2 text-gray-200"></i> Aucun prestataire inscrit dans cette catégorie pour le moment.
               </div>`;

        const missionsHTML = missions.length > 0
            ? missions.map(m => window.missionCardHTML ? window.missionCardHTML(m, userId) : `
                <div class="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                    <h3 class="font-bold text-gray-900">${esc(m.titre)}</h3>
                </div>`).join('')
            : `<div class="col-span-full py-10 text-center text-gray-400 font-medium bg-white rounded-2xl border border-dashed border-gray-200">
                   <i class="fas fa-clipboard-list text-3xl block mb-2 text-gray-200"></i> Aucune mission ouverte dans cette catégorie.
               </div>`;

        page.innerHTML = `
            <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
                ${BOUTON_RETOUR('Retour')}
                <div class="flex items-center gap-4 mb-2">
                    <div class="w-12 h-12 rounded-2xl bg-teal-50 text-[#14C0BB] flex items-center justify-center text-xl"><i class="fas ${esc(metaCategorie(cat).icon)}"></i></div>
                    <h1 class="text-2xl md:text-3xl font-black text-gray-950">${esc(cat.titre)}</h1>
                </div>
                <p class="text-sm text-gray-500 mb-10">${esc(cat.description || '')}</p>

                <div class="flex items-center justify-between mb-4">
                    <h2 class="text-xl font-bold text-gray-900">Prestataires (<span class="text-[#14C0BB]">${pros.length}</span>)</h2>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-14">
                    ${prosHTML}
                </div>

                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <h2 class="text-xl font-bold text-gray-900">Missions ouvertes (<span class="text-[#14C0BB]">${missions.length}</span>)</h2>
                    <button class="btn-primary text-sm flex items-center gap-2" style="padding:10px 18px;" onclick="window.openCreateMissionModal(${Number(cat.id)})">
                        <i class="fas fa-plus"></i> <span>Publier une mission</span>
                    </button>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    ${missionsHTML}
                </div>
            </div>
        `;
    } catch (err) {
        console.error("Erreur d'affichage de la catégorie :", err.message);
        window.showToast("Impossible d'afficher cette catégorie.");
        page.classList.remove('open');
        document.body.style.overflow = 'auto';
    }
};

window.setSearch = function(categoryName) {
    const input = document.getElementById('searchInput');
    if (input) input.value = categoryName;
    window.handleSearch();
};

function motsCles(requete) {
    return normaliserTexte(requete).split(' ').filter(Boolean);
}

function texteCorrespond(mots, ...textes) {
    if (mots.length === 0) return true;
    const corpus = textes.filter(Boolean).map(normaliserTexte).join(' ');
    return mots.every(m => corpus.includes(m));
}

function proCorrespondRecherche(p, mots, lieu) {
    const okMot = texteCorrespond(mots,
        p.nom_complet, p.service_principal, p.biographie,
        ...(p.services || []).flatMap(s => [s.titre, s.categorie]));
    return okMot && lieuCorrespond(lieu, p.region || REGION_PAR_DEFAUT);
}

function missionCorrespondRecherche(m, mots, lieu) {
    const okMot = texteCorrespond(mots, m.titre, m.description, m.categories?.titre);
    return okMot && lieuCorrespond(lieu, m.wilaya);
}

function elementsRecherche() {
    return {
        input: document.getElementById('searchInput'),
        select: document.getElementById('searchLocation')
    };
}

window.resetSearchFilters = function() {
    const { input, select } = elementsRecherche();
    if (input) input.value = '';
    if (select) select.value = '';
    const page = document.getElementById('servicePage');
    page?.classList.remove('open');
    document.body.style.overflow = 'auto';
    input?.focus({ preventScroll: true });
};

const ETAT_VIDE = (message) => `
    <div class="search-empty">
        <i class="fas fa-magnifying-glass-location"></i>
        <h3 class="text-lg font-bold text-gray-900 mb-1">Aucun résultat</h3>
        <p>${message}</p>
        <button class="btn-secondary text-sm" onclick="window.resetSearchFilters()">
            <i class="fas fa-rotate-left mr-2"></i> Réinitialiser les filtres
        </button>
    </div>`;

function defilerVersResultats(page) {
    requestAnimationFrame(() => {
        const cible = page.querySelector('#searchResults');
        if (!cible) return;
        page.scrollTo({ top: Math.max(0, cible.offsetTop - 24), behavior: 'smooth' });
    });
}

let rechercheEnCours = 0;
window.handleSearch = async function(options = {}) {
    const { input, select } = elementsRecherche();
    const searchVal = input ? input.value.trim() : '';
    const lieu = select ? select.value.trim() : '';
    const page = document.getElementById('servicePage');
    if (!page) return;

    if (!searchVal && !lieu) {
        if (options.depuisLieu && page.classList.contains('open')) window.resetSearchFilters();
        else if (!options.depuisLieu) {
            window.showToast?.('Saisissez un service ou choisissez une wilaya.');
            input?.focus();
        }
        return;
    }

    const jeton = ++rechercheEnCours;
    page.innerHTML = `
        <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
            <div class="text-center py-12">
                <i class="fas fa-spinner animate-spin text-3xl text-[#14C0BB]"></i>
            </div>
        </div>
    `;
    page.scrollTop = 0;
    page.classList.add('open');
    document.body.style.overflow = 'hidden';

    try {
        const { data: { session } } = await getSessionCached();
        const [prosRes, missionsRes, categories] = await Promise.all([
            supabase
                .from('profils')
                .select(colonnesProfil(session, 'services(*)'))
                .eq('role', 'prestataire'),
            supabase
                .from('missions')
                .select('id, client_id, titre, description, budget_min, budget_max, mode_travail, wilaya, date_limite, statut, created_at, categorie_id, categories(id, titre, icone), client:profils!missions_client_id_fkey(id, nom_complet, avatar_url, verified)')
                .eq('statut', 'ouverte')
                .order('created_at', { ascending: false }),
            chargerCategories().catch(() => [])
        ]);

        if (prosRes.error) throw prosRes.error;
        if (missionsRes.error) console.error('Erreur missions (recherche) :', missionsRes.error.message);
        if (jeton !== rechercheEnCours) return;

        const profils = prosRes.data || [];
        const toutesMissions = missionsRes.data || [];
        ajouterVillesRecherche([...profils.map(p => p.region), ...toutesMissions.map(m => m.wilaya)]);

        const mots = motsCles(searchVal);
        const pros = profils.filter(p => proCorrespondRecherche(p, mots, lieu));
        const missions = toutesMissions.filter(m => missionCorrespondRecherche(m, mots, lieu));
        const cats = mots.length > 0
            ? categories.filter(c => texteCorrespond(mots, c.titre, c.description))
            : [];

        const userId = session?.user?.id || null;
        const total = pros.length + missions.length + cats.length;

        const titre = searchVal && lieu
            ? `« ${esc(searchVal)} » à <span class="text-[#14C0BB]">${esc(lieu)}</span>`
            : searchVal
                ? `« ${esc(searchVal)} » <span class="text-gray-400 font-semibold text-lg">— toutes les wilayas</span>`
                : `Tout à <span class="text-[#14C0BB]">${esc(lieu)}</span>`;

        const sousTitre = total > 0
            ? `${pros.length} prestataire${pros.length > 1 ? 's' : ''} · ${missions.length} mission${missions.length > 1 ? 's' : ''} ouverte${missions.length > 1 ? 's' : ''}${cats.length ? ` · ${cats.length} catégorie${cats.length > 1 ? 's' : ''}` : ''}`
            : '';

        const sectionCats = cats.length > 0 ? `
            <h2 class="text-xl font-bold text-gray-900 mb-4">Catégories (<span class="text-[#14C0BB]">${cats.length}</span>)</h2>
            <div class="flex flex-wrap gap-3 mb-12">
                ${cats.map(c => `
                    <button class="btn-secondary text-sm flex items-center gap-2" style="padding:10px 16px;" onclick="window.openCategory(${Number(c.id)})">
                        <i class="fas ${esc(metaCategorie(c).icon)} text-[#14C0BB]"></i> ${esc(c.titre)}
                    </button>`).join('')}
            </div>` : '';

        const sectionPros = pros.length > 0 ? `
            <h2 class="text-xl font-bold text-gray-900 mb-4">Prestataires (<span class="text-[#14C0BB]">${pros.length}</span>)</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-12">
                ${pros.map(carteProHTML).join('')}
            </div>` : '';

        const sectionMissions = missions.length > 0 ? `
            <h2 class="text-xl font-bold text-gray-900 mb-4">Missions ouvertes (<span class="text-[#14C0BB]">${missions.length}</span>)</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                ${missions.map(m => window.missionCardHTML ? window.missionCardHTML(m, userId) : `
                    <div class="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                        <h3 class="font-bold text-gray-900">${esc(m.titre)}</h3>
                    </div>`).join('')}
            </div>` : '';

        const messageVide = searchVal && lieu
            ? `Aucun prestataire ni mission ne correspond à « ${esc(searchVal)} » à ${esc(lieu)}.`
            : searchVal
                ? `Aucun prestataire ni mission ne correspond à « ${esc(searchVal)} ».`
                : `Aucun prestataire ni mission à ${esc(lieu)} pour le moment.`;

        page.innerHTML = `
            <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
                ${BOUTON_RETOUR('Retour')}
                <div id="searchResults">
                    <h1 class="text-2xl md:text-3xl font-black text-gray-950 mb-1">Résultats : ${titre}</h1>
                    <p class="text-xs text-gray-400 mb-8">${sousTitre || '&nbsp;'}</p>
                    ${total > 0
                        ? sectionCats + sectionPros + sectionMissions
                        : `<div class="grid">${ETAT_VIDE(messageVide)}</div>`}
                </div>
            </div>
        `;
        defilerVersResultats(page);

    } catch (err) {
        console.error("Erreur lors de la recherche :", err.message);
        window.showToast?.('La recherche a échoué. Réessayez dans un instant.');
        page.classList.remove('open');
        document.body.style.overflow = 'auto';
    }
};
