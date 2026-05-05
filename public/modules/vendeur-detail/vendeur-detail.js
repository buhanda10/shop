async function init_vendeur_detail() {
  const params = window.getViewParams ? window.getViewParams() : {};
  const vendeurId = params.id;
  if (!vendeurId) {
    alert('Aucun vendeur sélectionné');
    navigateTo('vendeurs');
    return;
  }

  const form = document.getElementById('detail-form');
  const errorEl = document.getElementById('detail-error');
  const btnRetour = document.getElementById('btn-retour');

  btnRetour.addEventListener('click', () => navigateTo('vendeurs'));

  // Charger les données du vendeur
  try {
    const data = await apiFetch(`/vendeurs/${vendeurId}`);
    remplirFormulaire(data);
  } catch (err) {
    errorEl.textContent = 'Impossible de charger le vendeur';
    return;
  }

  // Soumission du formulaire
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';

    const formData = new FormData(form);
    // Ajout manuel des champs qui ne sont pas des input directs
    formData.append('nom', document.getElementById('detail-nom').value);
    formData.append('prenom', document.getElementById('detail-prenom').value);
    formData.append('postnom', document.getElementById('detail-postnom').value);
    formData.append('adresse', document.getElementById('detail-adresse').value);
    formData.append('telephone', document.getElementById('detail-telephone').value);
    formData.append('salaire', document.getElementById('detail-salaire').value);
    formData.append('actif', document.getElementById('detail-actif').value);

    const motDePasse = document.getElementById('detail-password').value;
    if (motDePasse) {
      formData.append('mot_de_passe', motDePasse);
    }

    // Si une nouvelle photo est sélectionnée, elle est déjà dans formData via l'input file
    // Note : l'input file "photo" doit avoir name="photo" (c'est le cas)

    try {
      const updated = await fetch(`/api/admin/vendeurs/${vendeurId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
          // Pas de Content-Type ici, le navigateur le met avec la boundary multipart
        },
        body: formData
      });
      if (!updated.ok) {
        const errData = await updated.json();
        throw new Error(errData.message);
      }
      alert('Vendeur mis à jour');
      // Recharger les données pour afficher la nouvelle photo éventuellement
      const data = await apiFetch(`/vendeurs/${vendeurId}`);
      remplirFormulaire(data);
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });
}

function remplirFormulaire(vendeur) {
  document.getElementById('detail-id').value = vendeur.id;
  document.getElementById('detail-nom').value = vendeur.nom || '';
  document.getElementById('detail-prenom').value = vendeur.prenom || '';
  document.getElementById('detail-postnom').value = vendeur.postnom || '';
  document.getElementById('detail-adresse').value = vendeur.adresse || '';
  document.getElementById('detail-telephone').value = vendeur.telephone || '';
  document.getElementById('detail-salaire').value = vendeur.salaire || '';
  document.getElementById('detail-actif').value = vendeur.actif.toString();
  document.getElementById('detail-password').value = '';

  // Affichage de la photo
  const photoImg = document.getElementById('current-photo');
  const noPhoto = document.getElementById('no-photo');
  if (vendeur.photo_url) {
    photoImg.src = vendeur.photo_url;
    photoImg.style.display = 'block';
    if (noPhoto) noPhoto.style.display = 'none';
  } else {
    photoImg.style.display = 'none';
    if (noPhoto) noPhoto.style.display = 'block';
  }

  document.getElementById('detail-nom-complet').textContent = 
    [vendeur.prenom, vendeur.nom, vendeur.postnom].filter(Boolean).join(' ');
}

window.init_vendeur_detail = init_vendeur_detail;