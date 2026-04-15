// src/app/api/rendezvous/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

// ================================
// 📋 GET — Voir les rendez-vous
// ================================
// Patient → voit ses propres RDV
// Médecin → voit les RDV qui le concernent
// Admin   → voit tous les RDV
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

    let rendezvous;

    // 3. Selon le rôle, on filtre différemment
    if (userConnecte.role === "PATIENT") {
      // Le patient voit uniquement SES rendez-vous
      rendezvous = await prisma.rendezVous.findMany({
        where: { patientId: userConnecte.id },
        include: {
          medecin: {
            include: {
              user: {
                select: { nom: true, prenom: true, email: true },
              },
            },
          },
          disponibilite: true,
          paiement: true,
        },
        orderBy: { createdAt: "desc" },
      });

    } else if (userConnecte.role === "MEDECIN") {
      // Le médecin voit uniquement les RDV qui le concernent
      const medecin = await prisma.medecin.findUnique({
        where: { userId: userConnecte.id },
      });

      if (!medecin) {
        return NextResponse.json(
          { message: "Profil médecin introuvable" },
          { status: 404 }
        );
      }

      rendezvous = await prisma.rendezVous.findMany({
        where: { medecinId: medecin.id },
        include: {
          patient: {
            select: { nom: true, prenom: true, email: true, telephone: true },
          },
          disponibilite: true,
          paiement: true,
        },
        orderBy: { createdAt: "desc" },
      });

    } else {
      // L'admin voit TOUS les rendez-vous
      rendezvous = await prisma.rendezVous.findMany({
        include: {
          patient: {
            select: { nom: true, prenom: true, email: true },
          },
          medecin: {
            include: {
              user: {
                select: { nom: true, prenom: true },
              },
            },
          },
          disponibilite: true,
          paiement: true,
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({ rendezvous }, { status: 200 });

  } catch (error) {
    console.error("Erreur GET rendez-vous:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// ➕ POST — Prendre un rendez-vous
// ================================
// Accessible uniquement par un PATIENT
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
        { message: "Seul un patient peut prendre un rendez-vous" },
        { status: 403 }
      );
    }

    // 4. Récupérer les données
    const body = await request.json();
    const { disponibiliteId, motif, est_urgent } = body;

    if (!disponibiliteId) {
      return NextResponse.json(
        { message: "disponibiliteId est obligatoire" },
        { status: 400 }
      );
    }

    // 5. Vérifier que le créneau existe et est libre
    const disponibilite = await prisma.disponibilite.findUnique({
      where: { id: disponibiliteId },
    });

    if (!disponibilite) {
      return NextResponse.json(
        { message: "Ce créneau n'existe pas" },
        { status: 404 }
      );
    }

    if (disponibilite.est_reserve) {
      return NextResponse.json(
        { message: "Ce créneau est déjà réservé" },
        { status: 409 }
      );
    }

    // 6. Créer le rendez-vous et bloquer le créneau
    const resultat = await prisma.$transaction(async (tx) => {

      // Créer le RDV
      const rdv = await tx.rendezVous.create({
        data: {
          patientId: userConnecte.id,
          medecinId: disponibilite.medecinId,
          disponibiliteId,
          motif: motif || null,
          est_urgent: est_urgent || false,
          statut: "EN_ATTENTE",
        },
      });

      // Marquer le créneau comme réservé
      await tx.disponibilite.update({
        where: { id: disponibiliteId },
        data: { est_reserve: true },
      });

      // Créer une notification pour le médecin
      await tx.notification.create({
        data: {
          userId: userConnecte.id,
          rendezvousId: rdv.id,
          message: est_urgent
            ? "🚨 URGENT : Nouvelle demande de rendez-vous prioritaire !"
            : "Nouvelle demande de rendez-vous en attente de validation",
        },
      });

      return rdv;
    });

    return NextResponse.json(
      {
        message: "Rendez-vous demandé avec succès, en attente de confirmation",
        rendezvous: resultat,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erreur POST rendez-vous:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// ✏️ PATCH — Confirmer ou refuser un RDV
// ================================
// Accessible uniquement par un MEDECIN
export async function PATCH(request: NextRequest) {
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

    // 3. Vérifier que c'est un MEDECIN
    if (userConnecte.role !== "MEDECIN") {
      return NextResponse.json(
        { message: "Seul un médecin peut confirmer ou refuser un RDV" },
        { status: 403 }
      );
    }

    // 4. Récupérer les données
    const body = await request.json();
    const { rendezvousId, statut } = body;

    // 5. Vérifier que le statut est valide
    if (!["CONFIRME", "REFUSE"].includes(statut)) {
      return NextResponse.json(
        { message: "Le statut doit être CONFIRME ou REFUSE" },
        { status: 400 }
      );
    }

    // 6. Vérifier que le RDV existe
    const rdv = await prisma.rendezVous.findUnique({
      where: { id: rendezvousId },
      include: { disponibilite: true },
    });

    if (!rdv) {
      return NextResponse.json(
        { message: "Rendez-vous introuvable" },
        { status: 404 }
      );
    }

    // 7. Mettre à jour le statut dans une transaction
    const resultat = await prisma.$transaction(async (tx) => {

      // Mettre à jour le statut du RDV
      const rdvMisAJour = await tx.rendezVous.update({
        where: { id: rendezvousId },
        data: { statut },
      });

      // Si refusé → on libère le créneau
      if (statut === "REFUSE") {
        await tx.disponibilite.update({
          where: { id: rdv.disponibiliteId },
          data: { est_reserve: false },
        });
      }

      // Notifier le patient
      await tx.notification.create({
        data: {
          userId: rdv.patientId,
          rendezvousId: rdv.id,
          message:
            statut === "CONFIRME"
              ? "✅ Votre rendez-vous a été confirmé par le médecin"
              : "❌ Votre rendez-vous a été refusé par le médecin",
        },
      });

      return rdvMisAJour;
    });

    return NextResponse.json(
      {
        message: `Rendez-vous ${statut === "CONFIRME" ? "confirmé" : "refusé"} avec succès`,
        rendezvous: resultat,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur PATCH rendez-vous:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}