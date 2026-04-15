// src/app/(auth)/login/page.tsx

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Role = "PATIENT" | "MEDECIN" | "ADMIN";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("PATIENT");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur("");
    setChargement(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },

        // ✅ ON ENVOIE LE ROLE
        body: JSON.stringify({ email, password, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErreur(data.message || "Erreur");
        return;
      }

      // ✅ Stockage sécurisé
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      // ✅ Redirection selon rôle
      switch (data.user.role) {
        case "ADMIN":
          router.push("/admin");
          break;
        case "MEDECIN":
          router.push("/medecin");
          break;
        default:
          router.push("/patient");
      }

    } catch (error) {
      setErreur("Erreur de connexion, réessayez");
    } finally {
      setChargement(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-md p-8">

        {/* HEADER */}
        <div className="text-center mb-8">
          <h1 className="text-xl font-semibold text-gray-800">
            Clinique Alhamdoulillah
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Connectez-vous à votre espace
          </p>
        </div>

        {/* ROLE */}
        <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
          {(["PATIENT", "MEDECIN", "ADMIN"] as Role[]).map((r) => (
            <button
              type="button"
              key={r}
              onClick={() => setRole(r)}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition ${
                role === r
                  ? "bg-white text-[#0F6E56] shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {r === "PATIENT"
                ? "Patient"
                : r === "MEDECIN"
                ? "Médecin"
                : "Admin"}
            </button>
          ))}
        </div>

        {/* ERREUR */}
        {erreur && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">
            {erreur}
          </div>
        )}

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border rounded-lg px-4 py-2"
          />

          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full border rounded-lg px-4 py-2"
          />

          <button
            type="submit"
            disabled={chargement}
            className="w-full bg-[#1D9E75] text-white py-3 rounded-lg"
          >
            {chargement ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        {/* LINK */}
        <p className="text-center text-sm mt-6">
          Pas de compte ?{" "}
          <Link href="/register" className="text-[#1D9E75]">
            S'inscrire
          </Link>
        </p>
      </div>
    </div>
  );
}