const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
require('dotenv').config();

// POST /api/vendeur/login
router.post('/login', async (req, res) => {
  const { nom, mot_de_passe } = req.body;
  if (!nom || !mot_de_passe) {
    return res.status(400).json({ message: 'Nom et mot de passe requis' });
  }

  try {
    const result = await pool.query(
      'SELECT id, nom, mot_de_passe, actif FROM vendeurs WHERE nom = $1',
      [nom]
    );
    const vendeur = result.rows[0];
    if (!vendeur) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }
    if (!vendeur.actif) {
      return res.status(403).json({ message: 'Vendeur désactivé' });
    }

    const valide = await bcrypt.compare(mot_de_passe, vendeur.mot_de_passe);
    if (!valide) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }

    // Mise à jour de la dernière connexion
    await pool.query('UPDATE vendeurs SET derniere_connexion = CURRENT_TIMESTAMP WHERE id = $1', [vendeur.id]);

    const token = jwt.sign(
      { id: vendeur.id, nom: vendeur.nom, role: 'vendeur' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ token, vendeur: { id: vendeur.id, nom: vendeur.nom } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /api/vendeur/profile (protégé)
router.get('/profile', authMiddleware, async (req, res) => {
  if (req.user.role !== 'vendeur') {
    return res.status(403).json({ message: 'Accès interdit' });
  }
  try {
    const result = await pool.query(
      `SELECT id, nom, prenom, postnom, photo_url, adresse, telephone, salaire, actif
       FROM vendeurs WHERE id = $1`,
      [req.user.id]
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

module.exports = router;