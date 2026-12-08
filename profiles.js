import { supabase, applyTilt3D, observer, colonnesProfil, getSessionCached, ajouterVillesRecherche } from './app.js';


function getDefaultAvatar(userId) {
    const defaultAvatars = [
        'image/avatar1.jpg',
        'image/avatar2.jpg',
        'image/avatar3.jpg',
        'image/avatar4.png',
        'image/profil1.jpg',
        'image/profil2.jpg',
        'image/profil3.jpg',
        'image/samy.webp',
        'image/nadia.jpg' ,
        'image/cuisine.webp'

    ] ;

    if (!userId) return defaultAvatars[0];

     let hash = 0;
    for (let i = 0; i < userId.length; i++) {
        hash = userId.charCodeAt(i) + ((hash << 5) - hash);
    }
        const index = Math.abs(hash) % defaultAvatars.length;
    return defaultAvatars[index];
}

window.openProProfile = async function(proId) {
    const page = document.getElementById('servicePage');
    if (!page) return;

     page.innerHTML = `<div class="flex items-center justify-center h-screen bg-white"><i class="fas fa-spinner animate-spin text-4xl text-[#14C0BB]"></i></div>`;
    page.classList.add('open');
    document.body.style.overflow = 'hidden';

    try {
         const { data: { session } } = await getSessionCached();

         const { data: p, error } = await supabase
            .from('profils')
            .select(colonnesProfil(session, 'services(*), realisations(*), avis!prestataire_id(*)'))
            .eq('id', proId)
            .single();

        if (error) throw error;
        const estMonProfil = session && session.user.id === p.id;

        let peutEvaluer = false;
        if (session?.user && !estMonProfil) {
            const [rdvRes, missionRes] = await Promise.all([
                supabase
                    .from('rendezvous')
                    .select('id', { count: 'exact', head: true })
                    .eq('client_id', session.user.id)
                    .eq('prestataire_id', p.id)
                    .eq('statut', 'termine'),
                supabase
                    .from('propositions')
                    .select('id, missions!inner(id)', { count: 'exact', head: true })
                    .eq('prestataire_id', p.id)
                    .eq('statut', 'acceptee')
                    .eq('missions.client_id', session.user.id)
                    .eq('missions.statut', 'terminee')
            ]);
            if (missionRes.error) console.error('Vérification missions terminées :', missionRes.error.message);
            peutEvaluer = (rdvRes.count || 0) > 0 || (missionRes.count || 0) > 0;
        }

         const estUnPro = ['prestataire', 'pro', 'artisan'].includes(p.role?.toLowerCase());

        const mainService = p.services && p.services[0] ? p.services[0] : null;
        const metier = p.service_principal || (mainService ? mainService.titre : 'Artisan Professionnel');
        const categorie = mainService ? mainService.categorie : 'Général';

        const tarifHoraire = p.tarif_horaire || (mainService ? mainService.tarif_horaire : 0);
        const tarifAffichage = tarifHoraire > 0 ? `${tarifHoraire} DZD/h` : 'Sur devis';

         const listeAvis = p.avis || [];
        const nombreAvis = listeAvis.length;
        let noteMoyenne = "Aucun avis";
        if (nombreAvis > 0) {
            const sommeNotes = listeAvis.reduce((total, item) => total + item.note, 0);
            noteMoyenne = (sommeNotes / nombreAvis).toFixed(1);
        }

         const biographieTexte = p.biographie || (estMonProfil
            ? "Je n'ai pas encore rédigé ma présentation."
            : "Cet utilisateur n'a pas encore rédigé de présentation.");

        const expTexte = estMonProfil
            ? `<i class="fas fa-briefcase mr-1 text-[#14C0BB]"></i> J'ai ${p.experience_annees || 0} ans d'expérience`
            : `<i class="fas fa-briefcase mr-1 text-[#14C0BB]"></i> ${p.experience_annees || 0} ans d'expérience`;

        const lieuTexte = estMonProfil
            ? `<i class="fas fa-location-dot mr-1 text-[#14C0BB]"></i> Mon secteur : ${p.region || 'Tizi Ouzou'} et alentours`
            : `<i class="fas fa-location-dot mr-1 text-[#14C0BB]"></i> ${p.region || 'Tizi Ouzou'} et alentours`;

         let realisationsHTML = '';
        if (p.realisations && p.realisations.length > 0) {
            realisationsHTML = p.realisations.map(pic => {
                return `
                    <div class="rounded-xl overflow-hidden aspect-video border border-gray-100 bg-gray-50 group relative shadow-sm">
                        <img src="${pic.image_url}" loading="lazy" decoding="async"
                             class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                             alt="${pic.titre || 'Chantier'}"
                             onerror="this.src='https://placehold.co/600x400?text=Image+Indisponible'">
                    </div>
                `;
            }).join('');
        } else {
            realisationsHTML = `
                <div class="col-span-full py-10 text-center text-xs text-gray-400 font-medium border border-dashed border-gray-200 rounded-2xl bg-gray-50/30 w-full">
                    <i class="fas fa-images text-xl block mb-2 text-gray-300"></i>
                    ${estMonProfil ? "Je n'ai pas encore partagé de photos de mes réalisations." : "Aucune réalisation partagée pour le moment."}
                </div>
            `;
        }

         const planningDefaut = { "Lundi - Jeudi": "08:00 - 17:00", "Vendredi": "08:00 - 12:00", "Samedi - Dimanche": "Fermé" };
        const planningData = p.planning || planningDefaut;
        let planningHTML = Object.entries(planningData).map(([jours, heures]) => {
            const estFerme = heures.toLowerCase().includes('fermé');
            return `
                <div class="flex justify-between text-xs font-medium ${estFerme ? 'text-red-500' : 'border-b border-gray-50 pb-2 text-gray-900'}">
                    <span class="${estFerme ? 'text-red-400' : 'text-gray-500'}">${jours}</span>
                    <span class="font-bold ${estFerme ? 'bg-red-50 px-2 py-0.5 rounded-md' : ''}">${heures}</span>
                </div>
            `;
        }).join('');

         page.innerHTML = `
            <div class="pro-profile-container" style="background-color: #FBFBFB; min-height: 100vh; padding: 80px 0;">
                <div class="max-w-7xl mx-auto px-6">

                    <div class="mb-6">
                        <button class="px-4 py-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 rounded-xl font-semibold text-sm transition-all shadow-sm" onclick="document.getElementById('servicePage').classList.remove('open'); document.body.style.overflow='auto';">
                            <i class="fas fa-arrow-left mr-2"></i> Retour aux profils
                        </button>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

                        <div class="lg:col-span-2 flex flex-col gap-6">

                            <div class="bg-white p-6 border border-gray-100 rounded-3xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
                                <div class="flex flex-col sm:flex-row items-center gap-6 flex-1">
                                    <div class="w-24 h-24 rounded-full overflow-hidden border-2 border-white relative flex-shrink-0 shadow-md bg-gray-100">
                                        <img src="${p.avatar_url || getDefaultAvatar(p.id)}" class="w-full h-full object-cover" loading="lazy" decoding="async">
                                        ${estUnPro ? `<div class="absolute bottom-1 right-1 w-5 h-5 bg-[#14C0BB] rounded-full border-2 border-white flex items-center justify-center text-white text-[10px]"><i class="fas fa-check"></i></div>` : ''}
                                    </div>
                                    <div class="text-center sm:text-left">
                                        <div class="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
                                            <h1 class="text-2xl font-black text-gray-900">${p.nom_complet}</h1>

                                            ${estUnPro ? `
                                            <div class="flex items-center gap-2 justify-center sm:justify-start">
                                                <button onclick="ouvrirListeAvis('${p.id}')" class="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-50 border border-orange-100 rounded-lg text-xs font-bold text-orange-600 hover:bg-orange-100 transition-colors shadow-sm">
                                                    <i class="fas fa-star text-xs"></i>
                                                    <span>${nombreAvis > 0 ? noteMoyenne : 'Nouvel artisan'}</span>
                                                    <span class="text-orange-400/80 font-normal">(${nombreAvis} avis)</span>
                                                </button>
                                                ${peutEvaluer ? `
                                                    <button onclick="ouvrirAjoutAvis('${p.id}')" class="inline-flex items-center gap-1 px-2.5 py-1 bg-[#14C0BB]/10 border border-[#14C0BB]/20 rounded-lg text-xs font-bold text-[#14C0BB] hover:bg-[#14C0BB]/20 transition-colors shadow-sm">
                                                        <i class="fas fa-pen text-[10px]"></i>
                                                        <span>Évaluer</span>
                                                    </button>
                                                ` : ''}
                                            </div>
                                            ` : ''}
                                        </div>

                                        <p class="text-gray-500 font-medium mb-4">${estUnPro ? metier : 'Membre Fixly'}</p>

                                        ${estUnPro ? `
                                        <div class="flex flex-wrap justify-center sm:justify-start gap-4 text-sm text-gray-400">
                                            <span>${lieuTexte}</span>
                                            <span>${expTexte}</span>
                                        </div>
                                        ` : `
                                        <div class="text-sm text-gray-400">
                                            <span><i class="fas fa-location-dot mr-1"></i> ${p.region || 'Algérie'}</span>
                                        </div>
                                        `}
                                    </div>
                                </div>

                                ${estMonProfil ? `
                                    <button onclick="window.openEditProfileModal('${p.id}', ${estUnPro})" class="btn-secondary text-sm flex items-center gap-2 border-teal-500 text-teal-600 bg-teal-50/40 hover:bg-teal-50 self-center sm:self-start">
                                        <i class="fas fa-user-gear"></i> Modifier mon profil
                                    </button>
                                ` : ''}
                            </div>

                            <div class="bg-white p-6 border border-gray-100 rounded-3xl shadow-sm">
                                <h2 class="text-xl font-bold text-gray-900 mb-4">À propos</h2>
                                <p class="text-gray-600 leading-relaxed mb-6">${biographieTexte}</p>
                                ${estUnPro ? `
                                <div class="flex flex-wrap gap-2">
                                    <span class="px-3 py-1 bg-teal-50 text-[#14C0BB] rounded-full text-xs font-medium">${categorie}</span>
                                    <span class="px-3 py-1 bg-teal-50 text-[#14C0BB] rounded-full text-xs font-medium">Intervention rapide</span>
                                    <span class="px-3 py-1 bg-teal-50 text-[#14C0BB] rounded-full text-xs font-medium">Garantie service</span>
                                </div>
                                ` : ''}
                            </div>

                            ${estUnPro ? `
                            <div class="bg-white p-6 border border-gray-100 rounded-3xl shadow-sm">
                                <div class="flex items-center justify-between mb-4">
                                    <h2 class="text-xl font-bold text-gray-900">${estMonProfil ? 'Mes réalisations' : 'Réalisations'}</h2>
                                    ${estMonProfil ? `
                                        <button onclick="window.openAddRealisationModal('${p.id}')" class="text-xs font-bold text-teal-600 bg-teal-50 hover:bg-teal-100 px-3 py-1.5 rounded-xl flex items-center gap-1 transition-colors">
                                            <i class="fas fa-plus"></i> Ajouter des photos
                                        </button>
                                    ` : ''}
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    ${realisationsHTML}
                                </div>
                            </div>
                            ` : ''}
                        </div>

                        <div class="lg:col-span-1 lg:sticky lg:top-24 flex flex-col gap-4">
                            <div class="bg-white p-6 border border-gray-100 rounded-3xl shadow-md flex flex-col gap-4">

                                ${estUnPro ? `
                                <div>
                                    <div class="flex items-center justify-between">
                                        <span class="text-xs font-bold text-gray-400 uppercase tracking-wider">${estMonProfil ? 'Mon tarif indicatif' : 'Tarif indicatif'}</span>
                                        ${estMonProfil ? `<i class="fas fa-pencil-alt text-xs text-gray-400 hover:text-[#14C0BB] cursor-pointer" onclick="window.openEditTarifModal('${p.id}', ${tarifHoraire})"></i>` : ''}
                                    </div>
                                    <div class="text-2xl font-black text-gray-900 mt-0.5">${tarifAffichage}</div>
                                </div>

                                <hr class="border-gray-100 my-1">

                                <div class="flex flex-col gap-3">
                                    <div class="flex items-center justify-between mb-1">
                                        <h4 class="text-[11px] font-bold text-gray-400 uppercase tracking-wider">${estMonProfil ? 'Mon planning hebdomadaire' : 'Planning hebdomadaire'}</h4>
                                        ${estMonProfil ? `<i class="fas fa-pencil-alt text-xs text-gray-400 hover:text-[#14C0BB] cursor-pointer" onclick="window.openEditPlanningModal('${p.id}')"></i>` : ''}
                                    </div>
                                    ${planningHTML}
                                </div>

                                <hr class="border-gray-100 my-1">

                                <div class="flex flex-col gap-3 text-xs text-gray-500 mb-1">
                                    <div class="flex items-center gap-2.5"><i class="fas fa-id-card text-[#14C0BB] text-sm w-4 text-center"></i> <span>Identité vérifiée</span></div>
                                    <div class="flex items-center gap-2.5"><i class="fas fa-clipboard-check text-[#14C0BB] text-sm w-4 text-center"></i> <span>Antécédents contrôlés</span></div>
                                    <div class="flex items-center gap-2.5"><i class="fas fa-certificate text-[#14C0BB] text-sm w-4 text-center"></i> <span>Artisan certifié Fixly</span></div>
                                </div>

                                <hr class="border-gray-100 my-1">
                                ` : `
                                <div class="text-center p-3 bg-blue-50 border border-blue-100 rounded-2xl text-xs text-blue-800 font-medium mb-2">
                                    <i class="fas fa-info-circle mr-1"></i> Profil Client Fixly
                                </div>
                                `}

                                ${!estMonProfil ? `
                                    ${estUnPro ? `
                                    <button class="w-full py-3 bg-[#14C0BB] hover:bg-[#11a9a5] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm mb-2 text-sm" onclick="window.openBookingModal('${p.id}')">
                                        <i class="far fa-calendar-plus"></i> <span>Prendre Rendez-vous</span>
                                    </button>
                                    ` : ''}

                                    <button class="w-full py-3 bg-teal-50 hover:bg-teal-100 text-[#14C0BB] font-bold rounded-xl flex items-center justify-center gap-2 transition-all mb-2 text-sm" onclick="window.openChatWithPro('${p.id}')">
                                        <i class="fas fa-comments"></i> <span>Envoyer un message</span>
                                    </button>

                                    ${estUnPro ? `
                                    <div id="phoneBlock" class="flex flex-col gap-2">
                                        ${!session ? `
                                        <button class="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl flex items-center justify-center gap-2 transition-all text-sm" onclick="window.openModal('login')">
                                            <i class="fas fa-lock"></i> <span>Connectez-vous pour voir le numéro</span>
                                        </button>
                                        ` : !p.telephone ? `
                                        <div class="w-full py-3 bg-gray-50 text-gray-400 font-semibold rounded-xl flex items-center justify-center gap-2 text-sm border border-gray-100">
                                            <i class="fas fa-phone-slash"></i> <span>Numéro non renseigné</span>
                                        </div>
                                        ` : `
                                        <button class="w-full py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl flex items-center justify-center gap-2 transition-all text-sm" onclick="window.revealProPhone('${String(p.telephone).replace(/[^0-9+ ]/g, '')}')">
                                            <i class="fas fa-eye"></i> <span>Voir le numéro</span>
                                        </button>
                                        `}
                                    </div>
                                    ` : ''}
                                ` : `
                                    <div class="text-center p-4 bg-teal-50 border border-teal-100 rounded-2xl text-xs text-teal-800 font-medium">
                                        <i class="fas fa-user-shield mr-1"></i> Vous consultez votre espace personnel.
                                    </div>
                                `}

                            </div>
                        </div>

                    </div>
                </div>
            </div>
`;

    } catch (err) {
        console.error("Erreur d'affichage profil pro :", err.message);
        document.getElementById('servicePage').classList.remove('open');
        document.body.style.overflow = 'auto';
    }
};

 window.openEditProfileModal = async function(proId, estUnPro) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    const { data: p } = await supabase.from('profils').select('id, nom_complet, telephone, role, region, service_principal, experience_annees, tarif_horaire, biographie, planning, avatar_url, verified, created_at').eq('id', proId).single();

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = 'Modifier mon profil';
    content.innerHTML = `
        <div class="flex flex-col gap-4">
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Mon nom complet</label>
                <input type="text" id="editNom" class="form-input" value="${p.nom_complet || ''}">
            </div>

            ${estUnPro ? `
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Mon métier principal</label>
                <input type="text" id="editMetier" class="form-input" value="${p.service_principal || ''}" placeholder="ex: Plomberie">
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Mon expérience (Années)</label>
                <input type="number" id="editExp" class="form-input" value="${p.experience_annees || 0}">
            </div>
            ` : ''}

            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Ma description (À propos)</label>
                <textarea id="editBio" class="form-input" rows="4">${p.biographie || ''}</textarea>
            </div>
            <button type="button" onclick="window.handleEditProfileSubmit('${proId}')" class="btn-primary w-full mt-2">
                Enregistrer les modifications
            </button>
        </div>
    `;
};

window.handleEditProfileSubmit = async function(proId) {
    try {
        const estUnPro = !!document.getElementById('editMetier');

        const updateData = {
            nom_complet: document.getElementById('editNom').value,
            biographie: document.getElementById('editBio').value
        };

        if (estUnPro) {
            updateData.service_principal = document.getElementById('editMetier').value;
            updateData.experience_annees = parseInt(document.getElementById('editExp').value) || 0;
        }

        const { error } = await supabase.from('profils').update(updateData).eq('id', proId);

        if (error) throw error;

        window.showToast("Profil enregistré !");
        window.closeModal();

        await window.openProProfile(proId);
        if (window.renderProfiles) window.renderProfiles();
    } catch (err) {
        window.showToast("Erreur sauvegarde : " + err.message);
    }
};

 window.openEditTarifModal = function(proId, currentTarif) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = 'Modifier mon tarif';
    content.innerHTML = `
        <div class="flex flex-col gap-4">
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Mon tarif horaire (DZD/h)</label>
                <input type="number" id="newTarifInput" class="form-input" value="${currentTarif}" min="0">
            </div>
            <button type="button" onclick="window.handleEditTarifSubmit('${proId}')" class="btn-primary w-full mt-2">
                Mettre à jour mon tarif
            </button>
        </div>
    `;
};

window.handleEditTarifSubmit = async function(proId) {
    try {
        const newTarif = parseFloat(document.getElementById('newTarifInput').value) || 0;
        const { error } = await supabase.from('profils').update({ tarif_horaire: newTarif }).eq('id', proId);

        if (error) throw error;

        window.showToast("Tarif horaire mis à jour !");
        window.closeModal();

        await window.openProProfile(proId);
        if (window.renderProfiles) window.renderProfiles();
    } catch (err) {
        window.showToast("Erreur tarif : " + err.message);
    }
};

 window.openEditPlanningModal = async function(proId) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    const { data: p } = await supabase.from('profils').select('planning').eq('id', proId).single();
    const currentPlanning = p?.planning || { "Lundi - Jeudi": "08:00 - 17:00", "Vendredi": "08:00 - 12:00", "Samedi - Dimanche": "Fermé" };

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = 'Modifier mes horaires';
    content.innerHTML = `
        <div class="flex flex-col gap-4">
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Lundi - Jeudi</label>
                <input type="text" id="planWeek" class="form-input" value="${currentPlanning["Lundi - Jeudi"] || ''}">
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Vendredi</label>
                <input type="text" id="planFri" class="form-input" value="${currentPlanning["Vendredi"] || ''}">
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Samedi - Dimanche</label>
                <input type="text" id="planWeekend" class="form-input" value="${currentPlanning["Samedi - Dimanche"] || ''}">
            </div>
            <button type="button" onclick="window.handleEditPlanningSubmit('${proId}')" class="btn-primary w-full mt-2">
                Mettre à jour mon planning
            </button>
        </div>
    `;
};

window.handleEditPlanningSubmit = async function(proId) {
    try {
        const newPlanning = {
            "Lundi - Jeudi": document.getElementById('planWeek').value,
            "Vendredi": document.getElementById('planFri').value,
            "Samedi - Dimanche": document.getElementById('planWeekend').value
        };
        const { error } = await supabase.from('profils').update({ planning: newPlanning }).eq('id', proId);

        if (error) throw error;

        window.showToast("Planning de travail mis à jour !");
        window.closeModal();

        await window.openProProfile(proId);
        if (window.renderProfiles) window.renderProfiles();
    } catch (err) {
        window.showToast("Erreur planning : " + err.message);
    }
};

window.revealProPhone = function(phoneNumber) {
    const container = document.getElementById('phoneBlock');
    if (!container) return;
    container.innerHTML = `
        <div class="text-center p-3 bg-gray-50 border border-gray-100 rounded-xl font-bold text-lg text-gray-800 tracking-wide mb-1">
            <i class="fas fa-phone-alt mr-2 text-[#14C0BB]"></i> ${phoneNumber}
        </div>
        <a href="tel:${phoneNumber}" class="w-full py-3 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm text-center" style="background-color: #10B981;">
            <i class="fas fa-phone"></i> <span>Appeler le prestataire</span>
        </a>
    `;
};

function phoneCardHTML(session, p) {
    if (!session) {
        return `
            <button type="button" onclick="event.stopPropagation(); window.openModal('login')" class="mt-3 w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all">
                <i class="fas fa-lock"></i> <span>Connectez-vous pour voir le numéro</span>
            </button>`;
    }
    if (!p.telephone) return '';
    const tel = String(p.telephone).replace(/[^0-9+ ]/g, '');
    return `
        <button type="button" onclick="event.stopPropagation(); window.revealCardPhone(this, '${tel}')" class="mt-3 w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg flex items-center justify-center gap-2 transition-all">
            <i class="fas fa-eye"></i> <span>Voir le numéro</span>
        </button>`;
}

window.revealCardPhone = function(btn, tel) {
    const lien = document.createElement('a');
    lien.href = `tel:${tel}`;
    lien.className = 'mt-3 w-full py-2 bg-teal-50 text-[#14C0BB] text-xs font-bold rounded-lg flex items-center justify-center gap-2';
    lien.addEventListener('click', e => e.stopPropagation());
    lien.innerHTML = `<i class="fas fa-phone-alt"></i> <span></span>`;
    lien.querySelector('span').textContent = tel;
    btn.replaceWith(lien);
};

window.renderProfiles = async function(motCle = '') {
    const grid = document.getElementById('profilesGrid');
    if (!grid) return;

    try {
        const { data: { session } } = await getSessionCached();
        let { data: dbProfiles, error } = await supabase
            .from('profils')
            .select(colonnesProfil(session, 'services(*), avis!prestataire_id(note)'))
            .in('role', ['prestataire', 'pro', 'artisan'])
            .limit(24);

        if (error) throw error;

        ajouterVillesRecherche((dbProfiles || []).map(p => p.region));

        const prosAvecNotes = (dbProfiles || []).map(p => {
            const total = p.avis?.reduce((sum, a) => sum + a.note, 0) || 0;
            p.noteMoyenne = p.avis?.length > 0 ? (total / p.avis.length) : 0;
            return p;
        });

        let filtrés = prosAvecNotes;

        if (motCle) {
            const cleanKey = motCle.toLowerCase();
            filtrés = filtrés.filter(p =>
                p.nom_complet.toLowerCase().includes(cleanKey) ||
                (p.services && p.services.some(s => s.titre.toLowerCase().includes(cleanKey) || s.categorie.toLowerCase().includes(cleanKey)))
            );
        }

        filtrés.sort((a, b) => b.noteMoyenne - a.noteMoyenne);

        const top4Pros = filtrés.slice(0, 4);

        if (top4Pros.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200 w-full">
                    <i class="fas fa-users-slash text-2xl text-gray-300 mb-2"></i>
                    <p class="text-sm text-gray-400 font-medium">Aucun prestataire disponible pour le moment.</p>
                </div>`;
            return;
        }

        grid.innerHTML = top4Pros.map((p, i) => {
            const mainService = p.services && p.services[0] ? p.services[0] : null;
            const metierAffichage = p.service_principal || (mainService ? mainService.titre : 'Prestataire Général');
            const categorieAffichage = mainService ? mainService.categorie : 'Général';
            const tarifHoraireBrut = p.tarif_horaire || (mainService ? mainService.tarif_horaire : null);
            const tarifAffichage = tarifHoraireBrut ? `${tarifHoraireBrut} DZD/h` : 'Sur devis';
            const nbAvis = p.avis ? p.avis.length : 0;
            const noteScore = nbAvis > 0 ? p.noteMoyenne.toFixed(1) : 'Nouveau';

            return `
                <div class="profile-card tilt-3d reveal" style="transition-delay:${Math.min(i * .07, .35)}s; cursor: pointer;" onclick="window.openProProfile('${p.id}')">
                    <div class="profile-photo-area">
                        <img src="${p.avatar_url || getDefaultAvatar(p.id)}" alt="${p.nom_complet}" loading="lazy" decoding="async">
                        <div class="profile-verified-badge"><i class="fas fa-certificate"></i> Pro Vérifié</div>
                        <div class="profile-overlay"><h3>${p.nom_complet}</h3><p>${metierAffichage}</p></div>
                    </div>
                    <div class="profile-body">
                        <div class="flex items-center gap-3 mb-3">
                            <div class="flex items-center gap-1">
                                <i class="fas fa-star text-xs text-orange-400"></i>
                                <span class="text-sm font-bold text-gray-900">${noteScore}</span>
                                <span class="text-xs text-gray-400">(${nbAvis} avis)</span>
                            </div>
                            <span class="text-xs text-gray-500"><i class="fas fa-location-dot mr-1"></i>${p.region || 'Tizi Ouzou'}</span>
                        </div>
                        <div class="flex flex-wrap gap-1.5 mb-3">
                            <span class="text-xs px-2.5 py-1 bg-gray-100 text-gray-600 rounded-md font-medium">${categorieAffichage}</span>
                        </div>
                        <div class="flex items-center justify-between mb-1">
                            <span class="text-xs text-gray-500"><i class="fas fa-briefcase mr-1"></i>Disponible</span>
                            <span class="text-sm font-bold text-gray-900">${tarifAffichage}</span>
                        </div>
                        ${phoneCardHTML(session, p)}
                    </div>
                </div>
            `;
        }).join('');

        requestAnimationFrame(() => {
            if (grid.querySelectorAll('.reveal').length > 0 && observer) {
                grid.querySelectorAll('.reveal').forEach(el => observer.observe(el));
            }
            if (applyTilt3D) applyTilt3D(grid.querySelectorAll('.profile-card'));
        });

    } catch (err) {
        console.error("Erreur Supabase Profils :", err.message);
    }
};

window.showAllTopPros = async function() {
    const page = document.getElementById('servicePage');
    if (!page) return;

    page.innerHTML = `<div class="flex items-center justify-center h-screen bg-white"><i class="fas fa-spinner animate-spin text-4xl text-[#14C0BB]"></i></div>`;
    page.classList.add('open');
    document.body.style.overflow = 'hidden';

    try {
        const { data: { session } } = await getSessionCached();
        let { data: dbProfiles, error } = await supabase
            .from('profils')
            .select(colonnesProfil(session, 'services(*), avis!prestataire_id(note)'))
            .in('role', ['prestataire', 'pro', 'artisan']);

        if (error) throw error;

        const filtrés = (dbProfiles || []).map(p => {
            const total = p.avis?.reduce((sum, a) => sum + a.note, 0) || 0;
            p.noteMoyenne = p.avis?.length > 0 ? (total / p.avis.length) : 0;
            return p;
        });

        filtrés.sort((a, b) => b.noteMoyenne - a.noteMoyenne);

        page.innerHTML = `
            <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
                <button class="mb-6 px-4 py-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 rounded-xl font-semibold text-sm transition-all shadow-sm" onclick="document.getElementById('servicePage').classList.remove('open'); document.body.style.overflow='auto';">
                    <i class="fas fa-arrow-left mr-2"></i> Retour à l'accueil
                </button>
                <h1 class="text-3xl font-black text-gray-900 mb-2">Nos Prestataires (<span class="text-[#14C0BB]">${filtrés.length}</span>)</h1>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
                    ${filtrés.map(p => {
                        const mainService = p.services?.[0];
                        const nbAvis = p.avis ? p.avis.length : 0;
                        const noteScore = nbAvis > 0 ? p.noteMoyenne.toFixed(1) : 'Nouveau';

                        return `
                            <div class="profile-card tilt-3d" style="cursor: pointer;" onclick="window.openProProfile('${p.id}')">
                                <div class="profile-photo-area">
                                    <img src="${p.avatar_url || getDefaultAvatar(p.id)}" loading="lazy" decoding="async">
                                </div>
                                <div class="profile-body">
                                    <div class="flex items-center gap-1 mb-2">
                                        <i class="fas fa-star text-xs text-orange-400"></i>
                                        <span class="text-sm font-bold">${noteScore}</span>
                                        <span class="text-xs text-gray-400">(${nbAvis} avis)</span>
                                    </div>
                                    <div class="text-sm font-bold text-gray-900">${p.nom_complet}</div>
                                    <div class="text-xs text-gray-400">${p.service_principal || mainService?.titre || 'Artisan'}</div>
                                    ${phoneCardHTML(session, p)}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
        if (applyTilt3D) applyTilt3D(page.querySelectorAll('.profile-card'));
    } catch (err) {
        console.error(err);
        document.getElementById('servicePage').classList.remove('open');
        document.body.style.overflow = 'auto';
    }
};
