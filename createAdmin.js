const bcrypt = require('bcrypt');
const pool = require('./db');

async function createAdmin() {
  const nom = 'Tegra';
  const motDePasse = 'tegra123';
  const hash = await bcrypt.hash(motDePasse, 10);

  try {
    await pool.query(
      'INSERT INTO admin (nom, mot_de_passe) VALUES ($1, $2) ON CONFLICT (nom) DO NOTHING',
      [nom, hash]
    );
    console.log('Admin créé ou déjà existant');
    pool.end();
  } catch (err) {
    console.error(err);
    pool.end();
  }
}

createAdmin();