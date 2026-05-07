function init_vendeur_login() {
  document.getElementById('vendeur-login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nom = document.getElementById('vendeur-login-nom').value.trim();
    const mot_de_passe = document.getElementById('vendeur-login-pass').value.trim();
    const errorEl = document.getElementById('vendeur-login-error');
    errorEl.textContent = '';
    document.getElementById('go-admin-login').addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo('login');
    });

    try {
      const res = await fetch('/api/vendeur/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nom, mot_de_passe })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      localStorage.setItem('token', data.token);
      // Redirige vers le dashboard vendeur
      if (typeof navigateTo === 'function') navigateTo('vendeur-dashboard');
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });
}
window.init_vendeur_login = init_vendeur_login;