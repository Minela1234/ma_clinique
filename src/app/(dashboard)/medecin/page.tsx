// src/app/(dashboard)/medecin/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notifications from "@/components/Notifications";

type Medecin = {
  id: number;
  specialite: string;
  tarif: number;
  bio: string | null;
  user: {
    nom: string;
    prenom: string;
    email: string;
    telephone: string | null;
  };
};

type RendezVous = {
  id: number;
  motif: string | null;
  statut: string;
  est_urgent: boolean;
  createdAt: string;
  patient: {
    nom: string;
    prenom: string;
    email: string;
    telephone: string | null;
  };
  disponibilite: {
    date: string;
    heure_debut: string;
    heure_fin: string;
  };
  paiement: {
    statut: string;
    montant: number;
    methode: string | null;
  } | null;
};

export default function MedecinDashboard() {
  const router = useRouter();
  const [medecin, setMedecin] = useState<Medecin | null>(null);
  const [rendezvous, setRendezvous] = useState<RendezVous[]>([]);
  const [chargement, setChargement] = useState(true);
  const [actionEnCours, setActionEnCours] = useState<number | null>(null);
  const [token, setToken] = useState<string>("");
  const [filtreStatut, setFiltreStatut] = useState<string>("TOUS");

  // ================================
  // ÉTAPE 1 — Récupérer token
  // ================================
  useEffect(() => {
    const userData = localStorage.getItem("user");
    const tokenStocke = localStorage.getItem("token");

    if (!userData || !tokenStocke) {
      router.push("/login");
      return;
    }

    const u = JSON.parse(userData);
    if (u.role !== "MEDECIN") {
      router.push("/login");
      return;
    }

    setToken(tokenStocke);
  }, [router]);

  // ================================
  // ÉTAPE 2 — Charger profil + RDV quand token prêt
  // ================================
  useEffect(() => {
    if (!token) return;
    chargerProfil();
    chargerRDV();
  }, [token]);

  const chargerProfil = async () => {
    try {
      const res = await fetch("/api/medecins/moi", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) setMedecin(data.medecin);
    } catch (error) {
      console.error("Erreur chargement profil:", error);
    }
  };

  const chargerRDV = async () => {
    try {
      const res = await fetch("/api/rendezvous", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setRendezvous(data.rendezvous || []);
    } catch (error) {
      console.error("Erreur chargement RDV:", error);
    } finally {
      setChargement(false);
    }
  };

  // Confirmer ou refuser un RDV
  const traiterRDV = async (rendezvousId: number, statut: "CONFIRME" | "REFUSE") => {
    setActionEnCours(rendezvousId);
    try {
      await fetch("/api/rendezvous", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rendezvousId, statut }),
      });
      chargerRDV();
    } finally {
      setActionEnCours(null);
    }
  };

  const seDeconnecter = () => {
    localStorage.clear();
    router.push("/login");
  };

  // Filtrer les RDV selon le statut sélectionné
  const rdvFiltres = filtreStatut === "TOUS"
    ? rendezvous
    : rendezvous.filter((r) => r.statut === filtreStatut);

  // Statistiques
  const stats = {
    total: rendezvous.length,
    enAttente: rendezvous.filter((r) => r.statut === "EN_ATTENTE").length,
    confirmes: rendezvous.filter((r) => r.statut === "CONFIRME").length,
    urgents: rendezvous.filter((r) => r.est_urgent && r.statut === "EN_ATTENTE").length,
    paiementsRecus: rendezvous
      .filter((r) => r.paiement?.statut === "PAYE")
      .reduce((acc, r) => acc + (r.paiement?.montant || 0), 0),
  };

  if (chargement) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#1D9E75] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Chargement...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ===== NAVBAR ===== */}
      <nav className="bg-[#0F6E56] px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-semibold">Clinique Alhamdoulillah</h1>
        <div className="flex items-center gap-3">
          <Notifications />
          <span className="text-[#9FE1CB] text-sm">
            Dr. {medecin?.user.prenom} {medecin?.user.nom}
          </span>
          <button
            onClick={seDeconnecter}
            className="text-[#E1F5EE] text-sm border border-[#5DCAA5] px-3 py-1.5 rounded-lg hover:bg-[#1D9E75] transition"
          >
            Déconnexion
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* ===== PROFIL MÉDECIN ===== */}
        {medecin && (
          <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-6">
            <div className="flex items-start gap-5">

              {/* Avatar */}
              <div className="w-16 h-16 bg-[#E1F5EE] rounded-2xl flex items-center justify-center text-[#0F6E56] font-bold text-xl flex-shrink-0">
                {medecin.user.prenom[0]}{medecin.user.nom[0]}
              </div>

              {/* Infos */}
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-800">
                      Dr. {medecin.user.prenom} {medecin.user.nom}
                    </h2>
                    <p className="text-[#1D9E75] text-sm font-medium mt-0.5">
                      {medecin.specialite}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-gray-800">
                      {medecin.tarif.toLocaleString()} FCFA
                    </p>
                    <p className="text-xs text-gray-400">par consultation</p>
                  </div>
                </div>

                {/* Bio / Description */}
                {medecin.bio && (
                  <div className="mt-3 bg-gray-50 rounded-xl px-4 py-3">
                    <p className="text-xs font-medium text-gray-500 mb-1">
                      Ma présentation
                    </p>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {medecin.bio}
                    </p>
                  </div>
                )}

                {/* Contacts */}
                <div className="flex items-center gap-4 mt-3">
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {medecin.user.email}
                  </p>
                  {medecin.user.telephone && (
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {medecin.user.telephone}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Lien gérer les créneaux */}
            <div className="border-t border-gray-100 mt-4 pt-4">
              <Link
                href="/medecin/creneaux"
                className="inline-flex items-center gap-2 bg-[#E1F5EE] hover:bg-[#5DCAA5] text-[#0F6E56] hover:text-white px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Gérer mes créneaux
              </Link>
            </div>
          </div>
        )}

        {/* ===== ALERTE URGENCES ===== */}
        {stats.urgents > 0 && (
          <div className="bg-red-50 border border-red-300 rounded-xl p-4 mb-6 flex items-center gap-3">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse flex-shrink-0" />
            <p className="text-red-700 font-medium text-sm">
              {stats.urgents} demande{stats.urgents > 1 ? "s" : ""} urgente{stats.urgents > 1 ? "s" : ""} en attente de traitement !
            </p>
          </div>
        )}

        {/* ===== STATISTIQUES ===== */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          {[
            { label: "Total RDV", valeur: stats.total, couleur: "text-gray-800" },
            { label: "En attente", valeur: stats.enAttente, couleur: "text-amber-600" },
            { label: "Confirmés", valeur: stats.confirmes, couleur: "text-green-600" },
            { label: "Urgents", valeur: stats.urgents, couleur: "text-red-600" },
            {
              label: "Recettes",
              valeur: `${stats.paiementsRecus.toLocaleString()} F`,
              couleur: "text-[#0F6E56]",
            },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl p-4 border border-gray-100 text-center">
              <p className={`text-lg font-semibold ${s.couleur}`}>{s.valeur}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* ===== LISTE DES RDV ===== */}
        <div className="bg-white rounded-xl border border-gray-100">

          {/* Header + filtres */}
          <div className="px-6 py-4 border-b border-gray-100">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h3 className="font-semibold text-gray-800">
                Demandes de rendez-vous
              </h3>
              {/* Filtres par statut */}
              <div className="flex gap-2 flex-wrap">
                {["TOUS", "EN_ATTENTE", "CONFIRME", "REFUSE"].map((statut) => (
                  <button
                    key={statut}
                    onClick={() => setFiltreStatut(statut)}
                    className={`text-xs px-3 py-1.5 rounded-lg transition ${
                      filtreStatut === statut
                        ? "bg-[#0F6E56] text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {statut === "TOUS" ? "Tous" :
                     statut === "EN_ATTENTE" ? "En attente" :
                     statut === "CONFIRME" ? "Confirmés" : "Refusés"}
                    {statut === "EN_ATTENTE" && stats.enAttente > 0 && (
                      <span className="ml-1.5 bg-amber-400 text-white text-xs w-4 h-4 rounded-full inline-flex items-center justify-center">
                        {stats.enAttente}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Liste */}
          {rdvFiltres.length === 0 ? (
            <div className="py-16 text-center text-gray-400">
              Aucun rendez-vous dans cette catégorie
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {rdvFiltres.map((rdv) => (
                <div
                  key={rdv.id}
                  className={`px-6 py-5 ${
                    rdv.est_urgent ? "bg-red-50 border-l-4 border-red-400" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">

                    {/* Infos patient */}
                    <div className="flex items-start gap-4 flex-1">

                      {/* Avatar */}
                      <div className="w-11 h-11 bg-[#E1F5EE] rounded-full flex items-center justify-center text-[#0F6E56] font-semibold text-sm flex-shrink-0">
                        {rdv.patient.prenom[0]}{rdv.patient.nom[0]}
                      </div>

                      <div className="flex-1">

                        {/* Nom + badges */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-gray-800 text-sm">
                            {rdv.patient.prenom} {rdv.patient.nom}
                          </p>
                          {rdv.est_urgent && (
                            <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full font-medium">
                              🚨 URGENT
                            </span>
                          )}
                          {/* Badge paiement */}
                          {rdv.paiement?.statut === "PAYE" ? (
                            <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                              ✅ Payé — {rdv.paiement.montant.toLocaleString()} FCFA
                              {rdv.paiement.methode && ` (${rdv.paiement.methode})`}
                            </span>
                          ) : rdv.statut === "CONFIRME" ? (
                            <span className="bg-orange-100 text-orange-600 text-xs px-2 py-0.5 rounded-full font-medium">
                              ⏳ Paiement en attente
                            </span>
                          ) : null}
                        </div>

                        {/* Contact */}
                        <p className="text-xs text-gray-400 mt-0.5">
                          {rdv.patient.email}
                          {rdv.patient.telephone && (
                            <span className="ml-2">📞 {rdv.patient.telephone}</span>
                          )}
                        </p>

                        {/* Date et heure */}
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {new Date(rdv.disponibilite.date).toLocaleDateString("fr-FR", {
                            weekday: "long", day: "numeric", month: "long",
                          })}
                          {" à "}
                          {new Date(rdv.disponibilite.heure_debut).toLocaleTimeString("fr-FR", {
                            hour: "2-digit", minute: "2-digit",
                          })}
                          {" → "}
                          {new Date(rdv.disponibilite.heure_fin).toLocaleTimeString("fr-FR", {
                            hour: "2-digit", minute: "2-digit",
                          })}
                        </p>

                        {/* ===== SYMPTÔMES / MOTIF ===== */}
                        {rdv.motif && (
                          <div className={`mt-2 px-3 py-2 rounded-lg text-xs leading-relaxed ${
                            rdv.est_urgent
                              ? "bg-red-100 border border-red-200 text-red-800"
                              : "bg-gray-100 text-gray-600"
                          }`}>
                            <span className="font-semibold">
                              {rdv.est_urgent ? "🚨 Symptômes décrits : " : "📋 Motif : "}
                            </span>
                            {rdv.motif}
                          </div>
                        )}

                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex-shrink-0">
                      {rdv.statut === "EN_ATTENTE" ? (
                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => traiterRDV(rdv.id, "CONFIRME")}
                            disabled={actionEnCours === rdv.id}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs px-4 py-2 rounded-lg transition disabled:opacity-50 w-full"
                          >
                            {actionEnCours === rdv.id ? "..." : "✓ Confirmer"}
                          </button>
                          <button
                            onClick={() => traiterRDV(rdv.id, "REFUSE")}
                            disabled={actionEnCours === rdv.id}
                            className="bg-red-100 hover:bg-red-200 text-red-700 text-xs px-4 py-2 rounded-lg transition disabled:opacity-50 w-full"
                          >
                            {actionEnCours === rdv.id ? "..." : "✗ Refuser"}
                          </button>
                        </div>
                      ) : (
                        <span className={`text-xs px-3 py-1.5 rounded-full font-medium ${
                          rdv.statut === "CONFIRME"
                            ? "bg-green-100 text-green-700"
                            : rdv.statut === "REFUSE"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-500"
                        }`}>
                          {rdv.statut === "CONFIRME" ? "✓ Confirmé" :
                           rdv.statut === "REFUSE" ? "✗ Refusé" : rdv.statut}
                        </span>
                      )}
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}