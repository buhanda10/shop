function init_login() {
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nom = document.getElementById('login-nom').value.trim();
    const mot_de_passe = document.getElementById('login-pass').value.trim();
    const errorEl = document.getElementById('login-error');
    errorEl.textContent = '';
    document.getElementById('go-vendeur-login').addEventListener('click', (e) => {
      e.preventDefault();
      navigateTo('vendeur-login');
    });

    try {
      // Login via API (endpoint spécial car pas /api/admin mais /api)
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom, mot_de_passe })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      localStorage.setItem('token', data.token);
      // Redirige vers dashboard
      if (typeof navigateTo === 'function') navigateTo('dashboard');
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });
}
// On expose la fonction globalement pour le routeur
window.init_login = init_login;