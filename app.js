
const supabaseUrl = 'https://wctihghfouukjrokzhwi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjdGloZ2hmb3V1a2pyb2t6aHdpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYyMTAzNzksImV4cCI6MjA5MTc4NjM3OX0.SYksNDAlgFyTaW7S_AlzLLeUIQFKTayOVJoAgBap8TI';
export const supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);

let sessionPromise = null;
export function getSessionCached() {
    if (!sessionPromise) sessionPromise = supabase.auth.getSession();
    return sessionPromise;
}

let navbarUid;
supabase.auth.onAuthStateChange((event, session) => {
    sessionPromise = Promise.resolve({ data: { session }, error: null });

    const uid = session?.user?.id || null;
    if (uid === navbarUid && event !== 'USER_UPDATED') return;
    navbarUid = uid;
    setTimeout(() => window.updateNavbar(session?.user || null), 0);
});

import './profiles.js';
import './services.js';
import './testimonials.js';
import './auth.js';
import './rdv.js';
import './messages.js';
import './support.js';
import './dashboard.js';
import './portfolio.js';

const visualMeta = {
    'jardinage': { icon: 'fa-leaf', photo: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=520&h=640&fit=crop' },
    'plomberie': { icon: 'fa-faucet', photo: './image/plombier.jpg' },
    'développeur': { icon: 'fa-code', photo: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=520&h=640&fit=crop' },
    'chef': { icon: 'fa-utensils', photo: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=520&h=640&fit=crop' },
    'informatique': { icon: 'fa-laptop-code', photo: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=520&h=640&fit=crop' },
    'design': { icon: 'fa-paint-roller', photo: 'https://images.unsplash.com/photo-1618219908412-a29a1bb7b86e?w=520&h=640&fit=crop' },
    'architecte': { icon: 'fa-drafting-compass', photo: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=520&h=640&fit=crop' },
    'électricien': { icon: 'fa-plug', photo: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=520&h=640&fit=crop' },
    'peinture': { icon: 'fa-brush', photo: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=520&h=640&fit=crop' },
    'climatisation': { icon: 'fa-snowflake', photo: './image/climatisation.webp' },
    'coach sportif': { icon: 'fa-dumbbell', photo: './image/sportcoach.jpg' },
    'photographe': { icon: 'fa-camera', photo: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=520&h=640&fit=crop' },
    'mécanique': { icon: 'fa-car', photo: './image/macanicien.jpg' },
    'nettoyage': { icon: 'fa-broom', photo: './image/nettoyage.jpeg' },
    'déménagement': { icon: 'fa-truck-moving', photo: ' ./image/demenagement.webp' },
    'cours particuliers': { icon: 'fa-book-open', photo: './image/cours.jpeg' }
};

const COLONNES_PROFIL_PUBLIQUES = 'id, nom_complet, role, region, service_principal, experience_annees, tarif_horaire, biographie, planning, avatar_url, verified, created_at';
export function colonnesProfil(session, relations = '') {
    const cols = session ? `${COLONNES_PROFIL_PUBLIQUES}, telephone` : COLONNES_PROFIL_PUBLIQUES;
    return relations ? `${cols}, ${relations}` : cols;
}

export function getMeta(category) {
    const key = String(category).toLowerCase().trim();
    return visualMeta[key] || { icon: 'fa-tools', photo: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=520&h=640&fit=crop' };
}

export const WILAYAS = [
    'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi', 'Batna', 'Béjaïa', 'Biskra', 'Béchar', 'Blida', 'Bouira',
    'Tamanrasset', 'Tébessa', 'Tlemcen', 'Tiaret', 'Tizi Ouzou', 'Alger', 'Djelfa', 'Jijel', 'Sétif', 'Saïda',
    'Skikda', 'Sidi Bel Abbès', 'Annaba', 'Guelma', 'Constantine', 'Médéa', 'Mostaganem', "M'Sila", 'Mascara', 'Ouargla',
    'Oran', 'El Bayadh', 'Illizi', 'Bordj Bou Arréridj', 'Boumerdès', 'El Tarf', 'Tindouf', 'Tissemsilt', 'El Oued', 'Khenchela',
    'Souk Ahras', 'Tipaza', 'Mila', 'Aïn Defla', 'Naâma', 'Aïn Témouchent', 'Ghardaïa', 'Relizane', 'Timimoun', 'Bordj Badji Mokhtar',
    'Ouled Djellal', 'Béni Abbès', 'In Salah', 'In Guezzam', 'Touggourt', 'Djanet', "El M'Ghair", 'El Meniaa'
];

const VILLES_PRINCIPALES = ['Tizi Ouzou', 'Alger', 'Béjaïa', 'Boumerdès', 'Dellys', 'Oran', 'Blida', 'Constantine', 'Sétif', 'Annaba'];

export const REGION_PAR_DEFAUT = 'Tizi Ouzou';

export function normaliserTexte(txt) {
    return String(txt ?? '')
        .toLowerCase()
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

export function lieuCorrespond(lieu, ...champs) {
    const cible = normaliserTexte(lieu);
    if (!cible) return true;
    return champs.some(c => {
        const n = normaliserTexte(c);
        return n && (` ${n} `).includes(` ${cible} `);
    });
}

function optionLieu(v) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    return o;
}

function remplirSelectLieu() {
    const select = document.getElementById('searchLocation');
    if (!select || select.dataset.rempli) return;
    select.dataset.rempli = '1';

    const principales = document.createElement('optgroup');
    principales.label = 'Villes principales';
    VILLES_PRINCIPALES.forEach(v => principales.appendChild(optionLieu(v)));

    const dejaListees = new Set(VILLES_PRINCIPALES.map(normaliserTexte));
    const toutes = document.createElement('optgroup');
    toutes.label = 'Toutes les wilayas';
    WILAYAS
        .filter(w => !dejaListees.has(normaliserTexte(w)))
        .sort((a, b) => a.localeCompare(b, 'fr'))
        .forEach(w => toutes.appendChild(optionLieu(w)));

    select.append(principales, toutes);
}

export function ajouterVillesRecherche(valeurs) {
    const select = document.getElementById('searchLocation');
    if (!select) return;
    remplirSelectLieu();

    const connues = new Set([...select.options].map(o => normaliserTexte(o.value)).filter(Boolean));
    const nouvelles = [];
    (valeurs || []).forEach(v => {
        const ville = String(v ?? '').trim();
        const cle = normaliserTexte(ville);
        if (!cle || connues.has(cle) || ville.length > 40) return;
        if ([...connues].some(k => (` ${cle} `).includes(` ${k} `))) return;
        connues.add(cle);
        nouvelles.push(ville);
    });
    if (nouvelles.length === 0) return;

    let groupe = document.getElementById('searchLocationAutres');
    if (!groupe) {
        groupe = document.createElement('optgroup');
        groupe.id = 'searchLocationAutres';
        groupe.label = 'Autres villes';
        select.appendChild(groupe);
    }
    nouvelles.sort((a, b) => a.localeCompare(b, 'fr')).forEach(v => groupe.appendChild(optionLieu(v)));
}
window.ajouterVillesRecherche = ajouterVillesRecherche;

const tiltMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let tiltScrollEpoch = 0;
document.addEventListener('scroll', () => { tiltScrollEpoch++; }, { capture: true, passive: true });

export function applyTilt3D(elements) {
    if (!tiltMedia.matches || reducedMotion.matches) return;
    elements.forEach(el => {
        if (el.dataset.tiltInit) return;
        el.dataset.tiltInit = '1';

        let rect = null, rectEpoch = -1, frame = 0, px = 0, py = 0;

        const appliquer = () => {
            frame = 0;
            if (!rect || rectEpoch !== tiltScrollEpoch) {
                rect = el.getBoundingClientRect();
                rectEpoch = tiltScrollEpoch;
            }
            const x = (px - rect.left) / rect.width - .5;
            const y = (py - rect.top) / rect.height - .5;
            el.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px) scale(1.02)`;
        };

        el.addEventListener('mouseenter', () => {
            rect = el.getBoundingClientRect();
            rectEpoch = tiltScrollEpoch;
            el.style.transition = 'transform 0.06s ease';
        });
        el.addEventListener('mousemove', e => {
            px = e.clientX; py = e.clientY;
            if (!frame) frame = requestAnimationFrame(appliquer);
        }, { passive: true });
        el.addEventListener('mouseleave', () => {
            if (frame) cancelAnimationFrame(frame);
            frame = 0; rect = null;
            el.style.transform = '';
            el.style.transition = 'transform 0.5s ease,box-shadow 0.4s ease,border-color 0.4s ease';
        });
    });
}

window.updateNavbar = async function(user) {
    const container = document.getElementById('authContainer');
    if (!container) return;

    if (!user) {
        container.innerHTML = `
            <button class="btn-secondary hidden sm:block" style="padding:10px 20px;font-size:.85rem;" onclick="window.openModal('login')">Connexion</button>
            <button class="btn-primary" id="btnInscrire" style="padding:10px 20px;font-size:.85rem;" onclick="window.openModal('register')"><span>S'inscrire</span></button>
        `;
        return;
    }

    try {
        const { data: profil } = await supabase.from('profils').select('role').eq('id', user.id).single();
        const lastRead = localStorage.getItem(`rdv_lu_timestamp_${user.id}`);

        let nbBadge = 0;
        if (profil?.role === 'prestataire') {
            let query = supabase
                .from('rendezvous')
                .select('*', { count: 'exact', head: true })
                .eq('prestataire_id', user.id)
                .eq('statut', 'en_attente');

            if (lastRead) query = query.gt('created_at', lastRead);

            const { count } = await query;
            nbBadge = count || 0;
        } else {
            let query = supabase
                .from('rendezvous')
                .select('*', { count: 'exact', head: true })
                .eq('client_id', user.id)
                .in('statut', ['accepte', 'refuse']);

            if (lastRead) query = query.gt('created_at', lastRead);

            const { count } = await query;
            nbBadge = count || 0;
        }

        const estClient = profil?.role?.toLowerCase() === 'client';
        const pseudo = user.email.split('@')[0];

        container.innerHTML = `
            <div class="flex items-center gap-3">

                <button onclick="window.openInboxModal('${user.id}')" class="p-2 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none" title="Mes conversations">
                    <i class="fas fa-comments text-xl"></i>
                </button>

                <button onclick="window.openNotificationsModal('${user.id}', '${profil?.role}')" class="relative p-2 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none" title="Suivi des rendez-vous">
                    <i class="fas fa-bell text-xl"></i>
                    ${nbBadge > 0 ? `
                        <span id="notificationBadge" class="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center animate-pulse">
                            ${nbBadge}
                        </span>
                    ` : ''}
                </button>

                <div class="relative inline-block text-left">
                    <button onclick="window.toggleUserDropdown(event)" class="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-sm transition-all focus:outline-none">
                        <i class="fas fa-user-circle text-lg text-[#14C0BB]"></i>
                        <span class="max-w-[90px] truncate">${pseudo}</span>
                        <i class="fas fa-chevron-down text-xs text-gray-400"></i>
                    </button>

                    <div id="userDropdown" class="hidden absolute right-0 mt-2 w-56 bg-white border border-gray-100 rounded-2xl shadow-xl z-50 py-2">
                        <div class="px-4 py-2 border-b border-gray-50 text-xs text-gray-400 uppercase font-bold tracking-wider">
                            Rôle : ${profil?.role?.toLowerCase() === 'prestataire' ? '🚀 Pro' : '👤 Client'}
                        </div>

                        <button onclick="window.openProProfile('${user.id}')" class="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 font-semibold flex items-center gap-2 transition-colors">
                            <i class="fas fa-id-card text-xs text-[#14C0BB]"></i> Mon Profil / Dashboard
                        </button>

                        <button onclick="window.openJobHistoryModal('${user.id}', '${profil?.role}')" class="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 font-semibold flex items-center gap-2 transition-colors">
                            <i class="fas fa-history text-xs text-[#14C0BB]"></i> Historique des chantiers
                        </button>

                        <button onclick="window.openMyMissionsModal()" class="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 font-semibold flex items-center gap-2 transition-colors">
                            <i class="fas fa-file-signature text-xs text-[#14C0BB]"></i> Mes Missions & Devis
                        </button>

                        ${estClient ? `
                        <button onclick="window.openUpgradeModal()" class="w-full text-left px-4 py-3 text-sm text-teal-600 hover:bg-teal-50/60 font-semibold flex items-center gap-2 transition-colors">
                            <i class="fas fa-rocket text-xs"></i> Devenir Prestataire Pro
                        </button>
                        ` : ''}

                        <button onclick="window.handleDeleteAccount()" class="w-full text-left px-4 py-3 text-sm text-red-500 hover:bg-red-50/60 font-medium flex items-center gap-2 transition-colors">
                            <i class="fas fa-trash-alt text-xs"></i> Supprimer le compte
                        </button>

                        <div class="border-t border-gray-50 my-1"></div>

                        <button onclick="window.handleLogout()" class="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 font-medium flex items-center gap-2 transition-colors">
                            <i class="fas fa-sign-out-alt text-xs text-gray-400"></i> Se déconnecter
                        </button>
                    </div>
                </div>
            </div>
        `;
    } catch (err) {
        console.error("Erreur mise à jour Navbar :", err);
    }
};

function initRechercheHero() {
    remplirSelectLieu();

    const inputSearch = document.getElementById('searchInput');
    if (inputSearch) {
        inputSearch.addEventListener('keydown', e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (window.handleSearch) window.handleSearch();
            }
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRechercheHero);
} else {
    initRechercheHero();
}

const NAV_SEUIL = 40;
const NAV_DUREE = 450;
const NAV_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
let navEtat = null;

function majNavbar() {
    const nav = document.getElementById('navbar');
    if (!nav) return;
    const scrolled = window.scrollY >= NAV_SEUIL;
    if (scrolled === navEtat) return;
    const animer = navEtat !== null && !reducedMotion.matches && typeof Element.prototype.animate === 'function';
    navEtat = scrolled;

    const items = [...nav.querySelectorAll('[data-nav-flip]')];
    const avant = animer ? items.map(el => el.getBoundingClientRect()) : [];
    if (animer) items.forEach(el => el.getAnimations().forEach(a => a.cancel()));

    nav.classList.toggle('scrolled', scrolled);
    if (!animer) return;

    items.forEach((el, i) => {
        const a = avant[i];
        const b = el.getBoundingClientRect();
        if (!a.width || !b.width) return;
        const dx = a.left - b.left;
        const dy = a.top - b.top;
        const s = el.dataset.navFlip === 'scale' ? a.width / b.width : 1;
        if (Math.abs(dx) < .5 && Math.abs(dy) < .5 && Math.abs(s - 1) < .01) return;
        el.animate([
            { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${s})` },
            { transformOrigin: 'top left', transform: 'none' }
        ], { duration: NAV_DUREE, easing: NAV_EASING });
    });
}

let navTicking = false;
window.addEventListener('scroll', () => {
    if (navTicking) return;
    navTicking = true;
    requestAnimationFrame(() => { navTicking = false; majNavbar(); });
}, { passive: true });
majNavbar();

window.toggleMobileMenu = function() {
    const menu = document.getElementById('mobileMenu');
    if(menu) menu.style.maxHeight = menu.style.maxHeight && menu.style.maxHeight !== '0px' ? '0px' : '300px';
};

let toastTimer;
window.showToast = function(msg) {
    const t = document.getElementById('toast');
    const m = document.getElementById('toastMessage');
    if(!t || !m) return;
    m.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
};

window.selectHowItWorksStep = function(stepNumber) {
    const step = Math.min(4, Math.max(1, Number(stepNumber) || 1));
    document.querySelectorAll('[data-hiw-step]').forEach(el => el.classList.toggle('active', Number(el.dataset.hiwStep) === step));
    document.querySelectorAll('[data-hiw-panel]').forEach(el => el.classList.toggle('active', Number(el.dataset.hiwPanel) === step));
    document.querySelectorAll('[data-hiw-pill]').forEach(el => el.classList.toggle('active', Number(el.dataset.hiwPill) === step));
};

export const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            obs.unobserve(entry.target);
        }
    });
}, { threshold: .08 });

function initAmbientStage() {
    const stage = document.getElementById('ambientToolStage');
    if (!stage || !('IntersectionObserver' in window)) return;
    const tools = new Map([...stage.querySelectorAll('.ambient-tool')].map(el => [el.dataset.tool, el]));
    const sections = document.querySelectorAll('[data-ambient]');
    const mobile = window.matchMedia('(max-width: 767.98px)');
    let current = null, io = null;

    const activate = key => {
        if (key === current || !tools.has(key)) return;
        tools.get(current)?.classList.remove('is-active');
        tools.get(key).classList.add('is-active');
        current = key;
    };
    const start = () => {
        if (io || mobile.matches) return;
        io = new IntersectionObserver(entries => {
            entries.forEach(e => { if (e.isIntersecting) activate(e.target.dataset.ambient); });
        }, { rootMargin: '-35% 0px -35% 0px' });
        sections.forEach(s => io.observe(s));
        if (!current) activate('hero');
    };
    const stop = () => { io?.disconnect(); io = null; };

    start();
    mobile.addEventListener('change', () => (mobile.matches ? stop() : start()));
}

const canvas = document.createElement('canvas');
canvas.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;';
document.body.prepend(canvas);
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
function createParticles() {
    particles = [];
    const c = Math.min(25, Math.floor(window.innerWidth / 60));
    for (let i = 0; i < c; i++) particles.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, vx: (Math.random() - .5) * .1, vy: (Math.random() - .5) * .1, size: Math.random() * 1.5 + .6, opacity: Math.random() * .18 + .06, rgb: i % 3 === 0 ? '139,92,246' : '20,192,187' });
}
function drawParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fillStyle = `rgba(${p.rgb},${p.opacity})`; ctx.fill();
    });
    requestAnimationFrame(drawParticles);
}
let resizeFrame = 0;
window.addEventListener('resize', () => {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; resizeCanvas(); });
}, { passive: true });

async function init() {
    resizeCanvas();
    createParticles();
    drawParticles();

    document.querySelectorAll('.reveal,.reveal-left,.reveal-right').forEach(el => observer.observe(el));
    initAmbientStage();

    const resultats = await Promise.allSettled([
        getSessionCached(),
        window.renderServices?.(),
        window.renderProfiles?.(),
        window.renderMissions?.(),
        window.renderTestimonials?.()
    ]);
    resultats.forEach(r => { if (r.status === 'rejected') console.error('Erreur au démarrage :', r.reason); });
}

document.addEventListener('DOMContentLoaded', init);

 window.closeModal = function() {
    if (window.cleanupChatChannel) window.cleanupChatChannel();
    const overlay = document.getElementById('modalOverlay');
    const box = document.getElementById('modalBox');
    if (overlay && box) {
        overlay.classList.remove('open');
        box.classList.remove('open');
        document.body.style.overflow = 'auto';
    }
};
