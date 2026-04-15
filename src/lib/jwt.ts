// lib/jwt.ts

import jwt from "jsonwebtoken";

// On récupère la clé secrète depuis le fichier .env
const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN as string;

// ================================
// 🔐 Créer un token JWT
// ================================
// On appelle cette fonction après une connexion réussie
// Elle reçoit les infos de l'utilisateur et retourne un token
export function signerToken(payload: {
  id: number;
  email: string;
  role: string;
}): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN, // le token expire après 7 jours
  });
}

// ================================
// ✅ Vérifier un token JWT
// ================================
// On appelle cette fonction pour vérifier si le token est valide
// Elle retourne les infos de l'utilisateur si le token est bon
export function verifierToken(token: string): {
  id: number;
  email: string;
  role: string;
} {
  return jwt.verify(token, JWT_SECRET) as {
    id: number;
    email: string;
    role: string;
  };
}