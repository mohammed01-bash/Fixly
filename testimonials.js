import { supabase, getSessionCached } from './app.js';

let testimonialsInterval;

window.renderTestimonials = async function() {    const grid = document.getElementById('testimonialsGrid');
    if (!grid) return;

    try {
        if (testimonialsInterval) clearInterval(testimonialsInterval);

        const { data: dbAvis, error } = await supabase
            .from('avis')
            .select('note, commentaire, profils!client_id (nom_complet)')
            .order('created_at', { ascending: false })
            .limit(24);

if (error) throw error;

if (!dbAvis || dbAvis.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center text-gray-400 py-6">Aucun avis pour le moment.</div>`;
    return;
}

        function rotateReviews() {
    const batch = [...dbAvis].sort(() => 0.5 - Math.random()).slice(0, 3);
    grid.innerHTML = batch.map(t => {
         const nomClient = t.profils ? (t.profils.nom_complet || 'Utilisateur Fixly') : 'Utilisateur Fixly';
        return `
                    <div class="testimonial-card shadow-sm" style="opacity:0; transform:scale(0.96); animation: fadeInScale 0.5s cubic-bezier(0.25, 1, 0.5, 1) forwards;">
                        <span class="quote-mark text-gray-100">"</span>
                        <p class="text-sm mb-6 relative z-10 text-gray-600">${t.commentaire}</p>
                        <div class="flex items-center gap-1 mb-4">
                            ${Array(t.note).fill('<i class="fas fa-star text-xs text-[#14C0BB]"></i>').join('')}
                        </div>
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full bg-[#E6F8F8] text-[#14C0BB] flex items-center justify-center font-bold text-sm">${nomClient.charAt(0)}</div>
                            <div>
                                <div class="text-sm font-bold text-gray-900">${nomClient}</div>
                                <div class="text-xs text-gray-500">Client Vérifié</div>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }

        rotateReviews();
        testimonialsInterval = setInterval(() => { if (!document.hidden) rotateReviews(); }, 15000);
    } catch (err) {
        console.error("Erreur avis :", err.message);
    }
}
window.showAllReviews = async function() {
    const page = document.getElementById('servicePage');
    if (!page) return;

    page.innerHTML = `
        <div class="max-w-7xl mx-auto px-6 py-12 pt-24"><h1 class="text-3xl font-black text-gray-900 mb-2">Tous les avis clients</h1><div class="text-center py-12 text-gray-400"><i class="fas fa-spinner animate-spin text-3xl text-[#14C0BB]"></i></div></div>
    `;
    page.classList.add('open');
    document.body.style.overflow = 'hidden';

    try {
        const { data: dbAvis, error } = await supabase
    .from('avis')
    .select(`note, commentaire, profils!client_id (nom_complet), prestataire:profils!prestataire_id (nom_complet)`);

if (error) throw error;

page.innerHTML = `
            <div class="max-w-7xl mx-auto px-6 py-12 pt-24">
                <button class="mb-6 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl font-semibold text-sm transition-all"
onclick="document.getElementById('servicePage').classList.remove('open'); document.body.style.overflow='auto';"">
                    <i class="fas fa-arrow-left mr-2"></i> Retour à l'accueil
                </button>
                <h1 class="text-3xl font-black text-gray-900 mb-2">Tous les avis clients (<span class="text-[#14C0BB]">${dbAvis.length}</span>)</h1>
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                    ${dbAvis.map(t => {
                    const nomClient = t.profils ? (t.profils.nom_complet || 'Utilisateur') : 'Utilisateur';
                    const nomPro = t.prestataire ? (t.prestataire.nom_complet || 'un pro') : 'un pro';
                    return `
                                <div class="testimonial-card border border-gray-100 shadow-sm">
                                <p class="text-sm mb-4 text-gray-600">"${t.commentaire}"</p>
                                <p class="text-xs text-gray-400 mb-4">Pour : <strong>${nomPro}</strong></p>
                                <div class="flex items-center gap-1 mb-4">${Array(t.note).fill('<i class="fas fa-star text-xs text-[#14C0BB]"></i>').join('')}</div>
                                <div class="text-sm font-bold text-gray-900">${nomClient}</div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    } catch (err) {
        console.error(err.message);
        window.closeSearchPage();
    }
};
window.ouvrirListeAvis = async function(proId) {
    const container = document.getElementById('listeAvisContainer');
    const modal = document.getElementById('modalLireAvis');

     container.innerHTML = `<div class="text-center text-gray-400 py-8"><i class="fas fa-spinner fa-spin text-2xl mb-2"></i><br>Chargement des avis...</div>`;
    modal.classList.remove('hidden');

     const { data: avis, error } = await supabase
        .from('avis')
        .select('note, commentaire, created_at, client:profils!avis_client_id_fkey(nom_complet)')
        .eq('prestataire_id', proId)
        .order('created_at', { ascending: false });

     if (error) {
        console.error("Détail de l'erreur Supabase :", error);
        container.innerHTML = `
            <div class="text-center text-red-500 py-8 text-sm font-semibold">
                <i class="fas fa-exclamation-circle text-2xl mb-2 block"></i>
                Impossible de charger les avis.
                <span class="block text-xs text-gray-400 font-normal mt-1">Code: ${error.code} - ${error.message}</span>
            </div>`;
        return;
    }

     if (!avis || avis.length === 0) {
        container.innerHTML = `
            <div class="text-center text-gray-500 py-8 flex flex-col items-center gap-3">
                <i class="fas fa-comment-slash text-4xl text-gray-300"></i>
                <p class="text-sm font-medium">Aucun avis pour le moment.</p>
            </div>`;
    } else {
        container.innerHTML = avis.map(a => {
             let starsHtml = '';
            for (let i = 1; i <= 5; i++) {
                starsHtml += i <= a.note
                    ? `<i class="fas fa-star text-orange-400"></i>`
                    : `<i class="fas fa-star text-gray-300"></i>`;
            }

             const dateAvis = a.created_at ? new Date(a.created_at).toLocaleDateString('fr-FR') : 'Date inconnue';

            const nomClient = a.client ? (a.client.nom_complet || 'Client anonyme') : 'Client anonyme';
            const commentaireTexte = a.commentaire ? a.commentaire : '<span class="italic text-gray-400 text-xs">Aucun commentaire écrit.</span>';

            return `
                <div class="bg-gray-50 p-4 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <h4 class="font-bold text-gray-800 text-sm">${nomClient}</h4>
                            <span class="text-xs text-gray-500">${dateAvis}</span>
                        </div>
                        <div class="flex gap-1 text-xs">
                            ${starsHtml}
                        </div>
                    </div>
                    <p class="text-sm text-gray-700 mt-2">${commentaireTexte}</p>
                </div>
            `;
        }).join('');
    }
};

 window.soumettreAvis = async function(proId, clientId, note, commentaire) {
    if (!clientId || clientId === "undefined" || clientId === "null") {
        window.showToast("Action impossible : vous devez être connecté.");
        return;
    }

    const { error } = await supabase
        .from('avis')
        .insert([
            { prestataire_id: proId, client_id: clientId, note: note, commentaire: commentaire }
        ]);

    if (!error) {
         const modalEcrire = document.getElementById('modalEcrireAvis');
        if (modalEcrire) {
            modalEcrire.classList.add('hidden');
        }

         window.showToast("Merci pour votre évaluation !");

         window.openProProfile(proId);
    } else {
        console.error("Erreur lors de la soumission :", error.code, error.message);
        const msg = (error.message || '').toLowerCase();
        if (error.code === '23505') {
            window.showToast("Vous avez déjà évalué ce prestataire.");
        } else if (error.code === '42501' || msg.includes('row-level security') || msg.includes('policy')) {
            window.showToast("Vous ne pouvez évaluer qu'après une prestation terminée.");
        } else if (error.code === '23514') {
            window.showToast("Avis invalide : vérifiez la note et le commentaire.");
        } else {
            window.showToast("Impossible d'enregistrer votre avis : " + error.message);
        }
    }
};
window.validerEnvoiAvis = async function() {
    const proId = document.getElementById('avisProId').value;
    const note = parseInt(document.getElementById('noteFinale').value);
    const commentaire = document.getElementById('avisCommentaire').value;

     const { data: { session } } = await getSessionCached();
    const user = session?.user;

    if (!user) {
        window.showToast("Vous devez être connecté pour laisser un avis !");
        return;
    }

    if (note === 0) {
        window.showToast("Veuillez attribuer une note avec les étoiles avant de publier.");
        return;
    }

     await window.soumettreAvis(proId, user.id, note, commentaire);
};


window.ouvrirAjoutAvis = function(proId) {
     document.getElementById('noteFinale').value = "0";
    document.getElementById('avisCommentaire').value = "";
    document.getElementById('avisProId').value = proId;

     const stars = document.querySelectorAll('#starRatingContainer i');
    stars.forEach(s => {
        s.classList.remove('text-orange-400');
        s.classList.add('text-gray-300');
    });

     document.getElementById('modalEcrireAvis').classList.remove('hidden');
};

const starContainer = document.getElementById('starRatingContainer');

if (starContainer) {
    const stars = starContainer.querySelectorAll('i');
    const noteInput = document.getElementById('noteFinale');
    const rafraichirEtoiles = (noteMax) => {
        stars.forEach(s => {
            const valeurEtoile = parseInt(s.getAttribute('data-value') || '0', 10);
            if (valeurEtoile <= noteMax) {
                s.classList.remove('text-gray-300');
                s.classList.add('text-orange-400');
            } else {
                s.classList.remove('text-orange-400');
                s.classList.add('text-gray-300');
            }
        });
    };

     stars.forEach(star => {
        star.addEventListener('mouseover', () => {
            const val = parseInt(star.getAttribute('data-value') || '0', 10);
            rafraichirEtoiles(val);
        });

        star.addEventListener('click', () => {
            const val = parseInt(star.getAttribute('data-value') || '0', 10);
            noteInput.value = val;
            rafraichirEtoiles(val);
        });
    });

     starContainer.addEventListener('mouseleave', () => {
        const noteSauvegardee = parseInt(noteInput.value || '0', 10);
        rafraichirEtoiles(noteSauvegardee);
    });
}
