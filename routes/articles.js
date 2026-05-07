const express = require('express');
const router = express.Router();
const pool = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

const storageArticles = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/articles/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'article-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const uploadArticle = multer({ storage: storageArticles });

// Toutes ces routes sont réservées à l'admin
router.use(authMiddleware);
router.use((req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès interdit' });
  }
  next();
});

// ----- ARTICLES -----

// GET tous les articles (avec catégorie, stock)
router.get('/articles', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, c.nom as categorie_nom 
       FROM articles a 
       LEFT JOIN categories c ON a.categorie_id = c.id 
       ORDER BY a.nom`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET un article par ID
router.get('/articles/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM articles WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Article non trouvé' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST créer un article
router.post('/articles', uploadArticle.single('photo'), async (req, res) => {
  const { nom, description, categorie_id, genre, taille, couleur, prix_vente, prix_achat, code_barre, quantite_stock, seuil_alerte } = req.body;
  try {
    const image_url = req.file ? `/uploads/articles/${req.file.filename}` : null;
    
    const result = await pool.query(
      `INSERT INTO articles (nom, description, categorie_id, genre, taille, couleur, prix_vente, prix_achat, code_barre, quantite_stock, seuil_alerte, image_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [nom, description, categorie_id, genre, taille, couleur, prix_vente, prix_achat, code_barre, quantite_stock || 0, seuil_alerte || 5, image_url]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Le code barre existe déjà' });
    }
    console.error(err);
    res.status(500).json({ message: 'Erreur création article' });
  }
});

// PUT modifier un article
router.put('/articles/:id', uploadArticle.single('photo'), async (req, res) => {
  const { nom, description, categorie_id, genre, taille, couleur, prix_vente, prix_achat, code_barre, quantite_stock, seuil_alerte, actif } = req.body;
  try {
    const articleExist = await pool.query('SELECT id FROM articles WHERE id = $1', [req.params.id]);
    if (articleExist.rows.length === 0) return res.status(404).json({ message: 'Article non trouvé' });

    let image_url = articleExist.rows[0].image_url;
    if (req.file) {
      image_url = `/uploads/articles/${req.file.filename}`;
    }
    const result = await pool.query(
      `UPDATE articles SET nom=$1, description=$2, categorie_id=$3, genre=$4, taille=$5, couleur=$6, prix_vente=$7, prix_achat=$8, code_barre=$9, quantite_stock=$10, seuil_alerte=$11, actif=$12 ${req.file ? ', image_url=$13' : ''}
       WHERE id=$14 RETURNING *`,
      [nom, description, categorie_id, genre, taille, couleur, prix_vente, prix_achat, code_barre, quantite_stock, seuil_alerte, actif, req.file ? `/uploads/articles/${req.file.filename}` : null, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Article non trouvé' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Le code barre existe déjà' });
    }
    console.error(err);
    res.status(500).json({ message: 'Erreur modification article' });
  }
});

// DELETE supprimer un article (ou désactiver)
router.delete('/articles/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM articles WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Article non trouvé' });
    res.json({ message: 'Article supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur suppression' });
  }
});

// GET articles en alerte (stock bas)
router.get('/articles/alerte', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM articles WHERE quantite_stock <= seuil_alerte AND actif = true ORDER BY quantite_stock'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// ----- ENTRÉE DE STOCK -----
router.post('/articles/:id/entree-stock', async (req, res) => {
  const { quantite, prix_achat, fournisseur_id, commentaire } = req.body;
  if (!quantite || quantite <= 0) return res.status(400).json({ message: 'Quantité invalide' });

  try {
    // Vérifier l'article existe
    const art = await pool.query('SELECT id, quantite_stock, prix_achat FROM articles WHERE id = $1', [req.params.id]);
    if (art.rows.length === 0) return res.status(404).json({ message: 'Article non trouvé' });

    // Mettre à jour le stock
    const nouveauStock = art.rows[0].quantite_stock + parseInt(quantite);
    await pool.query('UPDATE articles SET quantite_stock = $1, prix_achat = $2 WHERE id = $3',
      [nouveauStock, prix_achat || art.rows[0].prix_achat, req.params.id]);

    // Créer le mouvement
    await pool.query(
      `INSERT INTO mouvements_stock (article_id, type_mouvement, quantite, stock_apres, vendeur_id, fournisseur_id, prix_unitaire, commentaire)
       VALUES ($1, 'entree', $2, $3, $4, $5, $6, $7)`,
      [req.params.id, quantite, nouveauStock, req.user.id, fournisseur_id, prix_achat, commentaire]
    );

    res.json({ message: 'Stock mis à jour', nouveau_stock: nouveauStock });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur entrée de stock' });
  }
});

// ----- MOUVEMENTS -----
router.get('/mouvements', async (req, res) => {
  const { article_id } = req.query;
  try {
    let query = `
      SELECT m.*, a.nom as article_nom, v.nom as vendeur_nom, f.nom as fournisseur_nom
      FROM mouvements_stock m
      LEFT JOIN articles a ON m.article_id = a.id
      LEFT JOIN vendeurs v ON m.vendeur_id = v.id
      LEFT JOIN fournisseurs f ON m.fournisseur_id = f.id
    `;
    const params = [];
    if (article_id) {
      query += ' WHERE m.article_id = $1';
      params.push(article_id);
    }
    query += ' ORDER BY m.date_mouvement DESC LIMIT 200';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// ----- CATÉGORIES (CRUD simple) -----
router.get('/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM categories ORDER BY nom');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/categories', async (req, res) => {
  const { nom } = req.body;
  if (!nom) return res.status(400).json({ message: 'Nom requis' });
  try {
    const result = await pool.query('INSERT INTO categories (nom) VALUES ($1) RETURNING *', [nom]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Catégorie existante' });
    console.error(err);
    res.status(500).json({ message: 'Erreur création' });
  }
});

router.put('/categories/:id', async (req, res) => {
  const { nom } = req.body;
  try {
    const result = await pool.query('UPDATE categories SET nom=$1 WHERE id=$2 RETURNING *', [nom, req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Non trouvé' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur modification' });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM categories WHERE id=$1', [req.params.id]);
    res.json({ message: 'Catégorie supprimée' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur suppression' });
  }
});

// ----- FOURNISSEURS (CRUD simple) -----
router.get('/fournisseurs', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM fournisseurs ORDER BY nom');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

router.post('/fournisseurs', async (req, res) => {
  const { nom, contact, adresse } = req.body;
  if (!nom) return res.status(400).json({ message: 'Nom requis' });
  try {
    const result = await pool.query('INSERT INTO fournisseurs (nom, contact, adresse) VALUES ($1,$2,$3) RETURNING *', [nom, contact, adresse]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur création' });
  }
});

router.put('/fournisseurs/:id', async (req, res) => {
  const { nom, contact, adresse } = req.body;
  try {
    const result = await pool.query('UPDATE fournisseurs SET nom=$1, contact=$2, adresse=$3 WHERE id=$4 RETURNING *', [nom, contact, adresse, req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Non trouvé' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur modification' });
  }
});

router.delete('/fournisseurs/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM fournisseurs WHERE id=$1', [req.params.id]);
    res.json({ message: 'Fournisseur supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur suppression' });
  }
});

module.exports = router;