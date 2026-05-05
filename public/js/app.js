// public/js/app.js

// On expose navigateTo pour que les autres modules puissent l'utiliser
window.navigateTo = navigateTo;
window.getViewParams = getViewParams;

// Cache pour ne pas re-télécharger les templates HTML
const templateCache = {};

// Liste des vues et leur fichier HTML associé
const views = {
  login: 'modules/login/login.html',
  dashboard: 'modules/dashboard/dashboard.html',
  vendeurs: 'modules/vendeurs/vendeurs.html',
  'vendeur-detail': 'modules/vendeur-detail/vendeur-detail.html'
};

// Éléments principaux
const navbar = document.getElementById('navbar');
const viewContainer = document.getElementById('view-container');

// Paramètres passés lors de la navigation (ex: { id: 3 })
let currentParams = {};

// ----- Initialisation au chargement de la page -----
document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');

  if (token) {
    try {
      await apiFetch('/dashboard'); // test du token
      navigateTo('dashboard');
    } catch (err) {
      localStorage.removeItem('token');
      navigateTo('login');
    }
  } else {
    navigateTo('login');
  }

  // Écouteur global pour les boutons avec l'attribut data-view
  document.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view]');
    if (viewBtn) {
      e.preventDefault();
      navigateTo(viewBtn.dataset.view);
    }
  });

  // Déconnexion
  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      localStorage.removeItem('token');
      navigateTo('login');
    });
  }
});

// ----- Naviguer vers une vue -----
async function navigateTo(viewName, params = {}) {
  if (!views[viewName]) {
    console.error(`Vue inconnue : ${viewName}`);
    return;
  }

  // Sauvegarde les paramètres de la vue pour les transmettre au module
  currentParams = params;

  // Récupère le HTML du template (avec cache)
  let html = templateCache[viewName];
  if (!html) {
    try {
      const response = await fetch(views[viewName]);
      if (!response.ok) throw new Error('Template introuvable');
      html = await response.text();
      templateCache[viewName] = html;
    } catch (err) {
      viewContainer.innerHTML = `<p class="error">Impossible de charger la vue ${viewName}</p>`;
      return;
    }
  }

  // Injecte le HTML dans le conteneur
  viewContainer.innerHTML = html;

  // Affichage de la barre de navigation
  if (viewName === 'login') {
    navbar.style.display = 'none';
  } else {
    navbar.style.display = 'flex';
    // Active le bouton de navigation correspondant
    document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
      btn.classList.remove('active-tab');
      if (btn.dataset.view === viewName) {
        btn.classList.add('active-tab');
      }
    });
  }

  // Charge le script JavaScript du module
  loadModuleScript(viewName);
}

// ----- Charger dynamiquement le fichier JS d’un module -----
function loadModuleScript(moduleName) {
  // Supprime l'ancien script de module s'il existe
  const oldScript = document.querySelector('script[data-module]');
  if (oldScript) oldScript.remove();

  const scriptPath = `modules/${moduleName}/${moduleName}.js`;
  const script = document.createElement('script');
  script.src = scriptPath;
  script.dataset.module = moduleName;

  script.onload = () => {
    // Appelle la fonction d’initialisation du module (init_nomDuModule)
    const initFunc = window[`init_${moduleName.replace(/-/g, '_')}`]; // attention aux tirets
    if (typeof initFunc === 'function') {
      initFunc();
    }
  };

  script.onerror = () => {
    console.error(`Impossible de charger le script : ${scriptPath}`);
  };

  document.body.appendChild(script);
}

// ----- Fonction pour récupérer les paramètres depuis un module -----
function getViewParams() {
  return currentParams;
}