// src/app/api/paiements/route.ts

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifierToken } from "@/lib/jwt";

// ================================
// 📋 GET — Voir les paiements
// ================================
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

    let paiements;

    // 3. Filtrer selon le rôle
    if (userConnecte.role === "PATIENT") {
      // Le patient voit uniquement SES paiements
      paiements = await prisma.paiement.findMany({
        where: { userId: userConnecte.id },
        include: {
          rendezvous: {
            include: {
              disponibilite: true,
              medecin: {
                include: {
                  user: {
                    select: { nom: true, prenom: true },
                  },
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

    } else {
      // Admin et médecin voient tous les paiements
      paiements = await prisma.paiement.findMany({
        include: {
          user: {
            select: { nom: true, prenom: true, email: true },
          },
          rendezvous: {
            include: {
              disponibilite: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({ paiements }, { status: 200 });

  } catch (error) {
    console.error("Erreur GET paiements:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}

// ================================
// ➕ POST — Effectuer un paiement
// ================================
// Accessible uniquement par un PATIENT
// Règle métier : payer au moins 48h avant le RDV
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
        { message: "Seul un patient peut effectuer un paiement" },
        { status: 403 }
      );
    }

    // 4. Récupérer les données
    const body = await request.json();
    const { rendezvousId, methode } = body;

    if (!rendezvousId || !methode) {
      return NextResponse.json(
        { message: "rendezvousId et methode sont obligatoires" },
        { status: 400 }
      );
    }

    // 5. Vérifier que le RDV existe et appartient à ce patient
    const rdv = await prisma.rendezVous.findUnique({
      where: { id: rendezvousId },
      include: {
        disponibilite: true, // ← on a besoin de la date du RDV
        medecin: true,       // ← on a besoin du tarif
        paiement: true,      // ← vérifier si déjà payé
      },
    });

    if (!rdv) {
      return NextResponse.json(
        { message: "Rendez-vous introuvable" },
        { status: 404 }
      );
    }

    // 6. Vérifier que ce RDV appartient bien à ce patient
    if (rdv.patientId !== userConnecte.id) {
      return NextResponse.json(
        { message: "Ce rendez-vous ne vous appartient pas" },
        { status: 403 }
      );
    }

    // 7. Vérifier que le RDV est confirmé
    if (rdv.statut !== "CONFIRME") {
      return NextResponse.json(
        { message: "Vous ne pouvez payer que les rendez-vous confirmés" },
        { status: 400 }
      );
    }

    // 8. Vérifier si le RDV n'est pas déjà payé
    if (rdv.paiement && rdv.paiement.statut === "PAYE") {
      return NextResponse.json(
        { message: "Ce rendez-vous est déjà payé" },
        { status: 409 }
      );
    }

    // 9. ⏰ RÈGLE DES 48H
    // On calcule la différence entre maintenant et la date du RDV
    const maintenant = new Date();
    const dateRDV = new Date(rdv.disponibilite.date);

    // Différence en millisecondes → on convertit en heures
    const differenceEnHeures =
      (dateRDV.getTime() - maintenant.getTime()) / (1000 * 60 * 60);

    // Si moins de 48h avant le RDV → on refuse le paiement
    if (differenceEnHeures < 48) {
      return NextResponse.json(
        {
          message: `Paiement impossible : il reste seulement ${Math.floor(differenceEnHeures)}h avant le rendez-vous. Le paiement doit être effectué au moins 48h à l'avance.`,
        },
        { status: 400 }
      );
    }

    // 10. Créer ou mettre à jour le paiement
    const resultat = await prisma.$transaction(async (tx) => {

      // Créer le paiement
      const paiement = await tx.paiement.upsert({
        // upsert = créer si n'existe pas, mettre à jour si existe
        where: { rendezvousId },
        create: {
          userId: userConnecte.id,
          rendezvousId,
          montant: rdv.medecin.tarif,
          methode,
          statut: "PAYE",
          date_paiement: new Date(),
        },
        update: {
          methode,
          statut: "PAYE",
          date_paiement: new Date(),
        },
      });

      // Notifier le patient
      await tx.notification.create({
        data: {
          userId: userConnecte.id,
          rendezvousId: rdv.id,
          message: `💳 Paiement de ${rdv.medecin.tarif} FCFA confirmé via ${methode}`,
        },
      });

      return paiement;
    });

    return NextResponse.json(
      {
        message: "Paiement effectué avec succès",
        paiement: resultat,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Erreur POST paiement:", error);
    return NextResponse.json({ message: "Erreur serveur" }, { status: 500 });
  }
}