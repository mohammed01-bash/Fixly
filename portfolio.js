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


 window.openAddRealisationModal = function(proId) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = 'Ajouter une réalisation';
    content.innerHTML = `
        <div class="flex flex-col gap-4">
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Sélectionner les images de mes chantiers</label>
                <div class="border-2 border-dashed border-gray-200 hover:border-[#14C0BB] rounded-2xl p-4 text-center cursor-pointer relative bg-gray-50/50">
                    <input type="file" id="realisationFiles" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept="image/jpeg,image/png,image/webp" multiple onchange="document.getElementById('uploadStatus').textContent = this.files.length + ' image(s) sélectionnée(s)'">
                    <i class="fas fa-images text-2xl text-gray-400 mb-1"></i>
                    <p class="text-xs text-gray-500 font-medium" id="uploadStatus">Cliquez pour joindre une ou plusieurs photos</p>
                </div>
            </div>
            <button type="button" onclick="window.handleAddRealisationSubmit('${proId}')" class="btn-primary w-full mt-2">
                Publier sur mon portfolio
            </button>
        </div>
    `;
};

window.handleAddRealisationSubmit = async function(proId) {
    const fileInput = document.getElementById('realisationFiles');
    if (!fileInput.files || fileInput.files.length === 0) {
        window.showToast("Veuillez sélectionner au moins une image.");
        return;
    }

    for (const file of fileInput.files) {
        const erreur = validerImage(file, 5);
        if (erreur) { window.showToast(erreur); return; }
    }

    window.showToast("Téléversement et mise à jour de mon portfolio...");
    try {
        for (let i = 0; i < fileInput.files.length; i++) {
            const file = fileInput.files[i];
            const fileExt = file.name.split('.').pop();
            const fileName = `${proId}/${Date.now()}_${i}.${fileExt}`;

             const { error: uploadError } = await supabase.storage
                .from('realisations')
                .upload(fileName, file);

            if (uploadError) throw uploadError;

             const { data } = supabase.storage.from('realisations').getPublicUrl(fileName);
            const publicUrl = data.publicUrl;

             const { error: insertError } = await supabase
                .from('realisations')
                .insert([{ profil_id: proId, image_url: publicUrl }]);

            if (insertError) throw insertError;
        }

        window.showToast("Photos ajoutées avec succès !");
        window.closeModal();

         if (window.openProProfile) await window.openProProfile(proId);
        if (window.renderProfiles) window.renderProfiles();

    } catch (err) {
        console.error("Erreur critique portfolio :", err);
        window.showToast("Erreur d'enregistrement : " + err.message);
    }
};
