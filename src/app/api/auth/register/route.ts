// src/app/api/auth/register/route.ts

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    // 1. On récupère les données envoyées par le client
    const body = await request.json();
    const { nom, prenom, email, password, telephone, role } = body;

    // 2. On vérifie que les champs obligatoires sont présents
    if (!nom || !prenom || !email || !password) {
      return NextResponse.json(
        { message: "Tous les champs obligatoires doivent être remplis" },
        { status: 400 } // 400 = Bad Request
      );
    }

    // 3. On vérifie si l'email existe déjà dans la base de données
    const userExistant = await prisma.user.findUnique({
      where: { email },
    });

    if (userExistant) {
      return NextResponse.json(
        { message: "Cet email est déjà utilisé" },
        { status: 409 } // 409 = Conflict
      );
    }

    // 4. On hashe le mot de passe avant de le stocker
    // Le "10" = niveau de sécurité (plus c'est élevé, plus c'est lent mais sécurisé)
    const passwordHashe = await bcrypt.hash(password, 10);

    // 5. On crée l'utilisateur dans la base de données
    const nouvelUser = await prisma.user.create({
      data: {
        nom,
        prenom,
        email,
        password: passwordHashe, // ← jamais le mot de passe en clair !
        telephone: telephone || null,
        role: role || "PATIENT", // par défaut c'est un patient
      },
    });

    // 6. On retourne la réponse sans le mot de passe
    return NextResponse.json(
      {
        message: "Compte créé avec succès",
        user: {
          id: nouvelUser.id,
          nom: nouvelUser.nom,
          prenom: nouvelUser.prenom,
          email: nouvelUser.email,
          role: nouvelUser.role,
        },
      },
      { status: 201 } // 201 = Created
    );
  } catch (error) {
    console.error("Erreur inscription:", error);
    return NextResponse.json(
      { message: "Erreur serveur" },
      { status: 500 } // 500 = Internal Server Error
    );
  }
}