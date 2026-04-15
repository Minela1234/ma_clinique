// src/app/(dashboard)/patient/urgence/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Medecin = {
  id: number;
  specialite: string;
  tarif: number;
  user: {
    nom: string;
    prenom: string;
  };
};

export default function UrgencePage() {
  const router = useRouter();
  const [medecins, setMedecins] = useState<Medecin[]>([]);
  const [medecinChoisi, setMedecinChoisi] = useState<number | null>(null);
  const [motif, setMotif] = useState("");
  const [chargement, setChargement] = useState(false);
  const [chargementMedecins, setChargementMedecins] = useState(true);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState(false);

  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : "";

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (!userData) { router.push("/login"); return; }
    const u = JSON.parse(userData);
    if (u.role !== "PATIENT") { router.push("/login"); return; }

    // Charger la liste des médecins
    fetch("/api/medecins")
      .then((res) => res.json())
      .then((data) => {
        setMedecins(data.medecins || []);
        setChargementMedecins(false);
      });
  }, [router]);

  const envoyerUrgence = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur("");

    if (!medecinChoisi) {
      setErreur("Veuillez choisir un médecin");
      return;
    }

    if (!motif.trim()) {
      setErreur("Veuillez décrire votre urgence");
      return;
    }

    setChargement(true);

    try {
      const response = await fetch("/api/urgences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          medecinId: medecinChoisi,
          motif,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.message);
        return;
      }

      // Afficher le message de succès
      setSucces(true);

    } catch {
      setErreur("Erreur lors de l'envoi, réessayez");
    } finally {
      setChargement(false);
    }
  };

  // ===== PAGE SUCCÈS =====
  if (succes) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-gray-100 p-8 max-w-md w-full text-center">

          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            Urgence enregistrée !
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            Votre demande a été transmise au médecin. Vous serez contacté rapidement.
          </p>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-6 text-left">
            <p className="text-xs text-amber-700">
              ⏱ Le médecin a été notifié instantanément. En cas d'urgence vitale, appelez le <strong>15</strong> ou le <strong>18</strong>.
            </p>
          </div>

          <Link
            href="/patient"
            className="block w-full bg-[#1D9E75] hover:bg-[#0F6E56] text-white py-3 rounded-lg font-medium text-sm transition text-center"
          >
            Retour au tableau de bord
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Navbar */}
      <nav className="bg-red-700 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
          <h1 className="text-white font-semibold">Urgence Médicale</h1>
        </div>
        <Link href="/patient" className="text-red-200 text-sm hover:underline">
          ← Retour
        </Link>
      </nav>

      <div className="max-w-lg mx-auto px-4 py-8">

        {/* Bannière d'avertissement */}
        <div className="bg-red-50 border border-red-300 rounded-xl p-4 mb-6 flex items-start gap-3">
          <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p className="text-red-800 font-medium text-sm">Urgence vitale ?</p>
            <p className="text-red-600 text-xs mt-0.5">
              Si votre vie est en danger, appelez le <strong>15 (SAMU)</strong> ou le <strong>18 (Pompiers)</strong> immédiatement.
            </p>
          </div>
        </div>

        {/* Formulaire */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-1">
            Demande de RDV urgent
          </h2>
          <p className="text-sm text-gray-500 mb-6">
            Le premier créneau disponible sera attribué automatiquement
          </p>

          {erreur && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
              {erreur}
            </div>
          )}

          <form onSubmit={envoyerUrgence} className="space-y-5">

            {/* Choix du médecin */}
            <div>
              <label className="block text-sm text-gray-600 mb-2">
                Choisir un médecin *
              </label>

              {chargementMedecins ? (
                <p className="text-gray-400 text-sm">Chargement des médecins...</p>
              ) : medecins.length === 0 ? (
                <p className="text-gray-400 text-sm">Aucun médecin disponible</p>
              ) : (
                <div className="space-y-2">
                  {medecins.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMedecinChoisi(m.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${
                        medecinChoisi === m.id
                          ? "border-red-400 bg-red-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      {/* Avatar */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-medium text-sm flex-shrink-0 ${
                        medecinChoisi === m.id
                          ? "bg-red-100 text-red-700"
                          : "bg-[#E1F5EE] text-[#0F6E56]"
                      }`}>
                        {m.user.prenom[0]}{m.user.nom[0]}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-gray-800 text-sm">
                          Dr. {m.user.prenom} {m.user.nom}
                        </p>
                        <p className="text-xs text-gray-500">{m.specialite}</p>
                      </div>
                      {medecinChoisi === m.id && (
                        <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Motif */}
            <div>
              <label className="block text-sm text-gray-600 mb-2">
                Décrivez votre urgence *
              </label>
              <textarea
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
                placeholder="Ex: Douleurs thoraciques intenses depuis 30 minutes, difficultés à respirer..."
                rows={4}
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-400 focus:ring-1 focus:ring-red-400 resize-none transition"
              />
              <p className="text-xs text-gray-400 mt-1">
                Soyez précis pour aider le médecin à évaluer votre situation
              </p>
            </div>

            {/* Info créneau automatique */}
            <div className="bg-gray-50 rounded-xl p-3 flex items-start gap-2">
              <svg className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-xs text-gray-500">
                Le <strong>premier créneau libre</strong> du médecin choisi vous sera attribué automatiquement. Vous recevrez une notification de confirmation.
              </p>
            </div>

            {/* Bouton */}
            <button
              type="submit"
              disabled={chargement || !medecinChoisi || !motif.trim()}
              className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-medium transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {chargement ? (
                "Envoi en cours..."
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  Envoyer la demande d'urgence
                </>
              )}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}