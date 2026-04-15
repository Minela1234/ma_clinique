// src/app/api/medecins/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

// ================================
// 📋 GET — Liste tous les médecins
// ================================
export async function GET() {
  try {
    const medecins = await prisma.medecin.findMany({
      include: {
        user: {
          select: {
            // select = on choisit uniquement les champs qu'on veut
            // on exclut le password pour la sécurité
            id: true,
            nom: true,
            prenom: true,
            email: true,
            telephone: true,
          },
        },
      },
    });

    return NextResponse.json({ medecins }, { status: 200 });
  } catch (error) {
    console.error("Erreur GET médecins:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// ➕ POST — Créer un profil médecin
// ================================
// Accessible uniquement par un ADMIN
export async function POST(request: NextRequest) {
  try {
    // 1. Vérifier le token JWT
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { message: "Token manquant" },
        { status: 401 }
      );
    }

    // 2. Décoder le token pour récupérer les infos de l'utilisateur
    const userConnecte = verifierToken(token);

    // 3. Vérifier que c'est bien un ADMIN
    if (userConnecte.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Accès refusé : réservé aux admins" },
        { status: 403 } // 403 = Forbidden
      );
    }

    // 4. Récupérer les données du body
    const body = await request.json();
    const { userId, specialite, tarif, bio, photo_url } = body;

    // 5. Vérifier les champs obligatoires
    if (!userId || !specialite || !tarif) {
      return NextResponse.json(
        { message: "userId, specialite et tarif sont obligatoires" },
        { status: 400 }
      );
    }

    // 6. Vérifier que l'user existe et a le rôle MEDECIN
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.role !== "MEDECIN") {
      return NextResponse.json(
        { message: "Cet utilisateur n'existe pas ou n'est pas un médecin" },
        { status: 404 }
      );
    }

    // 7. Créer le profil médecin
    const medecin = await prisma.medecin.create({
      data: {
        userId,
        specialite,
        tarif,
        bio: bio || null,
        photo_url: photo_url || null,
      },
    });

    return NextResponse.json(
      { message: "Profil médecin créé avec succès", medecin },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur POST médecin:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}