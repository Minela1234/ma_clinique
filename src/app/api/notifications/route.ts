// src/app/api/notifications/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

// ================================
// GET — Récupérer les notifications
// ================================
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];
    if (!token) return NextResponse.json({ message: "Token manquant" }, { status: 401 });

    const userConnecte = verifierToken(token);

    const notifications = await prisma.notification.findMany({
      where: { userId: userConnecte.id },
      orderBy: { createdAt: "desc" },
      take: 20, // ← les 20 dernières uniquement
    });

    const nonLues = notifications.filter((n) => !n.est_lue).length;

    return NextResponse.json({ notifications, nonLues }, { status: 200 });

  } catch (error) {
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// PATCH — Marquer comme lue
// ================================
export async function PATCH(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];
    if (!token) return NextResponse.json({ message: "Token manquant" }, { status: 401 });

    const userConnecte = verifierToken(token);
    const body = await request.json();
    const { notificationId, toutMarquer } = body;

    if (toutMarquer) {
      // Marquer TOUTES les notifications comme lues
      await prisma.notification.updateMany({
        where: { userId: userConnecte.id, est_lue: false },
        data: { est_lue: true },
      });
    } else {
      // Marquer une seule notification comme lue
      await prisma.notification.update({
        where: { id: notificationId },
        data: { est_lue: true },
      });
    }

    return NextResponse.json({ message: "Notifications mises à jour" }, { status: 200 });

  } catch (error) {
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}