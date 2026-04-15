// src/app/(dashboard)/medecin/creneaux/page.tsx

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Disponibilite = {
  id: number;
  date: string;
  heure_debut: string;
  heure_fin: string;
  est_reserve: boolean;
};

export default function CreneauxPage() {
  const router = useRouter();
  const [disponibilites, setDisponibilites] = useState<Disponibilite[]>([]);
  const [chargement, setChargement] = useState(true);
  const [moisActuel, setMoisActuel] = useState(new Date());
  const [jourSelectionne, setJourSelectionne] = useState<string | null>(null);
  const [token, setToken] = useState<string>("");         // ✅ token dans un état
  const [medecinId, setMedecinId] = useState<number | null>(null); // ✅ medecinId dans un état

  // Formulaire ajout
  const [afficherFormulaire, setAfficherFormulaire] = useState(false);
  const [nouveauCreneau, setNouveauCreneau] = useState({
    date: "",
    heure_debut: "",
    heure_fin: "",
  });
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "erreur";
    texte: string;
  } | null>(null);

  // ================================
  // ÉTAPE 1 — Récupérer token + vérifier rôle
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

    setToken(tokenStocke); // ✅ on stocke le token dans l'état
  }, [router]);

  // ================================
  // ÉTAPE 2 — Charger le profil médecin quand token est prêt
  // ================================
  useEffect(() => {
    if (!token) return; // ← on attend que le token soit disponible

    const chargerProfil = async () => {
      try {
        const res = await fetch("/api/medecins/moi", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();

        if (!res.ok || !data.medecin) {
          console.error("Profil médecin introuvable :", data.message);
          setChargement(false);
          return;
        }

        setMedecinId(data.medecin.id); // ✅ on stocke l'id du médecin

      } catch (error) {
        console.error("Erreur chargement profil :", error);
        setChargement(false);
      }
    };

    chargerProfil();
  }, [token]); // ← se déclenche quand token change

  // ================================
  // ÉTAPE 3 — Charger les créneaux quand medecinId est prêt
  // ================================
  useEffect(() => {
    if (!medecinId || !token) return; // ← on attend les deux

    chargerCreneaux();
  }, [medecinId]); // ← se déclenche quand medecinId change

  // Fonction de chargement des créneaux
  const chargerCreneaux = async () => {
    try {
      const res = await fetch(
        `/api/disponibilites/tous?medecinId=${medecinId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await res.json();
      setDisponibilites(data.disponibilites || []);

    } catch (error) {
      console.error("Erreur chargement créneaux :", error);
    } finally {
      setChargement(false); // ✅ toujours arrêter le chargement
    }
  };

  // Jours du calendrier
  const joursCalendrier = () => {
    const debut = new Date(moisActuel.getFullYear(), moisActuel.getMonth(), 1);
    const fin = new Date(moisActuel.getFullYear(), moisActuel.getMonth() + 1, 0);
    const jours = [];
    let premierJour = debut.getDay();
    premierJour = premierJour === 0 ? 6 : premierJour - 1;
    for (let i = 0; i < premierJour; i++) jours.push(null);
    for (let d = 1; d <= fin.getDate(); d++) jours.push(d);
    return jours;
  };

  // Créneaux d'un jour donné
  const creneauxDuJour = (jour: number) => {
    const dateStr = `${moisActuel.getFullYear()}-${String(moisActuel.getMonth() + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
    return disponibilites.filter((d) => d.date.startsWith(dateStr));
  };

  // Créneaux du jour sélectionné
  const creneauxSelectionnes = jourSelectionne
    ? disponibilites.filter((d) => d.date.startsWith(jourSelectionne))
    : [];

  // Ajouter un créneau
  const ajouterCreneau = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnCours(true);
    setMessage(null);

    if (nouveauCreneau.heure_debut >= nouveauCreneau.heure_fin) {
      setMessage({
        type: "erreur",
        texte: "L'heure de début doit être avant l'heure de fin",
      });
      setEnCours(false);
      return;
    }

    try {
      const dateDebut = new Date(`${nouveauCreneau.date}T${nouveauCreneau.heure_debut}:00`);
      const dateFin = new Date(`${nouveauCreneau.date}T${nouveauCreneau.heure_fin}:00`);

      const response = await fetch("/api/disponibilites", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          date: new Date(`${nouveauCreneau.date}T00:00:00`).toISOString(),
          heure_debut: dateDebut.toISOString(),
          heure_fin: dateFin.toISOString(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage({ type: "erreur", texte: data.message });
        return;
      }

      setMessage({ type: "ok", texte: "Créneau ajouté avec succès !" });
      setNouveauCreneau({ date: "", heure_debut: "", heure_fin: "" });
      setAfficherFormulaire(false);
      chargerCreneaux();

    } catch {
      setMessage({ type: "erreur", texte: "Erreur lors de l'ajout" });
    } finally {
      setEnCours(false);
    }
  };

  // Supprimer un créneau
  const supprimerCreneau = async (id: number) => {
    if (!confirm("Voulez-vous vraiment supprimer ce créneau ?")) return;

    const response = await fetch(`/api/disponibilites?id=${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage({ type: "erreur", texte: data.message });
      return;
    }

    setMessage({ type: "ok", texte: "Créneau supprimé avec succès" });
    chargerCreneaux();
  };

  const stats = {
    total: disponibilites.length,
    libres: disponibilites.filter((d) => !d.est_reserve).length,
    reserves: disponibilites.filter((d) => d.est_reserve).length,
  };

  // ================================
  // AFFICHAGE CHARGEMENT
  // ================================
  if (chargement) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-[#1D9E75] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-gray-500 text-sm">Chargement du calendrier...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Navbar */}
      <nav className="bg-[#0F6E56] px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-semibold">Clinique Alhamdoulillah</h1>
        <Link href="/medecin" className="text-[#E1F5EE] text-sm hover:underline">
          ← Retour au tableau de bord
        </Link>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800">Mes créneaux</h2>
            <p className="text-gray-500 text-sm mt-1">
              Gérez vos disponibilités pour les patients
            </p>
          </div>
          <button
            onClick={() => { setAfficherFormulaire(!afficherFormulaire); setMessage(null); }}
            className="bg-[#1D9E75] hover:bg-[#0F6E56] text-white px-5 py-2.5 rounded-lg text-sm font-medium transition flex items-center gap-2"
          >
            <span className="text-lg leading-none">+</span>
            Ajouter un créneau
          </button>
        </div>

        {/* Message */}
        {message && (
          <div className={`rounded-xl px-4 py-3 mb-6 text-sm ${
            message.type === "ok"
              ? "bg-green-50 border border-green-200 text-green-700"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}>
            {message.texte}
          </div>
        )}

        {/* Formulaire ajout */}
        {afficherFormulaire && (
          <div className="bg-white rounded-xl border border-[#5DCAA5] p-6 mb-6">
            <h3 className="font-semibold text-gray-800 mb-4">Nouveau créneau</h3>
            <form onSubmit={ajouterCreneau}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Date *</label>
                  <input
                    type="date"
                    value={nouveauCreneau.date}
                    onChange={(e) => setNouveauCreneau({ ...nouveauCreneau, date: e.target.value })}
                    min={new Date().toISOString().split("T")[0]}
                    required
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Heure de début *</label>
                  <input
                    type="time"
                    value={nouveauCreneau.heure_debut}
                    onChange={(e) => setNouveauCreneau({ ...nouveauCreneau, heure_debut: e.target.value })}
                    required
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1.5">Heure de fin *</label>
                  <input
                    type="time"
                    value={nouveauCreneau.heure_fin}
                    onChange={(e) => setNouveauCreneau({ ...nouveauCreneau, heure_fin: e.target.value })}
                    required
                    className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
                  />
                </div>
              </div>

              {/* Aperçu */}
              {nouveauCreneau.date && nouveauCreneau.heure_debut && nouveauCreneau.heure_fin && (
                <div className="bg-[#E1F5EE] rounded-lg px-4 py-2.5 mb-4 text-sm text-[#0F6E56]">
                  📅 {new Date(nouveauCreneau.date).toLocaleDateString("fr-FR", {
                    weekday: "long", day: "numeric", month: "long",
                  })} de <strong>{nouveauCreneau.heure_debut}</strong> à <strong>{nouveauCreneau.heure_fin}</strong>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setAfficherFormulaire(false)}
                  className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-lg text-sm hover:bg-gray-50 transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={enCours}
                  className="flex-1 bg-[#1D9E75] hover:bg-[#0F6E56] text-white py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60"
                >
                  {enCours ? "Ajout en cours..." : "Ajouter ce créneau"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: "Total créneaux", valeur: stats.total, couleur: "text-gray-800" },
            { label: "Libres", valeur: stats.libres, couleur: "text-green-600" },
            { label: "Réservés", valeur: stats.reserves, couleur: "text-amber-600" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl p-4 border border-gray-100 text-center">
              <p className={`text-2xl font-semibold ${s.couleur}`}>{s.valeur}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Calendrier + Détails */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Calendrier */}
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={() => setMoisActuel(new Date(moisActuel.getFullYear(), moisActuel.getMonth() - 1))}
                className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600"
              >←</button>
              <h3 className="font-semibold text-gray-800 capitalize">
                {moisActuel.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
              </h3>
              <button
                onClick={() => setMoisActuel(new Date(moisActuel.getFullYear(), moisActuel.getMonth() + 1))}
                className="p-2 hover:bg-gray-100 rounded-lg transition text-gray-600"
              >→</button>
            </div>

            <div className="grid grid-cols-7 mb-1">
              {["L", "M", "M", "J", "V", "S", "D"].map((j, i) => (
                <div key={i} className="text-center text-xs font-medium text-gray-400 py-2">{j}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {joursCalendrier().map((jour, i) => {
                if (!jour) return <div key={`vide-${i}`} />;

                const dateStr = `${moisActuel.getFullYear()}-${String(moisActuel.getMonth() + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
                const creneaux = creneauxDuJour(jour);
                const nbLibres = creneaux.filter((c) => !c.est_reserve).length;
                const nbReserves = creneaux.filter((c) => c.est_reserve).length;
                const selectionne = jourSelectionne === dateStr;
                const aujhd = new Date().toISOString().startsWith(dateStr);

                return (
                  <button
                    key={jour}
                    onClick={() => setJourSelectionne(selectionne ? null : dateStr)}
                    className={`
                      relative aspect-square rounded-lg text-sm font-medium transition flex flex-col items-center justify-center gap-0.5
                      ${selectionne ? "bg-[#0F6E56] text-white" :
                        aujhd ? "border-2 border-[#1D9E75] text-[#0F6E56]" :
                        creneaux.length > 0 ? "bg-[#E1F5EE] text-[#0F6E56] hover:bg-[#5DCAA5] hover:text-white" :
                        "text-gray-400 hover:bg-gray-100"}
                    `}
                  >
                    <span>{jour}</span>
                    {creneaux.length > 0 && (
                      <div className="flex gap-0.5">
                        {nbLibres > 0 && <span className={`w-1 h-1 rounded-full ${selectionne ? "bg-white" : "bg-[#1D9E75]"}`} />}
                        {nbReserves > 0 && <span className={`w-1 h-1 rounded-full ${selectionne ? "bg-amber-200" : "bg-amber-400"}`} />}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Légende */}
            <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 bg-[#E1F5EE] rounded" />
                <span className="text-xs text-gray-500">A des créneaux</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 bg-[#1D9E75] rounded-full" />
                <span className="text-xs text-gray-500">Libres</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 bg-amber-400 rounded-full" />
                <span className="text-xs text-gray-500">Réservés</span>
              </div>
            </div>
          </div>

          {/* Détails du jour */}
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            {!jourSelectionne ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                  <svg className="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-gray-500 text-sm">
                  Cliquez sur un jour pour voir ses créneaux
                </p>
              </div>
            ) : (
              <div>
                <h3 className="font-semibold text-gray-800 mb-1 capitalize">
                  {new Date(jourSelectionne).toLocaleDateString("fr-FR", {
                    weekday: "long", day: "numeric", month: "long", year: "numeric",
                  })}
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  {creneauxSelectionnes.length} créneau{creneauxSelectionnes.length > 1 ? "x" : ""}
                </p>

                {creneauxSelectionnes.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-400 text-sm">Aucun créneau ce jour</p>
                    <button
                      onClick={() => {
                        setNouveauCreneau({ ...nouveauCreneau, date: jourSelectionne });
                        setAfficherFormulaire(true);
                      }}
                      className="text-[#1D9E75] text-sm mt-2 hover:underline"
                    >
                      + Ajouter un créneau pour ce jour
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {creneauxSelectionnes
                      .sort((a, b) => new Date(a.heure_debut).getTime() - new Date(b.heure_debut).getTime())
                      .map((c) => (
                        <div
                          key={c.id}
                          className={`flex items-center justify-between p-3 rounded-lg border ${
                            c.est_reserve
                              ? "bg-amber-50 border-amber-200"
                              : "bg-[#E1F5EE] border-[#9FE1CB]"
                          }`}
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-800">
                              {new Date(c.heure_debut).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                              {" → "}
                              {new Date(c.heure_fin).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                            </p>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              c.est_reserve
                                ? "bg-amber-100 text-amber-700"
                                : "bg-green-100 text-green-700"
                            }`}>
                              {c.est_reserve ? "Réservé" : "Libre"}
                            </span>
                          </div>
                          {!c.est_reserve && (
                            <button
                              onClick={() => supprimerCreneau(c.id)}
                              className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          )}
                        </div>
                      ))}
                    <button
                      onClick={() => {
                        setNouveauCreneau({ ...nouveauCreneau, date: jourSelectionne });
                        setAfficherFormulaire(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="w-full border border-dashed border-[#5DCAA5] text-[#0F6E56] py-2.5 rounded-lg text-sm hover:bg-[#E1F5EE] transition"
                    >
                      + Ajouter un autre créneau ce jour
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

