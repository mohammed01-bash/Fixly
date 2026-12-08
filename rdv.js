 import { supabase, getSessionCached } from './app.js';


 window.openBookingModal = async function(prestataireId) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    const { data: { session } } = await getSessionCached();
    if (!session) {
        window.showToast("Veuillez vous connecter pour prendre rendez-vous.");
        if (window.openModal) window.openModal('login');
        return;
    }

    const { data: pro } = await supabase.from('profils').select('nom_complet').eq('id', prestataireId).single();

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = `Demander un rendez-vous`;
    content.innerHTML = `
        <div class="flex flex-col gap-4">
            <p class="text-xs font-semibold text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-100">
                <i class="fas fa-info-circle text-[#14C0BB] mr-1.5"></i> Vous formulez une demande d'intervention auprès de <span class="text-gray-900 font-bold">${pro?.nom_complet || 'cet artisan'}</span>.
            </p>

            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Date souhaitée</label>
                    <input type="date" id="rdvDate" class="form-input" required>
                </div>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Heure de début</label>
                    <input type="time" id="rdvHeure" class="form-input" required>
                </div>
            </div>

            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Adresse complète (Lieu du travail)</label>
                <input type="text" id="rdvAdresse" class="form-input" placeholder="ex: Cité 200 logements, Hasnaoua, Tizi Ouzou" required>
            </div>

            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Description de la demande / Panne</label>
                <textarea id="rdvDescription" class="form-input" rows="4" placeholder="Décrivez précisément les travaux à réaliser ou le problème rencontré..."></textarea>
            </div>

            <button type="button" onclick="window.handleBookingSubmit('${prestataireId}', '${session.user.id}')" class="btn-primary w-full mt-2">
                Confirmer ma demande de rendez-vous
            </button>
        </div>
    `;
};

 window.handleBookingSubmit = async function(prestataireId, clientId) {
    const inputDate = document.getElementById('rdvDate');
    const inputHeure = document.getElementById('rdvHeure');
    const inputAdresse = document.getElementById('rdvAdresse');
    const inputDesc = document.getElementById('rdvDescription');

    if (!inputDate || !inputHeure || !inputAdresse || !inputDesc) return;

    const date_rdv = inputDate.value;
    const heure_rdv = inputHeure.value;
    const adresse = inputAdresse.value.trim();
    const description = inputDesc.value.trim();

    if (!date_rdv || !heure_rdv || !adresse) {
        window.showToast("Veuillez remplir la date, l'heure et l'adresse.");
        return;
    }

    window.showToast("Transmission de votre demande...");

    try {
        const { error } = await supabase
            .from('rendezvous')
            .insert([
                {
                    client_id: clientId,
                    prestataire_id: prestataireId,
                    date_rdv,
                    heure_rdv,
                    adresse,
                    description,
                    statut: 'en_attente'
                }
            ]);

        if (error) throw error;

        window.showToast("Demande de rendez-vous envoyée avec succès !");
        window.closeModal();

    } catch (err) {
        console.error("Erreur création RDV :", err.message);
        window.showToast("Impossible d'envoyer la demande : " + err.message);
    }
};


window.openNotificationsModal = async function(userId, role) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

     const badge = document.getElementById('notificationBadge') || document.getElementById('notificationDot') || document.querySelector('.notification-badge');
    if (badge) badge.style.display = 'none';

     localStorage.setItem(`rdv_lu_timestamp_${userId}`, new Date().toISOString());

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = role === 'prestataire' ? "Suivi des chantiers reçus" : "Suivi de mes demandes envoyées";
    content.innerHTML = `<div class="text-center py-4"><i class="fas fa-spinner animate-spin text-2xl text-[#14C0BB]"></i></div>`;

    try {
        let query = supabase.from('rendezvous').select('*, client:client_id(nom_complet), prestataire:prestataire_id(nom_complet)');

        if (role === 'prestataire') {
            query = query.eq('prestataire_id', userId).in('statut', ['en_attente', 'accepte']);
        } else {
            query = query.eq('client_id', userId).in('statut', ['en_attente', 'accepte', 'refuse']);
        }

        const { data: list, error } = await query.order('created_at', { ascending: false });
        if (error) throw error;

        if (!list || list.length === 0) {
            content.innerHTML = `
                <div class="text-center py-6 text-xs text-gray-400 font-medium">
                    <i class="far fa-folder-open text-xl block mb-2 text-gray-300"></i> Aucune demande active pour le moment.
                </div>
            `;
            return;
        }

        content.innerHTML = list.map(r => {
            let badgeStyle = "";
            let statutTexte = "";

            if (r.statut === 'en_attente') {
                badgeStyle = "text-amber-600 bg-amber-50 border border-amber-100";
                statutTexte = "En attente";
            } else if (r.statut === 'accepte') {
                badgeStyle = "text-emerald-600 bg-emerald-50 border border-emerald-100";
                statutTexte = "Accepté";
            } else if (r.statut === 'refuse') {
                badgeStyle = "text-red-600 bg-red-50 border border-red-100";
                statutTexte = "Refusé";
            }

            if (role === 'prestataire') {
                const estEnAttente = r.statut === 'en_attente';
                return `
                    <div class="border border-gray-100 rounded-2xl p-4 bg-gray-50/50 flex flex-col gap-3 mb-3 text-xs">
                        <div class="flex justify-between items-center">
                            <span class="font-bold text-gray-900 text-sm">${r.client?.nom_complet || 'Client Anonyme'}</span>
                            <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-md ${badgeStyle}">${statutTexte}</span>
                        </div>
                        <p class="text-gray-500"><i class="far fa-calendar mr-1.5"></i>Le ${r.date_rdv} à ${r.heure_rdv}</p>
                        <p class="text-gray-500"><i class="fas fa-map-marker-alt mr-1.5"></i>${r.adresse}</p>
                        <p class="text-gray-600 bg-white p-2.5 rounded-xl border border-gray-50 leading-relaxed">${r.description || 'Pas de détails fournis.'}</p>

                        ${estEnAttente ? `
                            <div class="grid grid-cols-2 gap-2 mt-1">
                                <button onclick="window.updateStatusRDV('${r.id}', 'accepte', '${userId}', '${role}')" class="py-2 bg-[#14C0BB] hover:bg-[#11a9a5] text-white font-bold rounded-xl transition-all shadow-sm">Accepter</button>
                                <button onclick="window.updateStatusRDV('${r.id}', 'refuse', '${userId}', '${role}')" class="py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-xl transition-all">Refuser</button>
                            </div>
                        ` : `
                            <div class="text-center p-2 bg-emerald-50/50 text-emerald-800 rounded-xl font-medium text-[11px]">
                                <i class="fas fa-spinner fa-spin mr-1"></i> En attente de la réalisation des travaux par vos soins.
                            </div>
                        `}
                    </div>
                `;
            } else {
                const estAccepte = r.statut === 'accepte';
                const estEnAttente = r.statut === 'en_attente';

                return `
                    <div class="border border-gray-100 rounded-2xl p-4 bg-gray-50/50 flex flex-col gap-2 mb-3 text-xs">
                        <div class="flex justify-between items-center">
                            <span class="font-bold text-gray-900 text-sm">${r.prestataire?.nom_complet || 'Prestataire'}</span>
                            <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-md ${badgeStyle}">${statutTexte}</span>
                        </div>

                        <p class="text-gray-500 font-medium"><i class="far fa-calendar mr-1.5"></i>Prévu le ${r.date_rdv} à ${r.heure_rdv}</p>

                        <p class="text-gray-500 mt-1">
                            ${estEnAttente ? "Votre demande est actuellement entre les mains du professionnel. Vous recevrez une notification dès qu'il l'aura validée." : ''}
                            ${estAccepte ? "Le professionnel a validé votre demande. Une fois les travaux terminés à votre domicile, veuillez clôturer l'intervention." : ''}
                            ${r.statut === 'refuse' ? "Cet artisan n'est pas disponible pour cette date. Votre demande a été classée." : ''}
                        </p>

                        ${estAccepte ? `
                            <button onclick="window.updateStatusRDV('${r.id}', 'termine', '${userId}', '${role}')" class="py-2 mt-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-all shadow-sm">
                                <i class="fas fa-check mr-1"></i> Marquer comme terminé
                            </button>
                        ` : ''}
                    </div>
                `;
            }
        }).join('');

    } catch (err) {
        window.showToast("Erreur chargement notifications : " + err.message);
    }
};

 window.updateStatusRDV = async function(rdvId, newStatus, userId, role) {
     if (newStatus === 'termine') {
        const title = document.getElementById('modalTitle');
        const content = document.getElementById('modalContent');

        title.textContent = "Clôturer l'intervention";
        content.innerHTML = `
            <div class="flex flex-col gap-4 text-xs">
                <p class="text-gray-600 font-medium leading-relaxed bg-emerald-50 text-emerald-800 p-3 rounded-xl border border-emerald-100">
                    <i class="fas fa-circle-check mr-1"></i> Les travaux sont terminés ! Veuillez renseigner le montant final réglé à l'artisan pour clôturer et archiver définitivement ce chantier.
                </p>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Montant total payé (DZD)</label>
                    <input type="number" id="prixFinalChantier" class="form-input" placeholder="ex: 3500" min="0" required>
                </div>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Mode de paiement</label>
                    <select id="modePaiementChantier" class="form-input" required>
                        <option value="" disabled selected>Choisir un moyen de règlement</option>
                        <option value="baridimob">BaridiMob</option>
                        <option value="cib">CIB</option>
                        <option value="edahabia">Edahabia</option>
                        <option value="especes">Espèces</option>
                    </select>
                </div>
                <div class="grid grid-cols-2 gap-2 mt-2">
                    <button onclick="window.soumettreCloturePrix('${rdvId}', '${userId}', '${role}')" class="py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl transition-all shadow-sm text-sm">
                        Confirmer et archiver
                    </button>
                    <button onclick="window.openNotificationsModal('${userId}', '${role}')" class="py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-all text-sm">
                        Annuler
                    </button>
                </div>
            </div>
        `;
        return;
    }

     try {
        const { error } = await supabase.from('rendezvous').update({ statut: newStatus }).eq('id', rdvId);
        if (error) throw error;

        window.showToast(newStatus === 'accepte' ? "Rendez-vous accepté !" : "Demande déclinée.");
        window.closeModal();

        const { data: { session } } = await getSessionCached();
        if (session?.user && window.updateNavbar) window.updateNavbar(session.user);
    } catch (err) {
        window.showToast("Erreur de mise à jour : " + err.message);
    }
};

 window.soumettreCloturePrix = async function(rdvId, userId, role) {
    const inputPrix = document.getElementById('prixFinalChantier');
    const selectPaiement = document.getElementById('modePaiementChantier');
    if (!inputPrix || !selectPaiement) return;

    const prixFinal = parseFloat(inputPrix.value) || 0;

    if (prixFinal <= 0 || isNaN(prixFinal)) {
        window.showToast("Veuillez saisir un montant valide pour archiver le chantier.");
        return;
    }

    const modePaiement = selectPaiement.value;
    if (!['baridimob', 'cib', 'edahabia', 'especes'].includes(modePaiement)) {
        window.showToast("Veuillez choisir le mode de paiement utilisé.");
        return;
    }

    try {
        const { error } = await supabase
            .from('rendezvous')
            .update({ statut: 'termine', prix_final: prixFinal, mode_paiement: modePaiement, statut_paiement: 'paye' })
            .eq('id', rdvId);

        if (error) throw error;

        window.showToast("Chantier clôturé et archivé !");
        window.closeModal();

        const { data: { session } } = await getSessionCached();
        if (session?.user && window.updateNavbar) window.updateNavbar(session.user);
    } catch (err) {
        window.showToast("Erreur lors de la clôture : " + err.message);
    }
};


window.openJobHistoryModal = async function(userId, role) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = "Historique des interventions";
    content.innerHTML = `<div class="text-center py-4"><i class="fas fa-spinner animate-spin text-2xl text-[#14C0BB]"></i></div>`;

    try {
        const { data: list, error } = await supabase
            .from('rendezvous')
            .select('*, client:client_id(nom_complet, service_principal), prestataire:prestataire_id(nom_complet, service_principal)')
            .or(`client_id.eq.${userId},prestataire_id.eq.${userId}`)
            .in('statut', ['termine', 'refuse']);

        if (error) throw error;

        if (!list || list.length === 0) {
            content.innerHTML = `
                <div class="text-center py-6 text-xs text-gray-400 font-medium">
                    <i class="fas fa-history text-xl block mb-2 text-gray-300"></i> Aucun chantier archivé dans votre historique pour le moment.
                </div>
            `;
            return;
        }

        content.innerHTML = list.map(r => {
            const estPresta = r.prestataire_id === userId;
            const tiersNom = estPresta ? (r.client?.nom_complet || 'Client') : (r.prestataire?.nom_complet || 'Artisan');
            const jobType = estPresta ? (r.prestataire?.service_principal || 'Intervention') : (r.prestataire?.service_principal || 'Prestation');
            const estRefuse = r.statut === 'refuse';

            return `
                <div class="border border-gray-100 rounded-2xl p-4 bg-white shadow-sm flex flex-col gap-2 mb-3 text-xs">
                    <div class="flex justify-between items-center border-b border-gray-50 pb-2">
                        <div>
                            <span class="text-gray-400 uppercase tracking-wide font-bold text-[10px] block">${estPresta ? 'Client' : 'Prestataire'}</span>
                            <span class="font-black text-gray-900 text-sm">${tiersNom}</span>
                        </div>
                        <span class="text-[10px] font-bold ${estRefuse ? 'text-red-600 bg-red-50' : 'text-emerald-600 bg-emerald-50'} px-2 py-0.5 rounded-md">
                            ${estRefuse ? 'Refusé' : 'Effectué ✓'}
                        </span>
                    </div>

                    <div class="grid grid-cols-2 gap-2 text-gray-500 pt-1">
                        <div><i class="fas fa-tools mr-1.5 text-gray-400"></i> Spécialité : <span class="text-gray-800 font-medium">${jobType}</span></div>
                        <div><i class="far fa-calendar mr-1.5 text-gray-400"></i> Fait le : <span class="text-gray-800 font-medium">${r.date_rdv}</span></div>
                    </div>

                    ${!estRefuse ? `
                        <div class="flex justify-between items-center bg-gray-50 p-2.5 rounded-xl border border-gray-100 mt-1">
                            <span class="font-bold text-gray-700">Prix total réglé :</span>
                            <span class="font-black text-gray-950 text-sm">${r.prix_final || 0} DZD</span>
                        </div>
                        ${r.mode_paiement ? `
                            <div class="text-[11px] text-gray-500"><i class="fas fa-wallet mr-1.5 text-gray-400"></i> Réglé par : <span class="text-gray-800 font-bold">${({ baridimob: 'BaridiMob', cib: 'CIB', edahabia: 'Edahabia', especes: 'Espèces', cheque: 'Chèque' })[r.mode_paiement] || r.mode_paiement}</span></div>
                        ` : ''}
                    ` : ''}
                </div>
            `;
        }).join('');

    } catch (err) {
        window.showToast("Erreur historique : " + err.message);
    }
};
