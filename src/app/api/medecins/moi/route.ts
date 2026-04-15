// src/app/api/medecins/moi/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { message: "Token manquant" },
        { status: 401 }
      );
    }

    const userConnecte = verifierToken(token);

    const medecin = await prisma.medecin.findUnique({
      where: { userId: userConnecte.id },
      include: {
        user: {
          select: {
            nom: true,
            prenom: true,
            email: true,
            telephone: true,
          },
        },
      },
    });

    if (!medecin) {
      return NextResponse.json(
        { message: "Profil médecin introuvable" },
        { status: 404 }
      );
    }

    return NextResponse.json({ medecin }, { status: 200 });

  } catch (error) {
    console.error("Erreur GET /api/medecins/moi :", error);
    return NextResponse.json(
      { message: "Erreur serveur" },
      { status: 500 }
    );
  }
}