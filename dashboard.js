 import { supabase } from './app.js';

const IMAGE_MIME_AUTORISES = ['image/jpeg', 'image/png', 'image/webp'];
function validerImage(file, maxMo) {
    if (!IMAGE_MIME_AUTORISES.includes(file.type)) {
        return `« ${file.name} » : format non autorisé (JPEG, PNG ou WebP uniquement).`;
    }
    if (file.size > maxMo * 1024 * 1024) {
        return `« ${file.name} » : fichier trop volumineux (max ${maxMo} Mo).`;
    }
    return null;
}

const CV_MIME_AUTORISES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];
const CV_EXT_AUTORISEES = ['pdf', 'doc', 'docx'];
function validerCv(file, maxMo = 5) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!CV_EXT_AUTORISEES.includes(ext) || (file.type && !CV_MIME_AUTORISES.includes(file.type))) {
        return `« ${file.name} » : format non autorisé (PDF, DOC ou DOCX uniquement).`;
    }
    if (file.size > maxMo * 1024 * 1024) {
        return `« ${file.name} » : fichier trop volumineux (max ${maxMo} Mo).`;
    }
    return null;
}

window.openEditProfileModal = async function(proId) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

     const { data: p, error } = await supabase.from('profils').select('id, nom_complet, telephone, role, region, service_principal, experience_annees, tarif_horaire, biographie, planning, avatar_url, verified, created_at').eq('id', proId).single();
    if (error) {
        console.error("Erreur de chargement du profil :", error);
        window.showToast("Impossible de charger les données du profil.");
        return;
    }

     document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = 'Personnaliser ma vitrine';
    content.innerHTML = `
        <form id="editProForm" class="flex flex-col gap-4">

             <div class="bg-teal-50/50 p-3 rounded-xl border border-teal-100">
                <label class="text-xs font-bold text-teal-700 uppercase block mb-1">Photo de profil (Avatar)</label>
                <input type="file" id="editAvatar" accept="image/jpeg,image/png,image/webp" class="form-input bg-white text-xs cursor-pointer">
                <span class="text-[10px] text-gray-500 block mt-1">Laissez vide si vous souhaitez conserver votre photo actuelle.</span>
            </div>

             <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Tarif Horaire (DZD/h)</label>
                    <input type="number" id="editTarif" class="form-input" value="${p.tarif_horaire || 0}" required>
                </div>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Expérience (Années)</label>
                    <input type="number" id="editExp" class="form-input" value="${p.experience_annees || 0}" required>
                </div>
            </div>

             <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Description (À propos)</label>
                <textarea id="editBio" class="form-input" rows="4" placeholder="Décrivez votre savoir-faire...">${p.biographie || ''}</textarea>
            </div>

             <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Ajouter des photos de chantiers</label>
                <div class="border-2 border-dashed border-gray-200 hover:border-[#14C0BB] rounded-2xl p-4 text-center cursor-pointer relative bg-gray-50/50 transition-colors">
                    <input type="file" id="portfolioFiles" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept="image/jpeg,image/png,image/webp" multiple onchange="document.getElementById('portfolioText').textContent = this.files.length + ' image(s) sélectionnée(s)'">
                    <i class="fas fa-images text-2xl text-gray-400 mb-1"></i>
                    <p class="text-xs text-gray-500 font-medium" id="portfolioText">Cliquez pour ajouter une ou plusieurs photos</p>
                </div>
            </div>

             <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Justificatif professionnel / CV</label>
                <input type="file" id="dashCvInput" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" class="form-input bg-white text-xs cursor-pointer">
                <span class="text-[10px] text-gray-500 block mt-1">PDF, DOC ou DOCX (max 5 Mo). Remplace le CV actuel s'il existe.</span>
            </div>

             <button type="submit" class="btn-primary w-full mt-2 flex items-center justify-center gap-2" style="height: 46px;">
                <i class="fas fa-save"></i> <span>Enregistrer les modifications</span>
            </button>
        </form>
    `;

     document.getElementById('editProForm').addEventListener('submit', (e) => handleSaveProfile(e, proId));
};

async function handleSaveProfile(e, proId) {
    e.preventDefault();
    window.showToast("Sauvegarde en cours...");

    const tarif = parseFloat(document.getElementById('editTarif').value) || 0;
    const exp = parseInt(document.getElementById('editExp').value) || 0;
    const bio = document.getElementById('editBio').value.trim();

    const avatarInput = document.getElementById('editAvatar');
    const fileInput = document.getElementById('portfolioFiles');

    if (avatarInput.files && avatarInput.files.length > 0) {
        const erreur = validerImage(avatarInput.files[0], 2);
        if (erreur) { window.showToast(erreur); return; }
    }
    for (const file of (fileInput.files || [])) {
        const erreur = validerImage(file, 5);
        if (erreur) { window.showToast(erreur); return; }
    }
    const cvInput = document.getElementById('dashCvInput');
    const cvFile = cvInput?.files && cvInput.files.length > 0 ? cvInput.files[0] : null;
    if (cvFile) {
        const erreur = validerCv(cvFile, 5);
        if (erreur) { window.showToast(erreur); return; }
    }

     const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Traitement...';

    try {
         let newAvatarUrl = null;
        if (avatarInput.files && avatarInput.files.length > 0) {
            const avatarFile = avatarInput.files[0];
            const fileExt = avatarFile.name.split('.').pop();
            const fileName = `${proId}/avatar_${Date.now()}.${fileExt}`;
             const { error: uploadErr } = await supabase.storage.from('avatars').upload(fileName, avatarFile);
            if (uploadErr) throw uploadErr;

             const { data } = supabase.storage.from('avatars').getPublicUrl(fileName);
            newAvatarUrl = data.publicUrl;
        }

        let newCvPath = null;
        if (cvFile) {
            const cvExt = cvFile.name.split('.').pop().toLowerCase();
            const cvName = `${proId}_cv.${cvExt}`;
            const { error: cvUploadErr } = await supabase.storage
                .from('cv_bucket')
                .upload(cvName, cvFile, { upsert: true });
            if (cvUploadErr) throw cvUploadErr;
            newCvPath = cvName;
        }

         const updateData = { tarif_horaire: tarif, experience_annees: exp, biographie: bio };
         if (newAvatarUrl) updateData.avatar_url = newAvatarUrl;
         if (newCvPath) updateData.cv_file_path = newCvPath;

        const { error: updateError } = await supabase.from('profils').update(updateData).eq('id', proId);
        if (updateError) throw updateError;


         if (fileInput.files && fileInput.files.length > 0) {
            for (let i = 0; i < fileInput.files.length; i++) {
                const file = fileInput.files[i];
                const fileExt = file.name.split('.').pop();
                const fileName = `${proId}/realisation_${Date.now()}_${i}.${fileExt}`;

                 const { error: uploadError } = await supabase.storage.from('realisations').upload(fileName, file);

                if (!uploadError) {
                     const { data } = supabase.storage.from('realisations').getPublicUrl(fileName);

                    await supabase.from('realisations').insert([
                        { profil_id: proId, image_url: data.publicUrl, titre: 'Chantier récent' }
                    ]);
                } else {
                    console.error("Erreur upload réalisation :", uploadError.message);
                }
            }
        }

         window.showToast("Votre vitrine a été mise à jour avec succès !");

         const modalOverlay = document.getElementById('modalOverlay');
        const modalBox = document.getElementById('modalBox');
        if (modalOverlay) modalOverlay.classList.remove('open');
        if (modalBox) modalBox.classList.remove('open');

         if (window.openProProfile) window.openProProfile(proId);

    } catch (err) {
        console.error("Erreur de sauvegarde:", err);
        window.showToast("Erreur lors de la sauvegarde : " + err.message);
    } finally {
         submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Enregistrer les modifications';
    }
}
