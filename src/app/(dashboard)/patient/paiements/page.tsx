// src/app/(dashboard)/patient/paiements/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type RendezVous = {
  id: number;
  statut: string;
  est_urgent: boolean;
  disponibilite: { date: string; heure_debut: string };
  medecin: {
    tarif: number;
    specialite: string;
    user: { nom: string; prenom: string };
  };
  paiement: {
    id: number;
    statut: string;
    montant: number;
    methode: string | null;
    date_paiement: string | null;
  } | null;
};

// Méthodes de paiement disponibles au Sénégal
const METHODES = ["Orange Money", "Wave", "Free Money", "Carte bancaire", "Espèces"];

export default function PaiementsPage() {
  const router = useRouter();
  const [rendezvous, setRendezvous] = useState<RendezVous[]>([]);
  const [chargement, setChargement] = useState(true);
  const [rdvEnPaiement, setRdvEnPaiement] = useState<number | null>(null);
  const [methodeChoisie, setMethodeChoisie] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "erreur"; texte: string } | null>(null);

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : "";

  const chargerRDV = () => {
    fetch("/api/rendezvous", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        // On ne garde que les RDV confirmés
        const confirmes = (data.rendezvous || []).filter(
          (r: RendezVous) => r.statut === "CONFIRME"
        );
        setRendezvous(confirmes);
        setChargement(false);
      });
  };

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/login"); return; }
    const u = JSON.parse(userData);
    if (u.role !== "PATIENT") { router.push("/login"); return; }
    chargerRDV();
  }, [router]);

  // Effectuer le paiement
  const payer = async (rendezvousId: number) => {
    if (!methodeChoisie) {
      setMessage({ type: "erreur", texte: "Choisissez une méthode de paiement" });
      return;
    }
    setEnCours(true);
    setMessage(null);

    try {
      const response = await fetch("/api/paiements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rendezvousId, methode: methodeChoisie }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage({ type: "erreur", texte: data.message });
        return;
      }

      setMessage({ type: "ok", texte: "Paiement effectué avec succès !" });
      setRdvEnPaiement(null);
      setMethodeChoisie("");
      chargerRDV(); // Recharger la liste

    } catch {
      setMessage({ type: "erreur", texte: "Erreur lors du paiement" });
    } finally {
      setEnCours(false);
    }
  };

  // Calculer les heures restantes avant le RDV
  const heuresAvantRDV = (dateRDV: string) => {
    const diff = new Date(dateRDV).getTime() - new Date().getTime();
    return Math.floor(diff / (1000 * 60 * 60));
  };

  if (chargement) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-500">Chargement...</p>
    </div>
  );

  const nonPayes = rendezvous.filter((r) => r.paiement?.statut !== "PAYE");
  const payes = rendezvous.filter((r) => r.paiement?.statut === "PAYE");

  return (
    <div className="min-h-screen bg-gray-50">

      <nav className="bg-[#0F6E56] px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-semibold">Clinique Alhamdoulillah</h1>
        <Link href="/patient" className="text-[#E1F5EE] text-sm hover:underline">
          ← Retour au tableau de bord
        </Link>
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-8">

        <h2 className="text-2xl font-semibold text-gray-800 mb-2">Mes paiements</h2>
        <p className="text-gray-500 text-sm mb-8">
          Payez vos consultations au moins 48h avant la date du rendez-vous
        </p>

        {/* Message de retour */}
        {message && (
          <div className={`rounded-xl px-4 py-3 mb-6 text-sm ${
            message.type === "ok"
              ? "bg-green-50 border border-green-200 text-green-700"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}>
            {message.texte}
          </div>
        )}

        {/* RDV à payer */}
        {nonPayes.length > 0 && (
          <div className="mb-8">
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-amber-500 rounded-full" />
              À payer ({nonPayes.length})
            </h3>
            <div className="space-y-4">
              {nonPayes.map((rdv) => {
                const heures = heuresAvantRDV(rdv.disponibilite.date);
                const paiementPossible = heures >= 48;

                return (
                  <div key={rdv.id} className="bg-white rounded-xl border border-gray-100 p-5">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p className="font-medium text-gray-800">
                          Dr. {rdv.medecin.user.prenom} {rdv.medecin.user.nom}
                        </p>
                        <p className="text-sm text-gray-500">{rdv.medecin.specialite}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          {new Date(rdv.disponibilite.date).toLocaleDateString("fr-FR", {
                            weekday: "long", day: "numeric", month: "long",
                          })}
                          {" à "}
                          {new Date(rdv.disponibilite.heure_debut).toLocaleTimeString("fr-FR", {
                            hour: "2-digit", minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-[#0F6E56]">
                          {rdv.medecin.tarif.toLocaleString()} FCFA
                        </p>
                        {/* Compte à rebours */}
                        <p className={`text-xs mt-1 ${paiementPossible ? "text-green-600" : "text-red-500"}`}>
                          {paiementPossible
                            ? `${heures}h restantes`
                            : `Délai dépassé (${heures}h)`}
                        </p>
                      </div>
                    </div>

                    {/* Formulaire de paiement */}
                    {rdvEnPaiement === rdv.id ? (
                      <div className="border-t border-gray-100 pt-4">
                        <p className="text-sm text-gray-600 mb-3">
                          Choisissez votre méthode de paiement :
                        </p>
                        <div className="grid grid-cols-2 gap-2 mb-4">
                          {METHODES.map((m) => (
                            <button
                              key={m}
                              onClick={() => setMethodeChoisie(m)}
                              className={`py-2 px-3 rounded-lg text-sm border transition ${
                                methodeChoisie === m
                                  ? "bg-[#0F6E56] text-white border-[#0F6E56]"
                                  : "border-gray-200 text-gray-600 hover:border-[#5DCAA5]"
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => { setRdvEnPaiement(null); setMethodeChoisie(""); }}
                            className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm hover:bg-gray-50 transition"
                          >
                            Annuler
                          </button>
                          <button
                            onClick={() => payer(rdv.id)}
                            disabled={enCours || !methodeChoisie}
                            className="flex-1 bg-[#1D9E75] hover:bg-[#0F6E56] text-white py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60"
                          >
                            {enCours ? "Traitement..." : `Payer ${rdv.medecin.tarif.toLocaleString()} FCFA`}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setRdvEnPaiement(rdv.id); setMessage(null); }}
                        disabled={!paiementPossible}
                        className={`w-full py-2.5 rounded-lg text-sm font-medium transition ${
                          paiementPossible
                            ? "bg-[#1D9E75] hover:bg-[#0F6E56] text-white"
                            : "bg-gray-100 text-gray-400 cursor-not-allowed"
                        }`}
                      >
                        {paiementPossible ? "Payer maintenant" : "Délai de 48h dépassé"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* RDV déjà payés */}
        {payes.length > 0 && (
          <div>
            <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Payés ({payes.length})
            </h3>
            <div className="space-y-3">
              {payes.map((rdv) => (
                <div key={rdv.id} className="bg-white rounded-xl border border-gray-100 p-5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-800 text-sm">
                      Dr. {rdv.medecin.user.prenom} {rdv.medecin.user.nom}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(rdv.disponibilite.date).toLocaleDateString("fr-FR", {
                        day: "numeric", month: "long", year: "numeric",
                      })}
                      {rdv.paiement?.methode && ` — ${rdv.paiement.methode}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-gray-800 text-sm">
                      {rdv.paiement?.montant.toLocaleString()} FCFA
                    </p>
                    <span className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full font-medium">
                      Payé
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Aucun RDV confirmé */}
        {rendezvous.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-400">Aucun rendez-vous confirmé pour le moment</p>
            <Link href="/patient/prendre-rdv" className="text-[#1D9E75] text-sm mt-2 inline-block hover:underline">
              Prendre un rendez-vous
            </Link>
          </div>
        )}

      </div>
    </div>
  );
}