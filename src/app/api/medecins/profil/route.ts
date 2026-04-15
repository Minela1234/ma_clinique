// src/app/api/medecins/profil/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

export async function POST(request: NextRequest) {
  try {
    // 1. Vérifier le token
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];
    if (!token) {
      return NextResponse.json({ message: "Token manquant" }, { status: 401 });
    }

    // 2. Décoder le token
    const userConnecte = verifierToken(token);

    // 3. Vérifier que c'est bien un MEDECIN
    if (userConnecte.role !== "MEDECIN") {
      return NextResponse.json(
        { message: "Accès réservé aux médecins" },
        { status: 403 }
      );
    }

    // 4. Vérifier qu'il n'a pas déjà un profil médecin
    const profilExistant = await prisma.medecin.findUnique({
      where: { userId: userConnecte.id },
    });

    if (profilExistant) {
      return NextResponse.json(
        { message: "Vous avez déjà un profil médecin" },
        { status: 409 }
      );
    }

    // 5. Récupérer les données
    const body = await request.json();
    const { specialite, tarif, bio } = body;

    if (!specialite || !tarif) {
      return NextResponse.json(
        { message: "Spécialité et tarif sont obligatoires" },
        { status: 400 }
      );
    }

    // 6. Créer le profil médecin
    const medecin = await prisma.medecin.create({
      data: {
        userId: userConnecte.id,
        specialite,
        tarif,
        bio: bio || null,
      },
    });

    return NextResponse.json(
      { message: "Profil médecin créé avec succès", medecin },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erreur création profil médecin:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}