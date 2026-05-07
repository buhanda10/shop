async function init_article_form() {
  const params = getViewParams();
  const isEdit = params.id != null;
  const articleId = params.id;

  document.getElementById('form-title').textContent = isEdit ? "Modifier l'article" : "Ajouter un article";

  // Charger les catégories
  try {
    const categories = await apiFetch('/categories');
    const select = document.getElementById('article-categorie');
    select.innerHTML = '<option value="">Aucune</option>';
    categories.forEach(cat => {
      select.innerHTML += `<option value="${cat.id}">${cat.nom}</option>`;
    });
  } catch (e) {}

  // Si édition, charger l'article
  if (isEdit) {
    try {
      const article = await apiFetch(`/articles/${articleId}`);
      document.getElementById('article-id').value = article.id;
      document.getElementById('article-nom').value = article.nom;
      document.getElementById('article-description').value = article.description || '';
      document.getElementById('article-categorie').value = article.categorie_id || '';
      document.getElementById('article-genre').value = article.genre || '';
      document.getElementById('article-taille').value = article.taille || '';
      document.getElementById('article-couleur').value = article.couleur || '';
      document.getElementById('article-prix-vente').value = article.prix_vente;
      document.getElementById('article-prix-achat').value = article.prix_achat || '';
      document.getElementById('article-code-barre').value = article.code_barre || '';
      document.getElementById('article-quantite').value = article.quantite_stock;
      document.getElementById('article-seuil').value = article.seuil_alerte;
      document.getElementById('article-actif').value = article.actif.toString();

      // Gérer l'aperçu de l'image
      const photoImg = document.getElementById('current-photo-article');
      const noPhoto = document.getElementById('no-photo-article');
      if (article.image_url) {
        photoImg.src = article.image_url;
        photoImg.style.display = 'block';
        if (noPhoto) noPhoto.style.display = 'none';
      } else {
        photoImg.style.display = 'none';
        if (noPhoto) noPhoto.style.display = 'block';
      }
    } catch (err) {
      alert('Erreur chargement article');
      navigateTo('articles');
    }
  }

  // Soumission du formulaire
  document.getElementById('article-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);


    // Méthode simple : on récupère les valeurs via JavaScript et on les ajoute au FormData.
    const formDataManual = new FormData();
    formDataManual.append('nom', document.getElementById('article-nom').value);
    formDataManual.append('description', document.getElementById('article-description').value);
    formDataManual.append('categorie_id', document.getElementById('article-categorie').value || '');
    formDataManual.append('genre', document.getElementById('article-genre').value || '');
    formDataManual.append('taille', document.getElementById('article-taille').value || '');
    formDataManual.append('couleur', document.getElementById('article-couleur').value || '');
    formDataManual.append('prix_vente', document.getElementById('article-prix-vente').value);
    formDataManual.append('prix_achat', document.getElementById('article-prix-achat').value || '');
    formDataManual.append('code_barre', document.getElementById('article-code-barre').value || '');
    formDataManual.append('quantite_stock', document.getElementById('article-quantite').value || '0');
    formDataManual.append('seuil_alerte', document.getElementById('article-seuil').value || '5');
    formDataManual.append('actif', document.getElementById('article-actif').value);

    // Ajouter l'image si un fichier est sélectionné
    const photoInput = document.getElementById('article-photo');
    if (photoInput.files.length > 0) {
      formDataManual.append('photo', photoInput.files[0]);
    }

    const id = document.getElementById('article-id').value;
    const url = id ? `/articles/${id}` : '/articles';
    const method = id ? 'PUT' : 'POST';

    try {
      // Pour envoyer un FormData, on ne doit pas définir Content-Type (fetch le fait automatiquement avec boundary)
      const response = await fetch(`/api/admin${url}`, {
        method: method,
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formDataManual
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Erreur');
      navigateTo('articles');
    } catch (err) {
      document.getElementById('form-error').textContent = err.message;
    }
  });
}

window.init_article_form = init_article_form;