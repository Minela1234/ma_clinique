// src/app/api/disponibilites/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

// ================================
// GET — Voir les disponibilités
// ================================
// Patient → uniquement les créneaux libres
// Médecin → tous ses créneaux (libres + réservés)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const medecinId = searchParams.get("medecinId");

    if (!medecinId) {
      return NextResponse.json(
        { message: "medecinId est obligatoire" },
        { status: 400 }
      );
    }

    // Vérifier si un token est présent pour savoir qui demande
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.split(" ")[1];
    let estMedecin = false;

    if (token) {
      try {
        const userConnecte = verifierToken(token);
        estMedecin = userConnecte.role === "MEDECIN";
      } catch {
        // Token invalide → on traite comme visiteur
      }
    }

    const disponibilites = await prisma.disponibilite.findMany({
      where: {
        medecinId: parseInt(medecinId),
        // Médecin → tous les créneaux
        // Patient → uniquement les libres
        ...(estMedecin ? {} : { est_reserve: false }),
      },
      include: {
        // Si médecin → on inclut les infos du RDV et du patient
        rendezvous: estMedecin
          ? {
              include: {
                patient: {
                  select: {
                    nom: true,
                    prenom: true,
                    email: true,
                    telephone: true,
                  },
                },
                paiement: true,
              },
            }
          : false,
      },
      orderBy: [{ date: "asc" }, { heure_debut: "asc" }],
    });

    return NextResponse.json({ disponibilites }, { status: 200 });

  } catch (error) {
    console.error("Erreur GET disponibilités:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// POST — Créer un créneau
// ================================
// Accessible uniquement par un MEDECIN
export async function POST(request: NextRequest) {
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

    if (userConnecte.role !== "MEDECIN") {
      return NextResponse.json(
        { message: "Accès refusé : réservé aux médecins" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { date, heure_debut, heure_fin } = body;

    if (!date || !heure_debut || !heure_fin) {
      return NextResponse.json(
        { message: "date, heure_debut et heure_fin sont obligatoires" },
        { status: 400 }
      );
    }

    const medecin = await prisma.medecin.findUnique({
      where: { userId: userConnecte.id },
    });

    if (!medecin) {
      return NextResponse.json(
        { message: "Profil médecin introuvable" },
        { status: 404 }
      );
    }

    const disponibilite = await prisma.disponibilite.create({
      data: {
        medecinId: medecin.id,
        date: new Date(date),
        heure_debut: new Date(heure_debut),
        heure_fin: new Date(heure_fin),
      },
    });

    return NextResponse.json(
      { message: "Créneau créé avec succès", disponibilite },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erreur POST disponibilité:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// PATCH — Modifier un créneau
// ================================
// Bloqué si RDV confirmé ET payé
export async function PATCH(request: NextRequest) {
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

    if (userConnecte.role !== "MEDECIN") {
      return NextResponse.json(
        { message: "Accès réservé aux médecins" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, date, heure_debut, heure_fin } = body;

    if (!id) {
      return NextResponse.json(
        { message: "id du créneau obligatoire" },
        { status: 400 }
      );
    }

    const medecin = await prisma.medecin.findUnique({
      where: { userId: userConnecte.id },
    });

    if (!medecin) {
      return NextResponse.json(
        { message: "Profil médecin introuvable" },
        { status: 404 }
      );
    }

    const creneau = await prisma.disponibilite.findUnique({
      where: { id: parseInt(id) },
      include: {
        rendezvous: {
          include: { paiement: true },
        },
      },
    });

    if (!creneau) {
      return NextResponse.json(
        { message: "Créneau introuvable" },
        { status: 404 }
      );
    }

    if (creneau.medecinId !== medecin.id) {
      return NextResponse.json(
        { message: "Ce créneau ne vous appartient pas" },
        { status: 403 }
      );
    }

    // ⛔ Bloquer si RDV confirmé ET payé
    if (
      creneau.rendezvous?.statut === "CONFIRME" &&
      creneau.rendezvous?.paiement?.statut === "PAYE"
    ) {
      return NextResponse.json(
        {
          message:
            "Impossible de modifier ce créneau : le rendez-vous est confirmé et déjà payé",
        },
        { status: 400 }
      );
    }

    const creneauModifie = await prisma.disponibilite.update({
      where: { id: parseInt(id) },
      data: {
        ...(date && { date: new Date(date) }),
        ...(heure_debut && { heure_debut: new Date(heure_debut) }),
        ...(heure_fin && { heure_fin: new Date(heure_fin) }),
      },
    });

    return NextResponse.json(
      { message: "Créneau modifié avec succès", creneau: creneauModifie },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur PATCH créneau:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// DELETE — Annuler/Supprimer un créneau
// ================================
// Bloqué si RDV confirmé ET payé
export async function DELETE(request: NextRequest) {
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

    if (userConnecte.role !== "MEDECIN") {
      return NextResponse.json(
        { message: "Accès réservé aux médecins" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { message: "id du créneau obligatoire" },
        { status: 400 }
      );
    }

    const medecin = await prisma.medecin.findUnique({
      where: { userId: userConnecte.id },
    });

    if (!medecin) {
      return NextResponse.json(
        { message: "Profil médecin introuvable" },
        { status: 404 }
      );
    }

    const creneau = await prisma.disponibilite.findUnique({
      where: { id: parseInt(id) },
      include: {
        rendezvous: {
          include: { paiement: true },
        },
      },
    });

    if (!creneau) {
      return NextResponse.json(
        { message: "Créneau introuvable" },
        { status: 404 }
      );
    }

    if (creneau.medecinId !== medecin.id) {
      return NextResponse.json(
        { message: "Ce créneau ne vous appartient pas" },
        { status: 403 }
      );
    }

    // ⛔ Bloquer si RDV confirmé ET payé
    if (
      creneau.rendezvous?.statut === "CONFIRME" &&
      creneau.rendezvous?.paiement?.statut === "PAYE"
    ) {
      return NextResponse.json(
        {
          message:
            "Impossible d'annuler ce créneau : le rendez-vous est confirmé et déjà payé",
        },
        { status: 400 }
      );
    }

    // Si RDV existe mais pas encore payé → annuler le RDV + notifier + supprimer créneau
    await prisma.$transaction(async (tx) => {
      if (creneau.rendezvous) {
        await tx.rendezVous.update({
          where: { id: creneau.rendezvous.id },
          data: { statut: "ANNULE" },
        });

        await tx.notification.create({
          data: {
            userId: creneau.rendezvous.patientId,
            rendezvousId: creneau.rendezvous.id,
            message: "❌ Votre rendez-vous a été annulé par le médecin",
          },
        });
      }

      await tx.disponibilite.delete({
        where: { id: parseInt(id) },
      });
    });

    return NextResponse.json(
      { message: "Créneau supprimé avec succès" },
      { status: 200 }
    );

  } catch (error) {
    console.error("Erreur DELETE créneau:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}