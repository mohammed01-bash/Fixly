import { supabase } from './app.js';

const LIMITS = { nom: 100, prenom: 100, message: 2000 };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN_MS = 30000;
const COOLDOWN_KEY = 'contact_last_sent';

let isSending = false;

function readLastSent() {
    try {
        return Number(localStorage.getItem(COOLDOWN_KEY)) || 0;
    } catch {
        return 0;
    }
}

function saveLastSent() {
    try {
        localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch {
    }
}

window.handleContactSubmit = async function () {
    if (isSending) return;

    const inputNom = document.getElementById('contactNom');
    const inputPrenom = document.getElementById('contactPrenom');
    const inputEmail = document.getElementById('contactEmail');
    const inputMessage = document.getElementById('contactMessage');

    if (!inputNom || !inputPrenom || !inputEmail || !inputMessage) return;

    const nom = inputNom.value.trim();
    const prenom = inputPrenom.value.trim();
    const email = inputEmail.value.trim();
    const message = inputMessage.value.trim();

    if (!nom || !prenom || !email || !message) {
        window.showToast("Veuillez remplir tous les champs du formulaire.");
        return;
    }

    if (nom.length > LIMITS.nom || prenom.length > LIMITS.prenom) {
        window.showToast("Le nom et le prénom ne doivent pas dépasser 100 caractères.");
        return;
    }

    if (!EMAIL_REGEX.test(email)) {
        window.showToast("Veuillez saisir une adresse email valide.");
        return;
    }

    if (message.length > LIMITS.message) {
        window.showToast(`Votre message est trop long (${message.length}/${LIMITS.message} caractères).`);
        return;
    }

    const remainingMs = COOLDOWN_MS - (Date.now() - readLastSent());
    if (remainingMs > 0) {
        window.showToast(`Veuillez patienter ${Math.ceil(remainingMs / 1000)} secondes avant d'envoyer un autre message.`);
        return;
    }

    isSending = true;
    window.showToast("Envoi en cours...");

    try {
        const { error } = await supabase
            .from('contact_messages')
            .insert([{ nom, prenom, email, message }]);

        if (error) throw error;

        saveLastSent();
        window.showToast("Message envoyé avec succès !");

        inputNom.value = '';
        inputPrenom.value = '';
        inputEmail.value = '';
        inputMessage.value = '';
    } catch (err) {
        console.error("Erreur support :", err.message);
        window.showToast("Impossible d'envoyer votre message pour le moment. Réessayez plus tard.");
    } finally {
        isSending = false;
    }
};
