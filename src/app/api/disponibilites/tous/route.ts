// src/app/api/disponibilites/tous/route.ts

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

    verifierToken(token);

    const { searchParams } = new URL(request.url);
    const medecinId = searchParams.get("medecinId");

    if (!medecinId) {
      return NextResponse.json(
        { message: "medecinId obligatoire" },
        { status: 400 }
      );
    }

    const disponibilites = await prisma.disponibilite.findMany({
      where: { medecinId: parseInt(medecinId) },
      orderBy: [
        { date: "asc" },
        { heure_debut: "asc" },
      ],
    });

    return NextResponse.json({ disponibilites }, { status: 200 });

  } catch (error) {
    console.error("Erreur GET /api/disponibilites/tous :", error);
    return NextResponse.json(
      { message: "Erreur serveur" },
      { status: 500 }
    );
  }
}
