const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcrypt');
const authMiddleware = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

// Configuration du stockage des photos
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/vendeurs/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'vendeur-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Middleware pour vérifier que l'utilisateur est admin
router.use(authMiddleware);
router.use((req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès interdit, réservé à l\'admin' });
  }
  next();
});

// --- DASHBOARD ---
router.get('/dashboard', async (req, res) => {
  try {
    const totalVendeurs = await pool.query('SELECT COUNT(*) FROM vendeurs');
    const totalArticles = await pool.query('SELECT COUNT(*) FROM articles WHERE actif = true');
    const ventesDuJour = await pool.query(
      `SELECT COALESCE(SUM(total_ttc), 0) as ca, COUNT(*) as nb_ventes 
       FROM ventes WHERE DATE(date_vente) = CURRENT_DATE`
    );
    const stockBas = await pool.query(
      'SELECT COUNT(*) FROM articles WHERE quantite_stock <= seuil_alerte AND actif = true'
    );

    res.json({
      nbVendeurs: parseInt(totalVendeurs.rows[0].count),
      nbArticles: parseInt(totalArticles.rows[0].count),
      caJour: parseFloat(ventesDuJour.rows[0].ca),
      nbVentesJour: parseInt(ventesDuJour.rows[0].nb_ventes),
      nbStockBas: parseInt(stockBas.rows[0].count)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur dashboard' });
  }
});

// --- GESTION DES VENDEURS ---

// GET tous les vendeurs
router.get('/vendeurs', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nom, actif, derniere_connexion, created_at FROM vendeurs ORDER BY id'
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur récupération vendeurs' });
  }
});

// POST créer un vendeur
router.post('/vendeurs', async (req, res) => {
  const { nom, mot_de_passe } = req.body;
  if (!nom || !mot_de_passe) {
    return res.status(400).json({ message: 'Nom et mot de passe requis' });
  }
  try {
    const hash = await bcrypt.hash(mot_de_passe, 10);
    const result = await pool.query(
      'INSERT INTO vendeurs (nom, mot_de_passe) VALUES ($1, $2) RETURNING id, nom, actif, created_at',
      [nom, hash]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Ce nom de vendeur existe déjà' });
    }
    console.error(err);
    res.status(500).json({ message: 'Erreur création vendeur' });
  }
});

// --- GET /vendeurs/:id  ---
router.get('/vendeurs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `SELECT id, nom, prenom, postnom, photo_url, adresse, telephone, salaire, actif, derniere_connexion, created_at
       FROM vendeurs WHERE id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Vendeur non trouvé' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// --- PUT /vendeurs/:id (modification complète avec photo) ---
router.put('/vendeurs/:id', upload.single('photo'), async (req, res) => {
  const { id } = req.params;
  // Récupération des données texte (envoyées en multipart, donc req.body)
  const { nom, prenom, postnom, adresse, telephone, salaire, mot_de_passe, actif } = req.body;

  try {
    // Vérifier si le vendeur existe
    const vendeurExist = await pool.query('SELECT id FROM vendeurs WHERE id = $1', [id]);
    if (vendeurExist.rows.length === 0) {
      return res.status(404).json({ message: 'Vendeur non trouvé' });
    }

    // Préparer la mise à jour
    let query = `UPDATE vendeurs SET 
      nom = $1, prenom = $2, postnom = $3, adresse = $4, telephone = $5, salaire = $6, actif = $7`;
    const params = [nom, prenom || null, postnom || null, adresse || null, telephone || null, salaire || null, actif === 'true'];

    // Si une photo est uploadée, on met à jour le chemin
    if (req.file) {
      query += `, photo_url = $${params.length + 1}`;
      params.push(`/uploads/vendeurs/${req.file.filename}`);
    }

    // Si mot de passe fourni, on le hash et on l'ajoute
    if (mot_de_passe && mot_de_passe.trim() !== '') {
      const bcrypt = require('bcrypt');
      const hash = await bcrypt.hash(mot_de_passe.trim(), 10);
      query += `, mot_de_passe = $${params.length + 1}`;
      params.push(hash);
    }

    query += ` WHERE id = $${params.length + 1} RETURNING *`;
    params.push(id);

    const result = await pool.query(query, params);
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Ce nom est déjà utilisé par un autre vendeur' });
    }
    console.error(err);
    res.status(500).json({ message: 'Erreur modification' });
  }
});

// DELETE supprimer un vendeur
router.delete('/vendeurs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM vendeurs WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Vendeur non trouvé' });
    }
    res.json({ message: 'Vendeur supprimé' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur suppression' });
  }
});

// PATCH activer/désactiver un vendeur
router.patch('/vendeurs/:id/toggle', async (req, res) => {
  const { id } = req.params;
  try {
    // On récupère l'état actuel puis on l'inverse
    const vendeur = await pool.query('SELECT actif FROM vendeurs WHERE id = $1', [id]);
    if (vendeur.rows.length === 0) {
      return res.status(404).json({ message: 'Vendeur non trouvé' });
    }
    const nouvelEtat = !vendeur.rows[0].actif;
    await pool.query('UPDATE vendeurs SET actif = $1 WHERE id = $2', [nouvelEtat, id]);
    res.json({ id, actif: nouvelEtat });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur' });
  }
});


module.exports = router;