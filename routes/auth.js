const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const authMiddleware = require('../middleware/authMiddleware');
require('dotenv').config();

// POST /api/admin/login
router.post('/admin/login', async (req, res) => {
  const { nom, mot_de_passe } = req.body;

  if (!nom || !mot_de_passe) {
    return res.status(400).json({ message: 'Nom et mot de passe requis' });
  }

  try {
    const result = await pool.query('SELECT * FROM admin WHERE nom = $1', [nom]);
    const admin = result.rows[0];

    if (!admin) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }

    const motDePasseValide = await bcrypt.compare(mot_de_passe, admin.mot_de_passe);
    if (!motDePasseValide) {
      return res.status(401).json({ message: 'Identifiants incorrects' });
    }

    const token = jwt.sign(
      { id: admin.id, nom: admin.nom, role: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({ token, admin: { id: admin.id, nom: admin.nom } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Exemple de route protégée : profil admin
router.get('/admin/profile', authMiddleware, async (req, res) => {
  // On vérifie que l'utilisateur est bien admin (le middleware a décodé le token)
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Accès interdit' });
  }
  res.json({ message: `Bienvenue ${req.user.nom}, tu es admin suprême.` });
});

module.exports = router;