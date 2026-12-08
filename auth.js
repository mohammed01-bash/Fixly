 import { supabase, getSessionCached } from './app.js';

window.openModal = function(type) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    if (type === 'login') {
        title.textContent = 'Connexion';
        content.innerHTML = `
            <form id="loginForm" class="flex flex-col gap-4">
                <input type="email" id="loginEmail" class="form-input" placeholder="Email" required>
                <input type="password" id="loginPassword" class="form-input" placeholder="Mot de passe" required>
                <button type="submit" class="btn-primary w-full"><span>Se connecter</span></button>

                <div class="relative my-2 text-center text-xs text-gray-400 uppercase tracking-wider before:content-[''] before:absolute before:left-0 before:top-1/2 before:w-5/12 before:h-[1px] before:bg-gray-100 after:content-[''] after:absolute after:right-0 after:top-1/2 after:w-5/12 after:h-[1px] after:bg-gray-100">Ou</div>

                ${getOAuthButtonsHTML()}
            </form>
        `;
        document.getElementById('loginForm').addEventListener('submit', handleLogin);
    }
    else if (type === 'register') {

title.textContent = 'Créer un compte';
content.innerHTML = `
<form id="registerForm" class="flex flex-col gap-4 pb-4">        <div>
            <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Type de compte</label>
            <select id="regRole" class="form-input" onchange="window.toggleRegisterRole(this.value)" required>
                <option value="client">Je suis un Client (Particulier)</option>
                <option value="prestataire">Je suis un Prestataire (Professionnel)</option>
            </select>
        </div>

        <div class="grid grid-cols-2 gap-3">
            <input type="text" id="regNom" class="form-input" placeholder="Nom" required>
            <input type="text" id="regPrenom" class="form-input" placeholder="Prénom" required>
        </div>

        <div>
            <label class="text-xs font-bold text-gray-400 uppercase block mb-1">Wilaya de résidence</label>
            <select id="regRegion" class="form-input" required>
                <option value="" disabled selected>Sélectionnez votre wilaya</option>
                <option value="Tizi Ouzou">15 - Tizi Ouzou</option>

            </select>
        </div>

        <input type="tel" id="regTel" class="form-input" placeholder="Numéro de téléphone" required>
        <input type="email" id="regEmail" class="form-input" placeholder="Email" required>

        <div class="grid grid-cols-2 gap-3">
            <input type="password" id="regPassword" class="form-input" placeholder="Mot de passe" required>
            <input type="password" id="regConfirmPassword" class="form-input" placeholder="Confirmation" required>
        </div>

        <div id="clientNotice" class="p-3 bg-teal-50/60 border border-teal-100 rounded-2xl text-xs text-gray-600 flex gap-2">
            <i class="fas fa-info-circle text-[#14C0BB] mt-0.5"></i>
            <span>💡 <strong>Note :</strong> Vous pourrez devenir professionnel et proposer vos services à tout moment depuis vos paramètres de profil.</span>
        </div>

        <div id="proFields" class="hidden flex flex-col gap-4 border-t border-gray-100 pt-4 mt-1">
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Métier principal</label>
                <select id="proService" class="form-input">
                    <option value="Plomberie">Plomberie</option>
                    <option value="Jardinage">Jardinage</option>
                    <option value="Électricien">Électricien</option>
                    <option value="Informatique">Informatique / Dépannage</option>
                    <option value="Développeur">Développeur Logiciel</option>
                    <option value="Peinture">Peinture</option>
                    <option value="Mécanique">Mécanique Automobile</option>
                </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Expérience</label>
                    <input type="number" id="proExp" class="form-input" placeholder="Années (ex: 5)" min="0">
                </div>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Tarif Horaire (DZD/h)</label>
                    <input type="number" id="proTarif" class="form-input" placeholder="ex: 800" min="0">
                </div>
            </div>
            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Justificatif professionnel / CV</label>
                <div class="border-2 border-dashed border-gray-200 hover:border-[#14C0BB] rounded-2xl p-4 text-center cursor-pointer relative bg-gray-50/50 transition-all">
                    <input type="file" id="proCV" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".pdf,.doc,.docx" onchange="window.updateFileInfo(this)">
                    <i class="fas fa-cloud-upload-alt text-2xl text-gray-400 mb-1" id="cvIcon"></i>
                    <p class="text-xs text-gray-500 font-medium" id="cvText">Cliquez pour joindre votre CV (PDF, DOC)</p>
                </div>
            </div>
        </div>

        <button type="submit" class="btn-primary w-full mt-2 flex items-center justify-center" style="height: 46px; padding: 0 !important; line-height: 1 !important;">
            <span>S'inscrire</span>
        </button>

        <div class="relative my-2 text-center text-xs text-gray-400 uppercase tracking-wider before:content-[''] before:absolute before:left-0 before:top-1/2 before:w-5/12 before:h-[1px] before:bg-gray-100 after:content-[''] after:absolute after:right-0 after:top-1/2 after:w-5/12 after:h-[1px] after:bg-gray-100">Ou</div>

        ${getOAuthButtonsHTML()}
    </form>
`;
        document.getElementById('registerForm').addEventListener('submit', handleRegister);
    }
};


window.toggleRegisterRole = function(role) {
    const notice = document.getElementById('clientNotice');
    const proFields = document.getElementById('proFields');

    if (role === 'prestataire') {
        notice.classList.add('hidden');
        proFields.classList.remove('hidden');
    } else {
        notice.classList.remove('hidden');
        proFields.classList.add('hidden');
    }
};

window.updateFileInfo = function(input) {
    const icon = document.getElementById('cvIcon');
    const text = document.getElementById('cvText');
    if (input.files && input.files[0]) {
        icon.className = "fas fa-file-pdf text-2xl text-[#14C0BB]";
        text.innerHTML = `Fichier sélectionné : <strong class="text-gray-700">${input.files[0].name}</strong>`;
    }
};

function getOAuthButtonsHTML() {
    return `
        <div class="grid grid-cols-2 gap-3">
            <button type="button" class="flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl text-sm font-semibold text-gray-700 transition-all shadow-sm" onclick="window.handleSocialLogin('google')">
                <i class="fab fa-google text-red-500 text-base"></i> <span>Google</span>
            </button>
            <button type="button" class="flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl text-sm font-semibold text-gray-700 transition-all shadow-sm" onclick="window.handleSocialLogin('apple')">
                <i class="fab fa-apple text-black text-base"></i> <span>Apple</span>
            </button>
        </div>
    `;
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { window.showToast("Erreur : " + error.message); }
    else { window.showToast("Connexion réussie !"); window.closeModal(); updateNavbar(data.user); }
}

async function handleRegister(e) {
    e.preventDefault();
    const role = document.getElementById('regRole').value;
    const nom = document.getElementById('regNom').value;
    const prenom = document.getElementById('regPrenom').value;
    const region = document.getElementById('regRegion').value;
    const telephone = document.getElementById('regTel').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    if (password !== confirmPassword) {
        window.showToast("Les mots de passe ne correspondent pas.");
        return;
    }


    let cvFile = null;
    if (role === 'prestataire') {
        const fileInput = document.getElementById('proCV');
        if (!fileInput.files || fileInput.files.length === 0) {
            window.showToast("Veuillez joindre votre CV pour valider votre profil pro.");
            return;
        }
        cvFile = fileInput.files[0];
    }

    const metadata = {
        nom_complet: `${prenom} ${nom}`,
        telephone: telephone,
        role: role,
        region: region
    };
    if (role === 'prestataire') {
        metadata.service_principal = document.getElementById('proService').value;
        metadata.experience_annees = parseInt(document.getElementById('proExp').value) || 0;
        metadata.tarif_horaire = parseFloat(document.getElementById('proTarif').value) || 0;
    }

    const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: metadata }
    });
    if (authError) { window.showToast("Erreur : " + authError.message); return; }

    if (data.user) {
        if (role === 'prestataire' && cvFile) {
            if (data.session) {
                const fileExt = cvFile.name.split('.').pop();
                const fileName = `${data.user.id}_cv.${fileExt}`;

                const { error: uploadError } = await supabase.storage
                    .from('cv_bucket')
                    .upload(fileName, cvFile);

                if (uploadError) {
                    console.error("Erreur de stockage du document :", uploadError.message);
                    window.showToast("Compte créé, mais l'envoi du CV a échoué : " + uploadError.message);
                } else {
                    const { error: cvError } = await supabase
                        .from('profils')
                        .update({ cv_file_path: fileName })
                        .eq('id', data.user.id);
                    if (cvError) console.error("Erreur d'enregistrement du CV :", cvError.message);
                }
            } else {
                window.showToast("Compte créé ! Confirmez votre email, puis ajoutez votre CV depuis votre profil.");
                window.closeModal();
                return;
            }
        }

        if (data.session) {
            window.showToast("Compte créé avec succès !");
            window.closeModal();
            updateNavbar(data.user);
        } else {
            window.showToast("Compte créé ! Vérifiez votre boîte mail pour confirmer votre adresse.");
            window.closeModal();
        }
    }
}

window.handleSocialLogin = async function(provider) {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
            redirectTo: window.location.origin
        }
    });
    if (error) window.showToast(`Erreur d'authentification ${provider} : ` + error.message);
};


 window.toggleUserDropdown = function(e) {
    e.stopPropagation();
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) dropdown.classList.toggle('hidden');
};

 document.addEventListener('click', () => {
    const dropdown = document.getElementById('userDropdown');
    if (dropdown) dropdown.classList.add('hidden');
});


window.handleLogout = async function() {
    const { error } = await supabase.auth.signOut();
    if (error) {
        window.showToast("Erreur lors de la déconnexion.");
    } else {
        window.showToast("Déconnexion réussie !");
        updateNavbar(null);
        window.location.reload();
    }
};

window.handleDeleteAccount = async function() {
    if (!confirm("Êtes-vous absolument sûr de vouloir supprimer votre compte ? Cette action effacera toutes vos données.")) return;

    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Session expirée, veuillez vous reconnecter.");

        await supprimerFichiersStorage('avatars', user.id);
        await supprimerFichiersStorage('realisations', user.id);
        await supprimerFichiersStorage('cv_bucket', '', user.id);

        const { error } = await supabase.rpc('delete_own_account');
        if (error) throw error;

        window.showToast("Compte définitivement supprimé.");

         await supabase.auth.signOut();
        updateNavbar(null);
        window.location.reload();
    } catch (err) {
        window.showToast("Erreur lors de la suppression : " + err.message);
    }
};

async function supprimerFichiersStorage(bucket, dossier, prefixe = '') {
    const { data: fichiers, error } = await supabase.storage
        .from(bucket)
        .list(dossier, { limit: 1000, search: prefixe || undefined });
    if (error) { console.error(`Listing ${bucket} impossible :`, error.message); return; }

    const chemins = (fichiers || [])
        .filter(f => f.id && (!prefixe || f.name.startsWith(prefixe)))
        .map(f => dossier ? `${dossier}/${f.name}` : f.name);
    if (chemins.length === 0) return;

    const { error: removeError } = await supabase.storage.from(bucket).remove(chemins);
    if (removeError) console.error(`Suppression ${bucket} impossible :`, removeError.message);
}

window.openUpgradeModal = function() {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

     document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = 'Devenir Prestataire Pro';
    content.innerHTML = `
        <form id="upgradeProForm" class="flex flex-col gap-4">
            <p class="text-xs text-gray-500 mb-2">Complétez votre profil pour commencer à recevoir des offres de chantiers à Tizi Ouzou.</p>

            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Métier principal</label>
                <select id="upService" class="form-input" required>
                    <option value="Plomberie">Plomberie</option>
                    <option value="Jardinage">Jardinage</option>
                    <option value="Électricien">Électricien</option>
                    <option value="Informatique">Informatique / Dépannage</option>
                    <option value="Développeur">Développeur Logiciel</option>
                    <option value="Peinture">Peinture</option>
                    <option value="Mécanique">Mécanique Automobile</option>
                </select>
            </div>

            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Expérience</label>
                    <input type="number" id="upExp" class="form-input" placeholder="Années" min="0" required>
                </div>
                <div>
                    <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Tarif Horaire (DZD/h)</label>
                    <input type="number" id="upTarif" class="form-input" placeholder="ex: 800" min="0" required>
                </div>
            </div>

            <div>
                <label class="text-xs font-bold text-gray-400 uppercase block mb-1.5">Justificatif professionnel / CV</label>
                <div class="border-2 border-dashed border-gray-200 hover:border-[#14C0BB] rounded-2xl p-4 text-center cursor-pointer relative bg-gray-50/50 transition-all">
                    <input type="file" id="upCV" class="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept=".pdf,.doc,.docx" required onchange="window.updateFileInfo(this)">
                    <i class="fas fa-cloud-upload-alt text-2xl text-gray-400 mb-1" id="cvIcon"></i>
                    <p class="text-xs text-gray-500 font-medium" id="cvText">Cliquez pour joindre votre CV (PDF, DOC)</p>
                </div>
            </div>

            <button type="submit" class="btn-primary w-full mt-2 flex items-center justify-center" style="height: 46px;">
                <span>Valider mon profil Pro</span>
            </button>
        </form>
    `;

    document.getElementById('upgradeProForm').addEventListener('submit', handleUpgradePro);
};

 async function handleUpgradePro(e) {
    e.preventDefault();

    const { data: { session } } = await getSessionCached();
    const user = session?.user;
    if (!user) return;

    const fileInput = document.getElementById('upCV');
    if (!fileInput.files || fileInput.files.length === 0) {
        window.showToast("Veuillez joindre votre CV.");
        return;
    }

    const cvFile = fileInput.files[0];
    window.showToast("Traitement et envoi du fichier...");

    try {
         const fileExt = cvFile.name.split('.').pop();
        const fileName = `${user.id}_upgrade_cv.${fileExt}`;

        const { error: uploadError } = await supabase.storage
            .from('cv_bucket')
            .upload(fileName, cvFile, { upsert: true });

        if (uploadError) throw uploadError;

         const { error: updateError } = await supabase
            .from('profils')
            .update({
                role: 'prestataire',
                service_principal: document.getElementById('upService').value,
                experience_annees: parseInt(document.getElementById('upExp').value) || 0,
                tarif_horaire: parseFloat(document.getElementById('upTarif').value) || 0,
                cv_file_path: fileName
            })
            .eq('id', user.id);

        if (updateError) throw updateError;

        window.showToast("Félicitations, vous êtes maintenant un Pro !");
        window.closeModal();

        window.updateNavbar(user);

    } catch (err) {
        window.showToast("Erreur mise à niveau : " + err.message);
    }
}
