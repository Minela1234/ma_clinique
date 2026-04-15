// src/app/api/auth/login/route.ts

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { signerToken } from "@/lib/jwt";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, role } = body; // ✅ on récupère aussi role

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email et mot de passe obligatoires" },
        { status: 400 }
      );
    }

    // Chercher l'utilisateur par email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { message: "Email ou mot de passe incorrect" },
        { status: 401 }
      );
    }

    // ✅ Vérifier que le rôle correspond à l'onglet sélectionné
    // Si l'utilisateur essaie de se connecter avec le mauvais onglet
    if (role && user.role !== role) {
      return NextResponse.json(
        {
          message: `Ce compte n'est pas un compte ${
            role === "PATIENT" ? "Patient" :
            role === "MEDECIN" ? "Médecin" : "Administrateur"
          }. Veuillez sélectionner le bon profil.`,
        },
        { status: 403 } // 403 = Forbidden
      );
    }

    // Vérifier le mot de passe
    const passwordCorrect = await bcrypt.compare(password, user.password);

    if (!passwordCorrect) {
      return NextResponse.json(
        { message: "Email ou mot de passe incorrect" },
        { status: 401 }
      );
    }

    // Créer le token JWT
    const token = signerToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json(
      {
        message: "Connexion réussie",
        token,
        user: {
          id: user.id,
          nom: user.nom,
          prenom: user.prenom,
          email: user.email,
          role: user.role,
        },
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur connexion:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}