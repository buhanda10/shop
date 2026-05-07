// app.js

window.navigateTo = navigateTo;
window.getViewParams = getViewParams;

const templateCache = {};

const views = {
  login: 'modules/login/login.html',
  dashboard: 'modules/dashboard/dashboard.html',
  vendeurs: 'modules/vendeurs/vendeurs.html',
  'vendeur-detail': 'modules/vendeur-detail/vendeur-detail.html',
  'vendeur-login': 'modules/vendeur-login/vendeur-login.html',
  'vendeur-dashboard': 'modules/vendeur-dashboard/vendeur-dashboard.html',
  'articles': 'modules/articles/articles.html',
  'article-form': 'modules/article-form/article-form.html',
  'entree-stock': 'modules/entree-stock/entree-stock.html',
  'mouvements': 'modules/mouvements/mouvements.html',
  'categories': 'modules/categories/categories.html',
  'fournisseurs': 'modules/fournisseurs/fournisseurs.html'

};

const navbarAdmin = document.getElementById('navbar-admin');
const navbarVendeur = document.getElementById('navbar-vendeur');
const viewContainer = document.getElementById('view-container');

let currentParams = {};

// ----- Initialisation -----
document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');

  if (token) {
    try {
      // Vérifier le token et obtenir le rôle
      const res = await fetch('/api/verify', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Token invalide');
      const data = await res.json();
      const role = data.user.role;
      if (role === 'admin') {
        navigateTo('dashboard');
      } else if (role === 'vendeur') {
        navigateTo('vendeur-dashboard');
      } else {
        navigateTo('login');
      }
    } catch (err) {
      localStorage.removeItem('token');
      navigateTo('login');
    }
  } else {
    navigateTo('login');
  }

  // Écouteur global pour les boutons data-view
  document.addEventListener('click', (e) => {
    const viewBtn = e.target.closest('[data-view]');
    if (viewBtn) {
      e.preventDefault();
      navigateTo(viewBtn.dataset.view);
    }
  });

  // Déconnexions
  document.getElementById('btn-logout-admin').addEventListener('click', () => {
    localStorage.removeItem('token');
    navigateTo('login');
  });
  document.getElementById('btn-logout-vendeur').addEventListener('click', () => {
    localStorage.removeItem('token');
    navigateTo('login');
  });
});

// ----- Naviguer vers une vue -----
async function navigateTo(viewName, params = {}) {
  if (!views[viewName]) {
    console.error(`Vue inconnue : ${viewName}`);
    return;
  }

  currentParams = params;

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

  viewContainer.innerHTML = html;

  // Gestion des navbars selon la vue
  if (viewName === 'login' || viewName === 'vendeur-login') {
    navbarAdmin.style.display = 'none';
    navbarVendeur.style.display = 'none';
  } else if (viewName === 'vendeur-dashboard') {
    navbarAdmin.style.display = 'none';
    navbarVendeur.style.display = 'flex';
    // Mettre à jour le nom du vendeur dans la navbar
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        document.getElementById('vendeur-nom-nav').textContent = payload.nom || 'Vendeur';
      } catch(e) {}
    }
  } else {
    // Toute autre vue est admin
    navbarAdmin.style.display = 'flex';
    navbarVendeur.style.display = 'none';
    document.querySelectorAll('#navbar-admin .nav-btn[data-view]').forEach(btn => {
      btn.classList.remove('active-tab');
      if (btn.dataset.view === viewName) {
        btn.classList.add('active-tab');
      }
    });
  }

  loadModuleScript(viewName);
}

// ----- Chargement du script JS d'un module -----
function loadModuleScript(moduleName) {
  const oldScript = document.querySelector('script[data-module]');
  if (oldScript) oldScript.remove();

  const scriptPath = `modules/${moduleName}/${moduleName}.js`;
  const script = document.createElement('script');
  script.src = scriptPath;
  script.dataset.module = moduleName;

  script.onload = () => {
    const initFuncName = `init_${moduleName.replace(/-/g, '_')}`;
    const initFunc = window[initFuncName];
    if (typeof initFunc === 'function') {
      initFunc();
    }
  };

  script.onerror = () => {
    console.error(`Impossible de charger le script : ${scriptPath}`);
  };

  document.body.appendChild(script);
}

function getViewParams() {
  return currentParams;
}