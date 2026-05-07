async function init_vendeur_dashboard() {
  try {
    const vendeur = await fetch('/api/vendeur/profile', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    }).then(res => res.json());

    document.getElementById('vendeur-nom').textContent = vendeur.nom || '';
    document.getElementById('vendeur-prenom').textContent = vendeur.prenom || '';
    document.getElementById('vendeur-tel').textContent = vendeur.telephone || '-';
    document.getElementById('vendeur-adresse').textContent = vendeur.adresse || '-';

    if (vendeur.photo_url) {
      const photo = document.getElementById('vendeur-photo');
      photo.src = vendeur.photo_url;
      photo.style.display = 'block';
    }
  } catch (err) {
    alert('Erreur chargement du profil');
    if (typeof navigateTo === 'function') navigateTo('vendeur-login');
  }
}
window.init_vendeur_dashboard = init_vendeur_dashboard;