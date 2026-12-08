import { supabase, getSessionCached, WILAYAS, ajouterVillesRecherche } from './app.js';

const MODES = {
    sur_place: { label: 'Sur place', icon: 'fa-location-dot' },
    a_distance: { label: 'À distance', icon: 'fa-laptop-house' }
};

const STATUTS_PROPOSITION = {
    en_attente: { label: 'En attente', cls: 'bg-orange-50 text-orange-600 border-orange-100' },
    acceptee: { label: 'Acceptée', cls: 'bg-green-50 text-green-600 border-green-100' },
    refusee: { label: 'Refusée', cls: 'bg-red-50 text-red-500 border-red-100' }
};

const STATUTS_MISSION = {
    ouverte: { label: 'Ouverte', cls: 'bg-teal-50 text-[#14C0BB] border-teal-100' },
    en_cours: { label: 'En cours', cls: 'bg-blue-50 text-blue-600 border-blue-100' },
    terminee: { label: 'Terminée', cls: 'bg-gray-100 text-gray-600 border-gray-200' },
    annulee: { label: 'Annulée', cls: 'bg-red-50 text-red-500 border-red-100' }
};

const MODES_PAIEMENT = {
    baridimob: { label: 'BaridiMob', icon: 'fa-mobile-screen-button' },
    cib: { label: 'CIB', icon: 'fa-credit-card' },
    edahabia: { label: 'Edahabia', icon: 'fa-credit-card' },
    especes: { label: 'Espèces', icon: 'fa-money-bill-wave' }
};

const SELECT_MISSION = 'id, client_id, titre, description, budget_min, budget_max, mode_travail, wilaya, date_limite, statut, created_at, categorie_id, categories(id, titre, icone), client:profils!missions_client_id_fkey(id, nom_complet, avatar_url, verified)';

function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatDZD(n) {
    return `${Number(n).toLocaleString('fr-FR')} DZD`;
}

function formatBudget(min, max) {
    const hasMin = min !== null && min !== undefined;
    const hasMax = max !== null && max !== undefined;
    if (hasMin && hasMax) return Number(min) === Number(max) ? formatDZD(min) : `${formatDZD(min)} – ${formatDZD(max)}`;
    if (hasMin) return `À partir de ${formatDZD(min)}`;
    if (hasMax) return `Jusqu'à ${formatDZD(max)}`;
    return 'Budget à discuter';
}

function formatDate(d) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function badge(map, statut) {
    const s = map[statut] || { label: statut, cls: 'bg-gray-100 text-gray-600 border-gray-200' };
    return `<span class="inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-bold ${s.cls}">${esc(s.label)}</span>`;
}

function ouvrirModale(titre) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return null;
    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');
    title.textContent = titre;
    return content;
}

async function getCategories() {
    if (window.getCategories) return window.getCategories();
    const { data, error } = await supabase.from('categories').select('id, slug, titre, icone, ordre').order('ordre', { ascending: true });
    if (error) throw error;
    return data || [];
}

async function getSessionEtProfil() {
    const { data: { session } } = await getSessionCached();
    if (!session) return { session: null, profil: null };
    const { data: profil } = await supabase
        .from('profils')
        .select('id, nom_complet, role')
        .eq('id', session.user.id)
        .single();
    return { session, profil };
}

function exigerConnexion(message) {
    window.showToast(message);
    window.openModal('login');
}

window.missionCardHTML = function(m, currentUserId = null) {
    const mode = MODES[m.mode_travail] || MODES.sur_place;
    const estMaMission = currentUserId && currentUserId === m.client_id;
    const client = m.client || {};
    const lieu = m.mode_travail === 'a_distance' ? 'Partout en Algérie' : (m.wilaya || 'Wilaya non précisée');

    return `
        <div class="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col gap-4">
            <div class="flex items-start justify-between gap-3">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-teal-50 text-[#14C0BB] rounded-lg text-[11px] font-bold">
                    <i class="fas ${esc(m.categories?.icone || 'fa-briefcase')}"></i> ${esc(m.categories?.titre || 'Autre')}
                </span>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg text-[11px] font-bold whitespace-nowrap">
                    <i class="fas ${mode.icon}"></i> ${mode.label}
                </span>
            </div>
            <div>
                <h3 class="font-bold text-gray-950 text-base mb-1">${esc(m.titre)}</h3>
                <p class="text-xs text-gray-500 leading-relaxed line-clamp-3">${esc(m.description)}</p>
            </div>
            <div class="grid grid-cols-2 gap-2 text-xs">
                <div class="text-gray-500"><i class="fas fa-location-dot mr-1 text-[#14C0BB]"></i>${esc(lieu)}</div>
                <div class="text-gray-500 text-right">${m.date_limite ? `<i class="far fa-calendar mr-1 text-[#14C0BB]"></i>Avant le ${formatDate(m.date_limite)}` : ''}</div>
            </div>
            <div class="flex items-center justify-between border-t border-gray-50 pt-3">
                <div class="flex items-center gap-2 min-w-0">
                    <div class="w-7 h-7 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center flex-shrink-0">
                        ${client.avatar_url ? `<img loading="lazy" decoding="async" src="${esc(client.avatar_url)}" class="w-full h-full object-cover">` : '<i class="fas fa-user text-gray-300 text-xs"></i>'}
                    </div>
                    <span class="text-xs text-gray-600 font-medium truncate">${esc(client.nom_complet || 'Client Fixly')}</span>
                </div>
                <span class="text-sm font-black text-gray-900 whitespace-nowrap">${esc(formatBudget(m.budget_min, m.budget_max))}</span>
            </div>
            ${estMaMission ? `
                <button type="button" onclick="window.openMyMissionsModal()" class="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-all">
                    <i class="fas fa-folder-open"></i> <span>Voir les devis reçus</span>
                </button>
            ` : `
                <button type="button" onclick="window.openProposeModal('${esc(m.id)}')" class="w-full py-2.5 bg-[#14C0BB] hover:bg-[#11a9a5] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-sm">
                    <i class="fas fa-paper-plane"></i> <span>Envoyer un devis</span>
                </button>
            `}
        </div>
    `;
};

async function remplirFiltreCategories() {
    const select = document.getElementById('missionFilterCat');
    if (!select || select.dataset.loaded) return;
    try {
        const cats = await getCategories();
        select.innerHTML = `<option value="">Toutes les catégories</option>` +
            cats.map(c => `<option value="${Number(c.id)}">${esc(c.titre)}</option>`).join('');
        select.dataset.loaded = '1';
    } catch (err) {
        console.error('Erreur chargement catégories (filtre) :', err.message);
    }
}

window.renderMissions = async function() {
    const grid = document.getElementById('missionsGrid');
    if (!grid) return;

    const catFiltre = document.getElementById('missionFilterCat')?.value || '';
    const modeFiltre = document.getElementById('missionFilterMode')?.value || '';

    grid.innerHTML = `<div class="col-span-full text-center py-12"><i class="fas fa-spinner animate-spin text-3xl text-[#14C0BB]"></i></div>`;

    try {
        let query = supabase
            .from('missions')
            .select(SELECT_MISSION)
            .eq('statut', 'ouverte')
            .order('created_at', { ascending: false })
            .limit(24);

        if (catFiltre) query = query.eq('categorie_id', Number(catFiltre));
        if (modeFiltre) query = query.eq('mode_travail', modeFiltre);

        const [, { data: { session } }, { data: missions, error }] = await Promise.all([
            remplirFiltreCategories(),
            getSessionCached(),
            query
        ]);
        if (error) throw error;

        ajouterVillesRecherche((missions || []).map(m => m.wilaya));

        if (!missions || missions.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 w-full">
                    <i class="fas fa-clipboard-list text-2xl text-gray-300 mb-2"></i>
                    <p class="text-sm text-gray-400 font-medium">Aucune mission ouverte ne correspond à vos critères.</p>
                </div>`;
            return;
        }

        const userId = session?.user?.id || null;
        grid.innerHTML = missions.map(m => window.missionCardHTML(m, userId)).join('');
    } catch (err) {
        console.error('Erreur chargement missions :', err.message);
        grid.innerHTML = `
            <div class="col-span-full text-center py-12 text-sm text-gray-400">Impossible de charger les missions pour le moment.</div>`;
    }
};

window.openCreateMissionModal = async function(categorieIdParDefaut = null) {
    const { data: { session } } = await getSessionCached();
    if (!session) {
        exigerConnexion('Connectez-vous pour publier une mission.');
        return;
    }

    let categories = [];
    try {
        categories = await getCategories();
    } catch (err) {
        window.showToast('Impossible de charger les catégories : ' + err.message);
        return;
    }

    const content = ouvrirModale('Publier une mission');
    if (!content) return;

    const aujourdhui = new Date().toISOString().split('T')[0];

    content.innerHTML = `
        <form id="createMissionForm" class="flex flex-col gap-4 pb-2">
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Titre de la mission</label>
                <input type="text" id="missionTitre" class="form-input" minlength="5" maxlength="150" placeholder="ex : Création d'un site vitrine pour mon restaurant" required>
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Description détaillée</label>
                <textarea id="missionDescription" class="form-input" rows="4" minlength="10" maxlength="3000" placeholder="Décrivez votre besoin, les contraintes, le résultat attendu..." required></textarea>
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Catégorie</label>
                <select id="missionCategorie" class="form-input" required>
                    <option value="" disabled ${categorieIdParDefaut ? '' : 'selected'}>Sélectionnez une catégorie</option>
                    ${categories.map(c => `<option value="${Number(c.id)}" ${Number(categorieIdParDefaut) === c.id ? 'selected' : ''}>${esc(c.titre)}</option>`).join('')}
                </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Budget min (DZD)</label>
                    <input type="number" id="missionBudgetMin" class="form-input" min="0" step="100" placeholder="ex : 10000">
                </div>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Budget max (DZD)</label>
                    <input type="number" id="missionBudgetMax" class="form-input" min="0" step="100" placeholder="ex : 25000">
                </div>
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Mode de travail</label>
                <div class="grid grid-cols-2 gap-3">
                    <label class="flex items-center gap-2 p-3 border border-gray-200 rounded-xl cursor-pointer hover:border-[#14C0BB] text-sm font-medium text-gray-700">
                        <input type="radio" name="missionMode" value="sur_place" checked onchange="window.toggleMissionWilaya()"> <i class="fas fa-location-dot text-[#14C0BB]"></i> Sur place
                    </label>
                    <label class="flex items-center gap-2 p-3 border border-gray-200 rounded-xl cursor-pointer hover:border-[#14C0BB] text-sm font-medium text-gray-700">
                        <input type="radio" name="missionMode" value="a_distance" onchange="window.toggleMissionWilaya()"> <i class="fas fa-laptop-house text-[#14C0BB]"></i> À distance
                    </label>
                </div>
            </div>
            <div id="missionWilayaBlock">
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Wilaya</label>
                <select id="missionWilaya" class="form-input">
                    ${WILAYAS.map((w, i) => `<option value="${esc(w)}" ${w === 'Tizi Ouzou' ? 'selected' : ''}>${String(i + 1).padStart(2, '0')} - ${esc(w)}</option>`).join('')}
                </select>
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Date limite (optionnelle)</label>
                <input type="date" id="missionDateLimite" class="form-input" min="${aujourdhui}">
            </div>
            <button type="submit" id="createMissionBtn" class="btn-primary w-full mt-2 flex items-center justify-center" style="height: 46px;">
                <span>Publier ma mission</span>
            </button>
        </form>
    `;

    document.getElementById('createMissionForm').addEventListener('submit', handleCreateMission);
};

window.toggleMissionWilaya = function() {
    const mode = document.querySelector('input[name="missionMode"]:checked')?.value;
    const bloc = document.getElementById('missionWilayaBlock');
    if (bloc) bloc.classList.toggle('hidden', mode === 'a_distance');
};

async function handleCreateMission(e) {
    e.preventDefault();

    const { data: { session } } = await getSessionCached();
    if (!session) { exigerConnexion('Session expirée, veuillez vous reconnecter.'); return; }

    const titre = document.getElementById('missionTitre').value.trim();
    const description = document.getElementById('missionDescription').value.trim();
    const categorieId = parseInt(document.getElementById('missionCategorie').value, 10);
    const minBrut = document.getElementById('missionBudgetMin').value;
    const maxBrut = document.getElementById('missionBudgetMax').value;
    const budgetMin = minBrut === '' ? null : parseFloat(minBrut);
    const budgetMax = maxBrut === '' ? null : parseFloat(maxBrut);
    const mode = document.querySelector('input[name="missionMode"]:checked')?.value || 'sur_place';
    const wilaya = mode === 'sur_place' ? document.getElementById('missionWilaya').value : null;
    const dateLimite = document.getElementById('missionDateLimite').value || null;

    if (titre.length < 5 || titre.length > 150) { window.showToast('Le titre doit contenir entre 5 et 150 caractères.'); return; }
    if (description.length < 10 || description.length > 3000) { window.showToast('La description doit contenir entre 10 et 3000 caractères.'); return; }
    if (!categorieId) { window.showToast('Veuillez choisir une catégorie.'); return; }
    if ((budgetMin !== null && (isNaN(budgetMin) || budgetMin < 0)) || (budgetMax !== null && (isNaN(budgetMax) || budgetMax < 0))) {
        window.showToast('Le budget doit être un montant positif.'); return;
    }
    if (budgetMin !== null && budgetMax !== null && budgetMax < budgetMin) {
        window.showToast('Le budget maximum doit être supérieur ou égal au budget minimum.'); return;
    }

    const btn = document.getElementById('createMissionBtn');
    if (btn) btn.disabled = true;

    try {
        const { error } = await supabase.from('missions').insert({
            client_id: session.user.id,
            categorie_id: categorieId,
            titre,
            description,
            budget_min: budgetMin,
            budget_max: budgetMax,
            mode_travail: mode,
            wilaya,
            date_limite: dateLimite
        });
        if (error) throw error;

        window.showToast('Mission publiée ! Les prestataires peuvent maintenant vous envoyer des devis.');
        window.closeModal();
        window.renderMissions();
    } catch (err) {
        console.error('Erreur publication mission :', err);
        const msg = err.code === '23514'
            ? 'Certaines informations ne respectent pas les règles (titre, description ou budget).'
            : err.message;
        window.showToast('Erreur : ' + msg);
    } finally {
        if (btn) btn.disabled = false;
    }
}

window.openProposeModal = async function(missionId) {
    const { session, profil } = await getSessionEtProfil();
    if (!session) {
        exigerConnexion('Connectez-vous avec un compte prestataire pour envoyer un devis.');
        return;
    }
    if (profil?.role !== 'prestataire') {
        window.showToast('Seuls les prestataires peuvent envoyer un devis. Passez Pro depuis votre menu.');
        return;
    }

    const { data: mission, error } = await supabase
        .from('missions')
        .select(SELECT_MISSION)
        .eq('id', missionId)
        .single();

    if (error || !mission) {
        window.showToast('Mission introuvable.');
        return;
    }
    if (mission.client_id === session.user.id) {
        window.showToast('Vous ne pouvez pas proposer un devis sur votre propre mission.');
        return;
    }
    if (mission.statut !== 'ouverte') {
        window.showToast("Cette mission n'accepte plus de devis.");
        return;
    }

    const content = ouvrirModale('Envoyer un devis');
    if (!content) return;

    content.innerHTML = `
        <div class="p-4 bg-gray-50 border border-gray-100 rounded-2xl mb-4">
            <div class="text-[11px] font-bold text-[#14C0BB] uppercase tracking-wider mb-1">${esc(mission.categories?.titre || 'Mission')}</div>
            <div class="font-bold text-gray-900">${esc(mission.titre)}</div>
            <div class="text-xs text-gray-500 mt-1">Budget : ${esc(formatBudget(mission.budget_min, mission.budget_max))}</div>
        </div>
        <form id="proposeForm" class="flex flex-col gap-4 pb-2">
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Montant proposé (DZD)</label>
                    <input type="number" id="propMontant" class="form-input" min="1" step="1" placeholder="ex : 18000" required>
                </div>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Délai (jours)</label>
                    <input type="number" id="propDelai" class="form-input" min="1" step="1" placeholder="ex : 7" required>
                </div>
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Votre message au client</label>
                <textarea id="propMessage" class="form-input" rows="5" minlength="10" maxlength="2000" placeholder="Présentez votre approche, votre expérience sur ce type de mission..." required></textarea>
            </div>
            <button type="submit" id="proposeBtn" class="btn-primary w-full mt-2 flex items-center justify-center" style="height: 46px;">
                <span>Envoyer mon devis</span>
            </button>
        </form>
    `;

    document.getElementById('proposeForm').addEventListener('submit', (e) => handlePropose(e, mission.id));
};

async function handlePropose(e, missionId) {
    e.preventDefault();

    const { data: { session } } = await getSessionCached();
    if (!session) { exigerConnexion('Session expirée, veuillez vous reconnecter.'); return; }

    const montant = parseFloat(document.getElementById('propMontant').value);
    const delai = parseInt(document.getElementById('propDelai').value, 10);
    const message = document.getElementById('propMessage').value.trim();

    if (!(montant > 0)) { window.showToast('Le montant proposé doit être supérieur à 0.'); return; }
    if (!(delai > 0)) { window.showToast('Le délai doit être d\'au moins 1 jour.'); return; }
    if (message.length < 10 || message.length > 2000) { window.showToast('Le message doit contenir entre 10 et 2000 caractères.'); return; }

    const btn = document.getElementById('proposeBtn');
    if (btn) btn.disabled = true;

    try {
        const { error } = await supabase.from('propositions').insert({
            mission_id: missionId,
            prestataire_id: session.user.id,
            montant_propose: montant,
            delai_jours: delai,
            message
        });

        if (error) {
            if (error.code === '23505') {
                window.showToast('Vous avez déjà envoyé un devis pour cette mission.');
                return;
            }
            if (error.code === '42501') {
                window.showToast("Vous ne pouvez pas proposer de devis sur cette mission (fermée, ou c'est la vôtre).");
                return;
            }
            throw error;
        }

        window.showToast('Devis envoyé ! Le client sera informé de votre proposition.');
        window.closeModal();
    } catch (err) {
        console.error('Erreur envoi devis :', err);
        window.showToast("Erreur lors de l'envoi du devis : " + err.message);
    } finally {
        if (btn) btn.disabled = false;
    }
}

window.openMyMissionsModal = async function() {
    const { session, profil } = await getSessionEtProfil();
    if (!session) {
        exigerConnexion('Connectez-vous pour accéder à vos missions.');
        return;
    }

    const content = ouvrirModale('Mes Missions & Devis');
    if (!content) return;

    const estPrestataire = profil?.role === 'prestataire';

    content.innerHTML = `
        ${estPrestataire ? `
        <div class="flex gap-2 mb-5 p-1 bg-gray-100 rounded-xl">
            <button type="button" id="tabMesMissions" onclick="window.switchMyMissionsTab('missions')" class="flex-1 py-2 rounded-lg text-sm font-bold transition-all">Missions publiées</button>
            <button type="button" id="tabMesDevis" onclick="window.switchMyMissionsTab('devis')" class="flex-1 py-2 rounded-lg text-sm font-bold transition-all">Devis envoyés</button>
        </div>` : ''}
        <div id="myMissionsBody" class="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-1"></div>
    `;

    window.switchMyMissionsTab(estPrestataire ? 'devis' : 'missions');
};

window.switchMyMissionsTab = function(onglet) {
    const actif = 'bg-white text-gray-900 shadow-sm';
    const inactif = 'text-gray-500';
    const tMissions = document.getElementById('tabMesMissions');
    const tDevis = document.getElementById('tabMesDevis');
    if (tMissions && tDevis) {
        tMissions.className = `flex-1 py-2 rounded-lg text-sm font-bold transition-all ${onglet === 'missions' ? actif : inactif}`;
        tDevis.className = `flex-1 py-2 rounded-lg text-sm font-bold transition-all ${onglet === 'devis' ? actif : inactif}`;
    }
    if (onglet === 'devis') renderMesDevis();
    else renderMesMissionsClient();
};

function chargementHTML() {
    return `<div class="text-center py-10"><i class="fas fa-spinner animate-spin text-2xl text-[#14C0BB]"></i></div>`;
}

function videHTML(icone, texte, action = '') {
    return `
        <div class="text-center py-10 border border-dashed border-gray-200 rounded-2xl bg-gray-50/40">
            <i class="fas ${icone} text-2xl text-gray-300 mb-2"></i>
            <p class="text-sm text-gray-400 font-medium mb-3">${texte}</p>
            ${action}
        </div>`;
}

async function renderMesMissionsClient() {
    const body = document.getElementById('myMissionsBody');
    if (!body) return;
    body.innerHTML = chargementHTML();

    try {
        const { data: { session } } = await getSessionCached();
        if (!session) return;

        const { data: missions, error } = await supabase
            .from('missions')
            .select(`id, titre, statut, budget_min, budget_max, mode_travail, wilaya, date_limite, created_at,
                     mode_paiement, statut_paiement,
                     categories(titre, icone),
                     propositions(id, montant_propose, delai_jours, message, statut, created_at,
                        prestataire:profils!propositions_prestataire_id_fkey(id, nom_complet, avatar_url, verified, service_principal, avis!prestataire_id(note)))`)
            .eq('client_id', session.user.id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!missions || missions.length === 0) {
            body.innerHTML = videHTML('fa-clipboard-list', "Vous n'avez publié aucune mission.", `
                <button type="button" onclick="window.openCreateMissionModal()" class="btn-primary text-sm" style="padding:10px 18px;"><span>Publier une mission</span></button>`);
            return;
        }

        body.innerHTML = missions.map(m => {
            const props = (m.propositions || []).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            const peutAccepter = m.statut === 'ouverte';

            const propsHTML = props.length === 0
                ? `<p class="text-xs text-gray-400 italic py-2">Aucun devis reçu pour le moment.</p>`
                : props.map(pr => {
                    const pro = pr.prestataire || {};
                    const notes = (pro.avis || []).map(a => a.note);
                    const moyenne = notes.length ? (notes.reduce((s, n) => s + n, 0) / notes.length).toFixed(1) : null;
                    return `
                        <div class="p-4 border border-gray-100 rounded-2xl bg-white flex flex-col gap-3">
                            <div class="flex items-start justify-between gap-3">
                                <div class="flex items-center gap-3 min-w-0 cursor-pointer" onclick="window.closeModal(); window.openProProfile('${esc(pro.id)}')">
                                    <div class="w-10 h-10 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center flex-shrink-0">
                                        ${pro.avatar_url ? `<img loading="lazy" decoding="async" src="${esc(pro.avatar_url)}" class="w-full h-full object-cover">` : '<i class="fas fa-user text-gray-300"></i>'}
                                    </div>
                                    <div class="min-w-0">
                                        <div class="font-bold text-sm text-gray-900 truncate flex items-center gap-1.5">
                                            ${esc(pro.nom_complet || 'Prestataire')}
                                            ${pro.verified ? '<i class="fas fa-circle-check text-[#14C0BB] text-xs" title="Profil vérifié"></i>' : ''}
                                        </div>
                                        <div class="text-[11px] text-gray-400 flex items-center gap-2">
                                            <span><i class="fas fa-star text-orange-400"></i> ${moyenne ? `${moyenne} (${notes.length} avis)` : 'Nouveau'}</span>
                                            ${pro.service_principal ? `<span>· ${esc(pro.service_principal)}</span>` : ''}
                                        </div>
                                    </div>
                                </div>
                                ${badge(STATUTS_PROPOSITION, pr.statut)}
                            </div>
                            <div class="flex gap-4 text-xs">
                                <span class="font-black text-gray-900 text-sm">${formatDZD(pr.montant_propose)}</span>
                                <span class="text-gray-500"><i class="far fa-clock mr-1 text-[#14C0BB]"></i>${Number(pr.delai_jours)} jour${pr.delai_jours > 1 ? 's' : ''}</span>
                            </div>
                            <p class="text-xs text-gray-600 leading-relaxed whitespace-pre-line">${esc(pr.message)}</p>
                            ${peutAccepter && pr.statut === 'en_attente' ? `
                                <button type="button" onclick="window.acceptProposition('${esc(pr.id)}')" class="w-full py-2.5 bg-[#14C0BB] hover:bg-[#11a9a5] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-sm">
                                    <i class="fas fa-handshake"></i> <span>Accepter ce devis</span>
                                </button>
                            ` : ''}
                        </div>`;
                }).join('');

            return `
                <div class="p-4 bg-gray-50 border border-gray-100 rounded-2xl flex flex-col gap-3">
                    <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                            <div class="text-[11px] font-bold text-[#14C0BB] uppercase tracking-wider mb-0.5">${esc(m.categories?.titre || 'Mission')}</div>
                            <div class="font-bold text-gray-900">${esc(m.titre)}</div>
                            <div class="text-xs text-gray-500 mt-1">
                                ${esc(formatBudget(m.budget_min, m.budget_max))} · ${esc((MODES[m.mode_travail] || MODES.sur_place).label)}
                                ${m.date_limite ? ` · avant le ${formatDate(m.date_limite)}` : ''}
                            </div>
                        </div>
                        ${badge(STATUTS_MISSION, m.statut)}
                    </div>
                    ${m.statut === 'en_cours' ? `
                        <div id="clotureMission-${esc(m.id)}">
                            <button type="button" onclick="window.openClotureMissionForm('${esc(m.id)}')" class="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-all shadow-sm">
                                <i class="fas fa-circle-check"></i> <span>Clôturer et marquer payé</span>
                            </button>
                        </div>
                    ` : ''}
                    ${m.statut === 'terminee' && m.statut_paiement === 'paye' ? `
                        <div class="flex items-center justify-between text-xs bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl px-3 py-2 font-bold">
                            <span><i class="fas fa-circle-check mr-1"></i> Payé</span>
                            <span><i class="fas ${esc((MODES_PAIEMENT[m.mode_paiement] || {}).icon || 'fa-money-check')} mr-1"></i>${esc((MODES_PAIEMENT[m.mode_paiement] || {}).label || m.mode_paiement || '')}</span>
                        </div>
                    ` : ''}
                    <div class="text-xs font-bold text-gray-400 uppercase tracking-wider">Devis reçus (${props.length})</div>
                    <div class="flex flex-col gap-3">${propsHTML}</div>
                </div>`;
        }).join('');
    } catch (err) {
        console.error('Erreur chargement de mes missions :', err);
        body.innerHTML = videHTML('fa-triangle-exclamation', 'Impossible de charger vos missions.');
    }
}

window.openClotureMissionForm = function(missionId) {
    const zone = document.getElementById(`clotureMission-${missionId}`);
    if (!zone) return;
    zone.innerHTML = `
        <div class="p-3 bg-white border border-emerald-100 rounded-2xl flex flex-col gap-3">
            <p class="text-xs text-gray-600 font-medium"><i class="fas fa-circle-info text-emerald-500 mr-1"></i> Comment avez-vous réglé le prestataire ?</p>
            <div class="grid grid-cols-2 gap-2">
                ${Object.entries(MODES_PAIEMENT).map(([val, mp], i) => `
                    <label class="flex items-center gap-2 p-2.5 border border-gray-200 rounded-xl cursor-pointer text-xs font-bold text-gray-700 hover:border-emerald-300">
                        <input type="radio" name="modePaiement-${esc(missionId)}" value="${val}" ${i === 0 ? 'checked' : ''}>
                        <i class="fas ${mp.icon} text-emerald-500"></i> ${esc(mp.label)}
                    </label>`).join('')}
            </div>
            <div class="grid grid-cols-2 gap-2">
                <button type="button" onclick="window.cloturerMission('${esc(missionId)}')" class="py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm transition-all shadow-sm">Confirmer</button>
                <button type="button" onclick="window.switchMyMissionsTab('missions')" class="py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-sm transition-all">Annuler</button>
            </div>
        </div>`;
};

window.cloturerMission = async function(missionId) {
    const choix = document.querySelector(`input[name="modePaiement-${missionId}"]:checked`);
    const modePaiement = choix?.value;
    if (!modePaiement || !MODES_PAIEMENT[modePaiement]) {
        window.showToast('Veuillez choisir un mode de paiement.');
        return;
    }

    try {
        const { data, error } = await supabase
            .from('missions')
            .update({ statut: 'terminee', mode_paiement: modePaiement, statut_paiement: 'paye' })
            .eq('id', missionId)
            .eq('statut', 'en_cours')
            .select('id');

        if (error) throw error;
        if (!data || data.length === 0) {
            window.showToast("Cette mission n'est plus en cours.");
        } else {
            window.showToast(`Mission clôturée — paiement ${MODES_PAIEMENT[modePaiement].label} enregistré. Vous pouvez maintenant évaluer le prestataire.`);
        }
        window.switchMyMissionsTab('missions');
        window.renderMissions();
    } catch (err) {
        console.error('Erreur clôture mission :', err);
        window.showToast('Erreur lors de la clôture : ' + err.message);
    }
};

window.acceptProposition = async function(propositionId) {
    if (!confirm('Accepter ce devis ? Les autres devis en attente pour cette mission seront automatiquement refusés.')) return;

    try {
        const { data, error } = await supabase
            .from('propositions')
            .update({ statut: 'acceptee' })
            .eq('id', propositionId)
            .eq('statut', 'en_attente')
            .select('id');

        if (error) {
            if (error.code === '23505') {
                window.showToast('Un devis a déjà été accepté pour cette mission.');
            } else if (error.code === 'P0001') {
                window.showToast("Cette mission n'est plus ouverte.");
            } else {
                throw error;
            }
            renderMesMissionsClient();
            return;
        }
        if (!data || data.length === 0) {
            window.showToast("Ce devis n'est plus en attente.");
            renderMesMissionsClient();
            return;
        }

        window.showToast('Devis accepté ! La mission est maintenant en cours.');
        renderMesMissionsClient();
        window.renderMissions();
    } catch (err) {
        console.error("Erreur d'acceptation du devis :", err);
        window.showToast("Erreur lors de l'acceptation : " + err.message);
    }
};

async function renderMesDevis() {
    const body = document.getElementById('myMissionsBody');
    if (!body) return;
    body.innerHTML = chargementHTML();

    try {
        const { data: { session } } = await getSessionCached();
        if (!session) return;

        const { data: devis, error } = await supabase
            .from('propositions')
            .select('id, montant_propose, delai_jours, message, statut, created_at, mission:missions(id, titre, statut, budget_min, budget_max, categories(titre))')
            .eq('prestataire_id', session.user.id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!devis || devis.length === 0) {
            body.innerHTML = videHTML('fa-paper-plane', "Vous n'avez envoyé aucun devis.", `
                <button type="button" onclick="window.closeModal(); document.getElementById('missionsSection')?.scrollIntoView({ behavior: 'smooth' });" class="btn-primary text-sm" style="padding:10px 18px;"><span>Voir les missions ouvertes</span></button>`);
            return;
        }

        body.innerHTML = devis.map(d => {
            const m = d.mission;
            return `
                <div class="p-4 bg-gray-50 border border-gray-100 rounded-2xl flex flex-col gap-2">
                    <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                            ${m ? `
                                <div class="text-[11px] font-bold text-[#14C0BB] uppercase tracking-wider mb-0.5">${esc(m.categories?.titre || 'Mission')}</div>
                                <div class="font-bold text-gray-900">${esc(m.titre)}</div>
                                <div class="text-xs text-gray-500 mt-1">Budget client : ${esc(formatBudget(m.budget_min, m.budget_max))}</div>
                            ` : `
                                <div class="font-bold text-gray-500 italic">Mission attribuée à un autre prestataire ou retirée</div>
                            `}
                        </div>
                        ${badge(STATUTS_PROPOSITION, d.statut)}
                    </div>
                    <div class="flex gap-4 text-xs border-t border-gray-100 pt-2">
                        <span class="font-black text-gray-900 text-sm">${formatDZD(d.montant_propose)}</span>
                        <span class="text-gray-500"><i class="far fa-clock mr-1 text-[#14C0BB]"></i>${Number(d.delai_jours)} jour${d.delai_jours > 1 ? 's' : ''}</span>
                        <span class="text-gray-400 ml-auto">Envoyé le ${formatDate(d.created_at)}</span>
                    </div>
                    <p class="text-xs text-gray-600 leading-relaxed whitespace-pre-line">${esc(d.message)}</p>
                </div>`;
        }).join('');
    } catch (err) {
        console.error('Erreur chargement de mes devis :', err);
        body.innerHTML = videHTML('fa-triangle-exclamation', 'Impossible de charger vos devis.');
    }
}

function initMissions() {
    document.getElementById('missionFilterCat')?.addEventListener('change', () => window.renderMissions());
    document.getElementById('missionFilterMode')?.addEventListener('change', () => window.renderMissions());

    let dernierUid;
    supabase.auth.onAuthStateChange((event, session) => {
        const uid = session?.user?.id || null;
        if (event === 'INITIAL_SESSION' || dernierUid === undefined) { dernierUid = uid; return; }
        if (uid !== dernierUid) {
            dernierUid = uid;
            window.renderMissions();
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMissions);
} else {
    initMissions();
}
