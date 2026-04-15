// src/app/(dashboard)/patient/prendre-rdv/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Medecin = {
  id: number;
  specialite: string;
  tarif: number;
  bio: string | null;
  user: {
    nom: string;
    prenom: string;
    email: string;
  };
};

type Disponibilite = {
  id: number;
  date: string;
  heure_debut: string;
  heure_fin: string;
};

export default function PrendreRDVPage() {
  const router = useRouter();
  const [etape, setEtape] = useState<1 | 2 | 3>(1);

  // Étape 1 — Choix du médecin
  const [medecins, setMedecins] = useState<Medecin[]>([]);
  const [medecinChoisi, setMedecinChoisi] = useState<Medecin | null>(null);

  // Étape 2 — Choix du créneau
  const [disponibilites, setDisponibilites] = useState<Disponibilite[]>([]);
  const [creneauChoisi, setCreneauChoisi] = useState<Disponibilite | null>(null);
  const [moisActuel, setMoisActuel] = useState(new Date());
  const [jourSelectionne, setJourSelectionne] = useState<string | null>(null);

  // Étape 3 — Confirmation
  const [motif, setMotif] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : "";

  // Charger les médecins au démarrage
  useEffect(() => {
    fetch("/api/medecins")
      .then((res) => res.json())
      .then((data) => setMedecins(data.medecins || []));
  }, []);

  // Charger les disponibilités quand un médecin est choisi
  useEffect(() => {
    if (!medecinChoisi) return;
    fetch(`/api/disponibilites?medecinId=${medecinChoisi.id}`)
      .then((res) => res.json())
      .then((data) => setDisponibilites(data.disponibilites || []));
  }, [medecinChoisi]);

  // Jours du calendrier pour le mois actuel
  const joursCalendrier = () => {
    const debut = new Date(moisActuel.getFullYear(), moisActuel.getMonth(), 1);
    const fin = new Date(moisActuel.getFullYear(), moisActuel.getMonth() + 1, 0);
    const jours = [];

    // Remplir les cases vides avant le 1er du mois
    // En France la semaine commence lundi (1) pas dimanche (0)
    let premierJour = debut.getDay();
    premierJour = premierJour === 0 ? 6 : premierJour - 1;
    for (let i = 0; i < premierJour; i++) jours.push(null);

    // Remplir les jours du mois
    for (let d = 1; d <= fin.getDate(); d++) jours.push(d);
    return jours;
  };

  // Vérifier si un jour a des créneaux disponibles
  const aDesCreneaux = (jour: number) => {
    const dateStr = `${moisActuel.getFullYear()}-${String(moisActuel.getMonth() + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
    return disponibilites.some((d) => d.date.startsWith(dateStr));
  };

  // Créneaux du jour sélectionné
  const creneauxDuJour = disponibilites.filter((d) =>
    jourSelectionne ? d.date.startsWith(jourSelectionne) : false
  );

  // Confirmer le rendez-vous
  const confirmerRDV = async () => {
    if (!creneauChoisi) return;
    setChargement(true);
    setErreur("");

    try {
      const response = await fetch("/api/rendezvous", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          disponibiliteId: creneauChoisi.id,
          motif,
          est_urgent: false,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.message);
        return;
      }

      // RDV pris → retour au dashboard
      router.push("/patient");

    } catch {
      setErreur("Erreur lors de la prise de RDV");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Navbar */}
      <nav className="bg-[#0F6E56] px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-semibold">Clinique Alhamdoulillah</h1>
        <Link href="/patient" className="text-[#E1F5EE] text-sm hover:underline">
          ← Retour au tableau de bord
        </Link>
      </nav>

      <div className="max-w-3xl mx-auto px-4 py-8">

        <h2 className="text-2xl font-semibold text-gray-800 mb-2">
          Prendre un rendez-vous
        </h2>

        {/* Indicateur d'étapes */}
        <div className="flex items-center gap-2 mb-8">
          {[
            { num: 1, label: "Choisir un médecin" },
            { num: 2, label: "Choisir un créneau" },
            { num: 3, label: "Confirmer" },
          ].map((e, i) => (
            <div key={e.num} className="flex items-center gap-2">
              <div className={`flex items-center gap-2 ${etape >= e.num ? "text-[#0F6E56]" : "text-gray-400"}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${
                  etape > e.num ? "bg-[#1D9E75] text-white" :
                  etape === e.num ? "bg-[#0F6E56] text-white" :
                  "bg-gray-200 text-gray-500"
                }`}>
                  {etape > e.num ? "✓" : e.num}
                </div>
                <span className="text-sm hidden md:block">{e.label}</span>
              </div>
              {i < 2 && <div className={`flex-1 h-0.5 w-8 ${etape > e.num ? "bg-[#1D9E75]" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>

        {/* ===== ÉTAPE 1 — Choisir un médecin ===== */}
        {etape === 1 && (
          <div>
            <p className="text-gray-500 text-sm mb-4">
              Sélectionnez un médecin pour voir ses disponibilités
            </p>
            <div className="grid gap-4">
              {medecins.length === 0 ? (
                <p className="text-gray-400 text-center py-10">
                  Aucun médecin disponible pour le moment
                </p>
              ) : (
                medecins.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      setMedecinChoisi(m);
                      setEtape(2);
                    }}
                    className={`bg-white border rounded-xl p-5 text-left hover:border-[#1D9E75] hover:shadow-sm transition ${
                      medecinChoisi?.id === m.id
                        ? "border-[#1D9E75] shadow-sm"
                        : "border-gray-100"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 bg-[#E1F5EE] rounded-full flex items-center justify-center text-[#0F6E56] font-semibold">
                        {m.user.prenom[0]}{m.user.nom[0]}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">
                          Dr. {m.user.prenom} {m.user.nom}
                        </p>
                        <p className="text-sm text-gray-500">{m.specialite}</p>
                        {m.bio && (
                          <p className="text-xs text-gray-400 mt-1">{m.bio}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-[#0F6E56] font-semibold text-sm">
                          {m.tarif.toLocaleString()} FCFA
                        </p>
                        <p className="text-xs text-gray-400">consultation</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* ===== ÉTAPE 2 — Calendrier interactif ===== */}
        {etape === 2 && medecinChoisi && (
          <div>
            <div className="flex items-center gap-3 mb-6 p-4 bg-white rounded-xl border border-gray-100">
              <div className="w-10 h-10 bg-[#E1F5EE] rounded-full flex items-center justify-center text-[#0F6E56] font-semibold text-sm">
                {medecinChoisi.user.prenom[0]}{medecinChoisi.user.nom[0]}
              </div>
              <div>
                <p className="font-medium text-gray-800">
                  Dr. {medecinChoisi.user.prenom} {medecinChoisi.user.nom}
                </p>
                <p className="text-sm text-gray-500">{medecinChoisi.specialite}</p>
              </div>
              <button
                onClick={() => { setEtape(1); setMedecinChoisi(null); }}
                className="ml-auto text-sm text-gray-400 hover:text-gray-600"
              >
                Changer
              </button>
            </div>

            {/* Calendrier */}
            <div className="bg-white rounded-xl border border-gray-100 p-6 mb-4">

              {/* Navigation mois */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => setMoisActuel(new Date(moisActuel.getFullYear(), moisActuel.getMonth() - 1))}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  ←
                </button>
                <h3 className="font-semibold text-gray-800">
                  {moisActuel.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
                </h3>
                <button
                  onClick={() => setMoisActuel(new Date(moisActuel.getFullYear(), moisActuel.getMonth() + 1))}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  →
                </button>
              </div>

              {/* Jours de la semaine */}
              <div className="grid grid-cols-7 mb-2">
                {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((j) => (
                  <div key={j} className="text-center text-xs font-medium text-gray-400 py-2">
                    {j}
                  </div>
                ))}
              </div>

              {/* Cases du calendrier */}
              <div className="grid grid-cols-7 gap-1">
                {joursCalendrier().map((jour, i) => {
                  if (!jour) return <div key={`vide-${i}`} />;

                  const dateStr = `${moisActuel.getFullYear()}-${String(moisActuel.getMonth() + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
                  const disponible = aDesCreneaux(jour);
                  const selectionne = jourSelectionne === dateStr;
                  const passe = new Date(dateStr) < new Date();

                  return (
                    <button
                      key={jour}
                      disabled={!disponible || passe}
                      onClick={() => {
                        setJourSelectionne(dateStr);
                        setCreneauChoisi(null);
                      }}
                      className={`
                        aspect-square rounded-lg text-sm font-medium transition
                        ${passe ? "text-gray-300 cursor-not-allowed" :
                          selectionne ? "bg-[#0F6E56] text-white" :
                          disponible ? "bg-[#E1F5EE] text-[#0F6E56] hover:bg-[#5DCAA5] hover:text-white cursor-pointer" :
                          "text-gray-400 cursor-not-allowed"}
                      `}
                    >
                      {jour}
                    </button>
                  );
                })}
              </div>

              {/* Légende */}
              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-[#E1F5EE] rounded" />
                  <span className="text-xs text-gray-500">Créneau disponible</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-[#0F6E56] rounded" />
                  <span className="text-xs text-gray-500">Jour sélectionné</span>
                </div>
              </div>
            </div>

            {/* Créneaux horaires du jour sélectionné */}
            {jourSelectionne && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h4 className="font-medium text-gray-800 mb-3">
                  Créneaux disponibles —{" "}
                  {new Date(jourSelectionne).toLocaleDateString("fr-FR", {
                    weekday: "long", day: "numeric", month: "long",
                  })}
                </h4>

                {creneauxDuJour.length === 0 ? (
                  <p className="text-gray-400 text-sm">Aucun créneau pour ce jour</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {creneauxDuJour.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setCreneauChoisi(c);
                          setEtape(3);
                        }}
                        className={`px-4 py-2 rounded-lg text-sm border transition ${
                          creneauChoisi?.id === c.id
                            ? "bg-[#0F6E56] text-white border-[#0F6E56]"
                            : "border-[#5DCAA5] text-[#0F6E56] hover:bg-[#E1F5EE]"
                        }`}
                      >
                        {new Date(c.heure_debut).toLocaleTimeString("fr-FR", {
                          hour: "2-digit", minute: "2-digit",
                        })}
                        {" → "}
                        {new Date(c.heure_fin).toLocaleTimeString("fr-FR", {
                          hour: "2-digit", minute: "2-digit",
                        })}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setEtape(1)}
              className="mt-4 text-sm text-gray-400 hover:text-gray-600"
            >
              ← Retour
            </button>
          </div>
        )}

        {/* ===== ÉTAPE 3 — Confirmation ===== */}
        {etape === 3 && medecinChoisi && creneauChoisi && (
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h3 className="font-semibold text-gray-800 mb-6">
              Confirmer votre rendez-vous
            </h3>

            {/* Récapitulatif */}
            <div className="bg-gray-50 rounded-xl p-5 mb-6 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Médecin</span>
                <span className="font-medium text-gray-800">
                  Dr. {medecinChoisi.user.prenom} {medecinChoisi.user.nom}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Spécialité</span>
                <span className="text-gray-700">{medecinChoisi.specialite}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Date</span>
                <span className="text-gray-700">
                  {new Date(creneauChoisi.date).toLocaleDateString("fr-FR", {
                    weekday: "long", day: "numeric", month: "long", year: "numeric",
                  })}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Heure</span>
                <span className="text-gray-700">
                  {new Date(creneauChoisi.heure_debut).toLocaleTimeString("fr-FR", {
                    hour: "2-digit", minute: "2-digit",
                  })}
                  {" → "}
                  {new Date(creneauChoisi.heure_fin).toLocaleTimeString("fr-FR", {
                    hour: "2-digit", minute: "2-digit",
                  })}
                </span>
              </div>
              <div className="border-t border-gray-200 pt-3 flex justify-between text-sm">
                <span className="text-gray-500">Tarif consultation</span>
                <span className="font-semibold text-[#0F6E56]">
                  {medecinChoisi.tarif.toLocaleString()} FCFA
                </span>
              </div>
            </div>

            {/* Motif */}
            <div className="mb-6">
              <label className="block text-sm text-gray-600 mb-2">
                Motif de la consultation (optionnel)
              </label>
              <textarea
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
                placeholder="Décrivez brièvement la raison de votre consultation..."
                rows={3}
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] resize-none transition"
              />
            </div>

            {/* Info paiement */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6 flex items-start gap-2">
              <svg className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-amber-700">
                Le paiement de <strong>{medecinChoisi.tarif.toLocaleString()} FCFA</strong> devra être effectué au moins <strong>48h avant</strong> la date du rendez-vous.
              </p>
            </div>

            {erreur && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
                {erreur}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => setEtape(2)}
                className="flex-1 border border-gray-200 text-gray-600 py-3 rounded-lg text-sm hover:bg-gray-50 transition"
              >
                ← Retour
              </button>
              <button
                onClick={confirmerRDV}
                disabled={chargement}
                className="flex-1 bg-[#1D9E75] hover:bg-[#0F6E56] text-white py-3 rounded-lg font-medium text-sm transition disabled:opacity-60"
              >
                {chargement ? "Envoi en cours..." : "Confirmer le rendez-vous"}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}