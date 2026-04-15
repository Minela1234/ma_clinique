// src/app/(auth)/register/page.tsx

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Role = "PATIENT" | "MEDECIN";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("PATIENT");

  // Champs communs
  const [form, setForm] = useState({
    nom: "",
    prenom: "",
    email: "",
    password: "",
    telephone: "",
  });

  // Champs spécifiques au médecin
  const [medecinForm, setMedecinForm] = useState({
    specialite: "",
    tarif: "",
    bio: "",
  });

  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleMedecinChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setMedecinForm({ ...medecinForm, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur("");

    // Validation des champs médecin
    if (role === "MEDECIN") {
      if (!medecinForm.specialite || !medecinForm.tarif) {
        setErreur("La spécialité et le tarif sont obligatoires pour un médecin");
        return;
      }
    }

    setChargement(true);

    try {
      // Étape 1 — Créer le compte User
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.message);
        return;
      }

      // Étape 2 — Si médecin, créer aussi le profil médecin
      // Pour ça on doit d'abord se connecter pour avoir le token
      if (role === "MEDECIN") {
        const loginRes = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: form.email,
            password: form.password,
            role: "MEDECIN",
          }),
        });

        const loginData = await loginRes.json();

        if (!loginRes.ok) {
          setErreur("Compte créé mais erreur lors de la connexion automatique");
          router.push("/login");
          return;
        }

        // Créer le profil médecin avec le token obtenu
        // Note : on utilise une route spéciale pour l'auto-création
        const medecinRes = await fetch("/api/medecins/profil", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${loginData.token}`,
          },
          body: JSON.stringify({
            specialite: medecinForm.specialite,
            tarif: parseFloat(medecinForm.tarif),
            bio: medecinForm.bio || null,
          }),
        });

        if (!medecinRes.ok) {
          setErreur("Compte créé mais erreur lors de la création du profil médecin");
          router.push("/login");
          return;
        }
      }

      // Rediriger vers la page de connexion
      router.push("/login");

    } catch {
      setErreur("Erreur lors de l'inscription, réessayez");
    } finally {
      setChargement(false);
    }
  };

  // Liste des spécialités médicales
  const specialites = [
    "Médecin généraliste",
    "Cardiologue",
    "Dermatologue",
    "Gynécologue",
    "Neurologue",
    "Ophtalmologue",
    "Orthopédiste",
    "Pédiatre",
    "Psychiatre",
    "Radiologue",
    "Urologue",
    "ORL",
    "Dentiste",
    "Autre",
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-lg p-8">

        {/* Titre */}
        <div className="text-center mb-6">
          <h1 className="text-xl font-semibold text-gray-800">Créer un compte</h1>
          <p className="text-sm text-gray-500 mt-1">Clinique Alhamdoulillah</p>
        </div>

        {/* Sélection du rôle */}
        <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
          {(["PATIENT", "MEDECIN"] as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => { setRole(r); setErreur(""); }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                role === r
                  ? "bg-white text-[#0F6E56] shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {r === "PATIENT" ? "👤 Patient" : "👨‍⚕️ Médecin"}
            </button>
          ))}
        </div>

        {/* Message d'erreur */}
        {erreur && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
            {erreur}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* ===== CHAMPS COMMUNS ===== */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Nom *</label>
              <input
                name="nom"
                value={form.nom}
                onChange={handleChange}
                placeholder="Diallo"
                required
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1.5">Prénom *</label>
              <input
                name="prenom"
                value={form.prenom}
                onChange={handleChange}
                placeholder="Amadou"
                required
                className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Email *</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="votre@email.com"
              required
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Téléphone</label>
            <input
              name="telephone"
              value={form.telephone}
              onChange={handleChange}
              placeholder="771234567"
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-600 mb-1.5">Mot de passe *</label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              required
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
            />
          </div>

          {/* ===== CHAMPS SPÉCIFIQUES MÉDECIN ===== */}
          {role === "MEDECIN" && (
            <div className="border-t border-gray-100 pt-4 space-y-4">

              {/* Séparateur visuel */}
              <p className="text-sm font-medium text-[#0F6E56] flex items-center gap-2">
                <span>👨‍⚕️</span> Informations professionnelles
              </p>

              {/* Spécialité */}
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">
                  Spécialité *
                </label>
                <select
                  name="specialite"
                  value={medecinForm.specialite}
                  onChange={handleMedecinChange}
                  required
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition bg-white"
                >
                  <option value="">Sélectionner une spécialité</option>
                  {specialites.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Tarif */}
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">
                  Tarif de consultation (FCFA) *
                </label>
                <input
                  name="tarif"
                  type="number"
                  value={medecinForm.tarif}
                  onChange={handleMedecinChange}
                  placeholder="ex: 15000"
                  min="0"
                  required
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] transition"
                />
              </div>

              {/* Bio */}
              <div>
                <label className="block text-sm text-gray-600 mb-1.5">
                  Présentation (optionnel)
                </label>
                <textarea
                  name="bio"
                  value={medecinForm.bio}
                  onChange={handleMedecinChange}
                  placeholder="Décrivez brièvement votre parcours et expérience..."
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#1D9E75] focus:ring-1 focus:ring-[#1D9E75] resize-none transition"
                />
              </div>

            </div>
          )}

          {/* Bouton */}
          <button
            type="submit"
            disabled={chargement}
            className="w-full bg-[#1D9E75] hover:bg-[#0F6E56] text-white py-3 rounded-lg font-medium transition disabled:opacity-60"
          >
            {chargement
              ? "Inscription en cours..."
              : role === "MEDECIN"
              ? "Créer mon compte médecin"
              : "Créer mon compte"}
          </button>

        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Déjà un compte ?{" "}
          <Link href="/login" className="text-[#1D9E75] hover:underline font-medium">
            Se connecter
          </Link>
        </p>

      </div>
    </div>
  );
}