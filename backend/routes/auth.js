const express = require('express');//creer les routes API
const bcrypt = require('bcryptjs');//hash mot de passe
const jwt = require('jsonwebtoken');//cree le token
const prisma = require('../prisma');//communiquer avec la bd
const { authenticate,authorize } = require('../middleware/auth');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const { sendResetCode } = require('../lib/mailer');
const router = express.Router(); //cree le routeur

router.post('/register', async (req, res) => {
  try {
    const { full_name, email, phone, password } = req.body;
    if (!full_name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Tous les champs sont obligatoires' });
    }
    if (password.length < 6 ) {
      return res.status(400).json({ message: 'Mot de passe trop court (6 caractères minimum)' });
    }
    const regexPhone = /^\d+$/;
    if (!regexPhone.test(phone)) {
      return res.status(400).json({ message: 'Le numéro de téléphone doit contenir uniquement des chiffres' });
    }

    const exists = await prisma.users.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ message: 'Cet email est déjà utilisé' });

    const password_hash = await bcrypt.hash(password, 10);
    //ajout  d'un user dans la base 
    const user = await prisma.users.create({
      data: { full_name, email, phone, password_hash, role: 'CLIENT' },
    });

    const { password_hash: _, ...safeUser } = user; // on n'envoie jamais le hash
    res.status(201).json(safeUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Connexion : pour tous les rôles
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe obligatoires' });
    }

    const user = await prisma.users.findUnique({ where: { email } });
    const valid = user && (await bcrypt.compare(password, user.password_hash));
    if (!valid) return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    if (!user.is_active) return res.status(403).json({ message: 'Compte désactivé' });

    const token = jwt.sign(
      {
        id: user.id.toString(),
        role: user.role,
        restaurantId: user.restaurant_id ? user.restaurant_id.toString() : null,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const {password_hash, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Profil de l'utilisateur connecté
router.get('/me', authenticate, async (req, res) => {
  //findUnique() recherche l'utilisateur dans la base de données
  const user = await prisma.users.findUnique({ where: { id: BigInt(req.user.id) } });
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' });
  const { password_hash, ...safeUser } = user;
  res.json(safeUser);
});

// ---------- MOT DE PASSE OUBLIÉ ----------

// Limite par adresse IP : 20 requêtes toutes les 15 minutes sur ces deux routes
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives, réessaie dans quelques minutes' },
});

const findUserByEmail = (email) =>
  prisma.users.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });

// Les SuperAdmin et les comptes désactivés ne peuvent pas réinitialiser leur mot de passe
const canReset = (user) => user && user.is_active && user.role !== 'SUPER_ADMIN';

// Étape 1 : envoie un code à 6 chiffres par email
router.post('/forgot-password', resetLimiter, async (req, res) => {
  // Même réponse dans tous les cas, pour ne pas révéler quels emails existent
  const generic = { message: "Si un compte existe avec cet email, un code de vérification vient d'être envoyé." };

  try {
    const email = String(req.body.email || '').trim();
    if (!email) return res.status(400).json({ message: 'Email obligatoire' });

    const user = await findUserByEmail(email);
    if (!canReset(user)) return res.json(generic);

    // Un seul envoi par minute et par compte
    const last = await prisma.password_resets.findFirst({
      where: { user_id: user.id },
      orderBy: { created_at: 'desc' },
    });
    if (last && Date.now() - last.created_at.getTime() < 60 * 1000) return res.json(generic);

    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const code_hash = await bcrypt.hash(code, 10);

    // Un seul code actif par compte : le nouveau remplace l'ancien
    await prisma.password_resets.deleteMany({ where: { user_id: user.id } });
    await prisma.password_resets.create({
      data: {
        user_id: user.id,
        code_hash,
        expires_at: new Date(Date.now() + 15 * 60 * 1000),
        created_at: new Date(),
      },
    });

    try {
      await sendResetCode(user.email, user.full_name, code);
    } catch (mailErr) {
      // L'erreur n'est visible que dans ce terminal : la réponse reste identique
      console.error("Envoi de l'email impossible :", mailErr.message);
      await prisma.password_resets.deleteMany({ where: { user_id: user.id } });
    }
    res.json(generic);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Étape 2 : vérifie le code et enregistre le nouveau mot de passe
router.post('/reset-password', resetLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim();
    const code = String(req.body.code || '').trim();
    const password = String(req.body.password || '');

    if (!email || !code || !password) {
      return res.status(400).json({ message: 'Email, code et nouveau mot de passe obligatoires' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Mot de passe trop court (6 caractères minimum)' });
    }

    const invalid = { message: 'Code invalide ou expiré' };
    const user = await findUserByEmail(email);
    if (!canReset(user)) return res.status(400).json(invalid);

    const reset = await prisma.password_resets.findFirst({ where: { user_id: user.id } });
    if (!reset || reset.expires_at < new Date()) {
      await prisma.password_resets.deleteMany({ where: { user_id: user.id } });
      return res.status(400).json(invalid);
    }
    if (reset.attempts >= 5) {
      await prisma.password_resets.deleteMany({ where: { user_id: user.id } });
      return res.status(400).json({ message: 'Trop d\'essais : demande un nouveau code' });
    }

    const ok = await bcrypt.compare(code, reset.code_hash);
    if (!ok) {
      await prisma.password_resets.update({
        where: { id: reset.id },
        data: { attempts: { increment: 1 } },
      });
      return res.status(400).json(invalid);
    }

    const password_hash = await bcrypt.hash(password, 10);
    await prisma.$transaction([
      prisma.users.update({ where: { id: user.id }, data: { password_hash } }),
      prisma.password_resets.deleteMany({ where: { user_id: user.id } }), // le code ne sert qu'une fois
    ]);
    res.json({ message: 'Mot de passe modifié. Tu peux te connecter.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// ---------- MODIFIER SON PROFIL ----------

// Un client modifie son email et/ou son téléphone
router.put('/profile', authenticate, authorize('CLIENT','Driver'), async (req, res) => {
  try {
    const user = await prisma.users.findUnique({ where: { id: BigInt(req.user.id) } });
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' });

    const data = {};
    // Le livreur ne peut changer que son téléphone : son email est son identifiant, créé par l'administration
    if (user.role === 'DRIVER' && req.body.email !== undefined && String(req.body.email).trim() !== user.email) {
      return res.status(403).json({ message: 'Le livreur ne peut pas modifier son email' });
    }
    if (req.body.phone !== undefined) {
      const phone = String(req.body.phone).trim();
      if (!/^\+?[0-9 ]{8,18}$/.test(phone)) {
        return res.status(400).json({ message: 'Téléphone invalide (chiffres uniquement, 8 minimum)' });
      }
      if (phone !== user.phone) data.phone = phone;
    }

    if (req.body.email !== undefined) {
      const email = String(req.body.email).trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
        return res.status(400).json({ message: 'Email invalide' });
      }
      if (email !== user.email) {
        // Changer l'email demande le mot de passe actuel.
        // On répond 400 (et pas 401), sinon l'app déconnecterait le client.
        const ok = await bcrypt.compare(String(req.body.current_password || ''), user.password_hash);
        if (!ok) return res.status(400).json({ message: 'Mot de passe actuel incorrect' });

        const taken = await prisma.users.findFirst({
          where: { email: { equals: email, mode: 'insensitive' }, NOT: { id: user.id } },
        });
        if (taken) return res.status(409).json({ message: 'Cet email est déjà utilisé' });
        data.email = email;
      }
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: 'Aucune modification' });
    }

    const updated = await prisma.users.update({ where: { id: user.id }, data });
    const { password_hash, ...safeUser } = updated;
    res.json(safeUser);
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ message: 'Cet email est déjà utilisé' });
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});
module.exports = router;