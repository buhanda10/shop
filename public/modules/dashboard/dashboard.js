async function init_dashboard() {
  try {
    const data = await apiFetch('/dashboard');
    document.getElementById('stat-vendeurs').textContent = data.nbVendeurs;
    document.getElementById('stat-articles').textContent = data.nbArticles;
    document.getElementById('stat-ca').textContent = data.caJour + ' FCFA';
    document.getElementById('stat-ventes').textContent = data.nbVentesJour;
    document.getElementById('stat-stock-bas').textContent = data.nbStockBas;
  } catch (err) {
    alert('Erreur chargement dashboard');
    if (typeof navigateTo === 'function') navigateTo('login');
  }
}
window.init_dashboard = init_dashboard;