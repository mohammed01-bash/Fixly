import { supabase, getSessionCached } from './app.js';

let activeChatChannel = null;

window.cleanupChatChannel = function() {
    if (activeChatChannel) {
        supabase.removeChannel(activeChatChannel);
        activeChatChannel = null;
    }
};

function subscribeToChat(currentUserId, targetUserId) {
    window.cleanupChatChannel();
    activeChatChannel = supabase
        .channel(`chat_${currentUserId}_${targetUserId}`)
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `receiver_id=eq.${currentUserId}`
        }, (payload) => {
            if (payload.new?.sender_id !== targetUserId) return;
            if (!document.getElementById('chatMessagesContainer')) return;
            window.loadChatHistory(currentUserId, targetUserId);
        })
        .subscribe();
}
window.openChatWithPro = async function(proId) {
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    const { data: { session } } = await getSessionCached();
    const user = session?.user;
    if (!user) {
        window.showToast("Veuillez vous connecter pour envoyer un message.");
        if (window.openModal) window.openModal('login');
        return;
    }

    if (user.id === proId) {
        window.showToast("Vous ne pouvez pas ouvrir une discussion avec vous-même.");
        return;
    }

    const [{ data: pro }, { data: currentProfil }] = await Promise.all([
        supabase.from('profils').select('nom_complet, role').eq('id', proId).single(),
        supabase.from('profils').select('role').eq('id', user.id).single()
    ]);

    if (currentProfil?.role === 'client' && pro?.role === 'client') {
        window.showToast("Action non autorisée : communication réservée entre clients et professionnels.");
        return;
    }

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');
    title.textContent = `Discussion avec ${pro?.nom_complet || 'l\'artisan'}`;

    content.innerHTML = `
        <div class="flex flex-col h-[60vh]">
            <!-- Conteneur des bulles -->
            <div id="chatMessagesContainer" class="flex-1 overflow-y-auto p-2 flex flex-col gap-3 bg-gray-50 rounded-2xl border border-gray-100 mb-4" style="scroll-behavior: smooth;">
                <div class="text-center py-4 text-gray-400 text-xs"><i class="fas fa-spinner fa-spin mr-1"></i>Chargement de l'historique...</div>
            </div>

            <!-- Input et envoi -->
            <div class="flex gap-2 items-center">
                <input type="text" id="chatInputTexte" class="form-input flex-1" placeholder="Écrivez votre message ici..." onkeypress="if(event.key === 'Enter') window.handleSendMessage('${user.id}', '${proId}')">
                <button onclick="window.handleSendMessage('${user.id}', '${proId}')" class="bg-[#14C0BB] hover:bg-[#0FA39E] text-white w-11 h-11 rounded-xl flex items-center justify-center transition-all shadow-sm flex-shrink-0 focus:outline-none">
                    <i class="fas fa-paper-plane text-sm"></i>
                </button>
            </div>
        </div>
    `;

    await window.loadChatHistory(user.id, proId);
    subscribeToChat(user.id, proId);
};

window.loadChatHistory = async function(currentUserId, targetUserId) {
    const container = document.getElementById('chatMessagesContainer');
    if (!container) return;

    try {
        const { data: chatData, error } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${targetUserId}),and(sender_id.eq.${targetUserId},receiver_id.eq.${currentUserId})`)
            .order('created_at', { ascending: true });

        if (error) throw error;

        if (!chatData || chatData.length === 0) {
            container.innerHTML = `
                <div class="text-center my-auto text-gray-400 py-8 text-xs flex flex-col items-center gap-2 justify-center h-full">
                    <i class="far fa-comments text-3xl text-gray-300"></i>
                    <p>Aucun message. Lancez la discussion en écrivant un mot !</p>
                </div>`;
            return;
        }

        container.innerHTML = chatData.map(m => {
            const estMoi = m.sender_id === currentUserId;
            const alignClass = estMoi ? "justify-end" : "justify-start";
            const bubbleClass = estMoi
                ? "bg-[#14C0BB] text-white rounded-br-none"
                : "bg-white text-gray-800 border border-gray-100 rounded-bl-none";

            const heure = new Date(m.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

            return `
                <div class="flex ${alignClass} w-full">
                    <div class="max-w-[80%] p-3 rounded-2xl shadow-sm text-xs ${bubbleClass}">
                        <p class="leading-relaxed whitespace-pre-wrap break-words">${m.texte}</p>
                        <span class="block text-[9px] text-right mt-1 opacity-70">${heure}</span>
                    </div>
                </div>
            `;
        }).join('');

        container.scrollTop = container.scrollHeight;

    } catch (err) {
        console.error("Erreur historique chat :", err.message);
    }
};

window.handleSendMessage = async function(senderId, receiverId) {
    const input = document.getElementById('chatInputTexte');
    if (!input) return;

    const texte = input.value.trim();
    if (!texte) return;

    input.disabled = true;

    try {
        const { error } = await supabase
            .from('messages')
            .insert([{ sender_id: senderId, receiver_id: receiverId, texte: texte }]);

        if (error) throw error;

        input.value = "";
        input.disabled = false;
        input.focus();

        await window.loadChatHistory(senderId, receiverId);

    } catch (err) {
        console.error("Erreur envoi :", err.message);
        input.disabled = false;
    }
};

window.openInboxModal = async function(userId) {
    window.cleanupChatChannel();
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    if (!title || !content) return;

    document.getElementById('modalOverlay').classList.add('open');
    document.getElementById('modalBox').classList.add('open');

    title.textContent = "Mes Discussions";
    content.innerHTML = `
        <div class="text-center py-12">
            <i class="fas fa-spinner animate-spin text-2xl text-[#14C0BB]"></i>
            <span class="text-xs text-gray-400 block mt-2">Chargement de vos discussions...</span>
        </div>
    `;

    try {
        const { data: allMsgs, error } = await supabase
            .from('messages')
            .select('*')
            .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!allMsgs || allMsgs.length === 0) {
            content.innerHTML = `
                <div class="text-center py-12 text-xs text-gray-400 font-medium flex flex-col items-center gap-2">
                    <i class="far fa-comment-dots text-3xl text-gray-300"></i>
                    <p>Vous n'avez pas encore de conversation en cours.</p>
                </div>`;
            return;
        }

        const conversationsMap = new Map();
        allMsgs.forEach(msg => {
            const interlocuteurId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
            if (!conversationsMap.has(interlocuteurId)) {
                conversationsMap.set(interlocuteurId, msg);
            }
        });

        const interlocuteurIds = Array.from(conversationsMap.keys());
        const { data: profils, error: profilsError } = await supabase
            .from('profils')
            .select('id, nom_complet, role')
            .in('id', interlocuteurIds);

        if (profilsError) throw profilsError;

        const profilsIndexed = {};
        if (profils && Array.isArray(profils)) {
            profils.forEach(p => { profilsIndexed[p.id] = p; });
        }

        content.innerHTML = Array.from(conversationsMap.entries()).map(([interId, lastMsg]) => {
            const prof = profilsIndexed[interId] || { nom_complet: "Utilisateur Inconnu", role: "client" };
            const estMoi = lastMsg.sender_id === userId;

            const texteMessage = lastMsg.texte || "";
            const extraitTexte = texteMessage.length > 45 ? texteMessage.substring(0, 45) + "..." : texteMessage;

            let dateAffichage = "--:--";
            if (lastMsg.created_at) {
                dateAffichage = new Date(lastMsg.created_at).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            }

            const badgeRole = prof.role === 'prestataire' ? '🚀 Pro' : '👤 Client';

            return `
                <div onclick="window.openChatWithPro('${interId}')" class="flex items-center gap-3 border border-gray-100 rounded-2xl p-3 bg-gray-50/50 hover:bg-teal-50/40 transition-all cursor-pointer mb-2 text-xs group">
                    <div class="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-gray-200 border border-white shadow-sm">
                        <img src="" class="w-full h-full object-cover" loading="lazy" decoding="async">
                    </div>

                    <div class="flex-1 min-w-0">
                        <div class="flex justify-between items-center mb-0.5">
                            <span class="font-bold text-gray-900 text-sm truncate group-hover:text-[#14C0BB] transition-colors">${prof.nom_complet}</span>
                            <span class="text-[10px] text-gray-400 font-medium">${dateAffichage}</span>
                        </div>
                        <div class="flex justify-between items-center gap-2">
                            <p class="text-gray-500 truncate">
                                <span class="font-semibold text-gray-600">${estMoi ? 'Vous : ' : ''}</span>${extraitTexte}
                            </p>
                            <span class="text-[9px] font-bold text-gray-400 bg-white border border-gray-100 px-1.5 py-0.5 rounded-md flex-shrink-0">${badgeRole}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

    } catch (err) {
        console.error("❌ Erreur critique Inbox :", err);
        content.innerHTML = `
            <div class="text-center py-8 text-xs text-red-500 font-semibold">
                <i class="fas fa-exclamation-triangle text-2xl mb-2 text-amber-500"></i>
                <p>Impossible de charger la liste des discussions.</p>
                <span class="text-[10px] text-gray-400 font-normal block mt-1">Détails : ${err.message || err}</span>
            </div>`;
    }
};
