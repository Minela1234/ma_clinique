// src/app/api/urgences/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

// ================================
// 📋 GET — Voir tous les RDV urgents
// ================================
// Accessible par MEDECIN et ADMIN
export async function GET(request: NextRequest) {
  try {
    // 1. Vérifier le token
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { message: "Token manquant" },
        { status: 401 }
      );
    }

    // 2. Décoder le token
    const userConnecte = verifierToken(token);

    // 3. Seuls les médecins et admins peuvent voir les urgences
    if (userConnecte.role === "PATIENT") {
      return NextResponse.json(
        { message: "Accès refusé" },
        { status: 403 }
      );
    }

    let urgences;

    if (userConnecte.role === "MEDECIN") {
      // Le médecin voit uniquement SES urgences
      const medecin = await prisma.medecin.findUnique({
        where: { userId: userConnecte.id },
      });

      if (!medecin) {
        return NextResponse.json(
          { message: "Profil médecin introuvable" },
          { status: 404 }
        );
      }

      urgences = await prisma.rendezVous.findMany({
        where: {
          medecinId: medecin.id,
          est_urgent: true,         // ← uniquement les urgences
          statut: "EN_ATTENTE",     // ← pas encore traitées
        },
        include: {
          patient: {
            select: {
              nom: true,
              prenom: true,
              email: true,
              telephone: true,
            },
          },
          disponibilite: true,
        },
        orderBy: { createdAt: "asc" }, // ← les plus anciennes en premier
      });

    } else {
      // L'admin voit TOUTES les urgences
      urgences = await prisma.rendezVous.findMany({
        where: {
          est_urgent: true,
          statut: "EN_ATTENTE",
        },
        include: {
          patient: {
            select: {
              nom: true,
              prenom: true,
              email: true,
              telephone: true,
            },
          },
          medecin: {
            include: {
              user: {
                select: { nom: true, prenom: true },
              },
            },
          },
          disponibilite: true,
        },
        orderBy: { createdAt: "asc" },
      });
    }

    return NextResponse.json(
      {
        total: urgences.length, // ← nombre total d'urgences
        urgences,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur GET urgences:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// 🚨 POST — Créer un RDV urgent
// ================================
// Accessible uniquement par un PATIENT
// Différence avec un RDV normal :
// - est_urgent = true
// - pas besoin de choisir un créneau existant
// - le premier créneau libre du médecin est attribué automatiquement
export async function POST(request: NextRequest) {
  try {
    // 1. Vérifier le token
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { message: "Token manquant" },
        { status: 401 }
      );
    }

    // 2. Décoder le token
    const userConnecte = verifierToken(token);

    // 3. Vérifier que c'est un PATIENT
    if (userConnecte.role !== "PATIENT") {
      return NextResponse.json(
        { message: "Seul un patient peut créer une urgence" },
        { status: 403 }
      );
    }

    // 4. Récupérer les données
    const body = await request.json();
    const { medecinId, motif } = body;

    if (!medecinId || !motif) {
      return NextResponse.json(
        { message: "medecinId et motif sont obligatoires" },
        { status: 400 }
      );
    }

    // 5. Vérifier que le médecin existe
    const medecin = await prisma.medecin.findUnique({
      where: { id: medecinId },
    });

    if (!medecin) {
      return NextResponse.json(
        { message: "Médecin introuvable" },
        { status: 404 }
      );
    }

    // 6. Trouver automatiquement le PREMIER créneau libre du médecin
    // On prend le créneau le plus proche dans le futur
    const maintenant = new Date();

    const premierCreneau = await prisma.disponibilite.findFirst({
      where: {
        medecinId,
        est_reserve: false,       // ← créneau libre
        date: { gte: maintenant }, // ← dans le futur (gte = supérieur ou égal)
      },
      orderBy: { date: "asc" }, // ← le plus proche d'abord
    });

    if (!premierCreneau) {
      return NextResponse.json(
        {
          message: "Aucun créneau disponible pour ce médecin pour le moment",
        },
        { status: 404 }
      );
    }

    // 7. Créer le RDV urgent dans une transaction
    const resultat = await prisma.$transaction(async (tx) => {

      // Créer le RDV urgent
      const rdvUrgent = await tx.rendezVous.create({
        data: {
          patientId: userConnecte.id,
          medecinId,
          disponibiliteId: premierCreneau.id,
          motif,
          est_urgent: true,     // ← marqué comme urgent
          statut: "EN_ATTENTE",
        },
      });

      // Bloquer le créneau immédiatement
      await tx.disponibilite.update({
        where: { id: premierCreneau.id },
        data: { est_reserve: true },
      });

      // Notifier le patient
      await tx.notification.create({
        data: {
          userId: userConnecte.id,
          rendezvousId: rdvUrgent.id,
          message: "🚨 Votre demande d'urgence a été enregistrée. Un médecin va vous contacter rapidement.",
        },
      });

      // Notifier le médecin
      await tx.notification.create({
        data: {
          userId: medecin.userId,  // ← l'user lié au médecin
          rendezvousId: rdvUrgent.id,
          message: `🚨 URGENCE : ${motif} — Un patient nécessite une attention immédiate !`,
        },
      });

      return rdvUrgent;
    });

    return NextResponse.json(
      {
        message: "Demande d'urgence enregistrée avec succès",
        rendezvous: resultat,
        creneau_attribue: {
          date: premierCreneau.date,
          heure_debut: premierCreneau.heure_debut,
          heure_fin: premierCreneau.heure_fin,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erreur POST urgence:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

