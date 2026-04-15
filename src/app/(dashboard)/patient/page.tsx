"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Notifications from "@/components/Notifications";

type RendezVous = {
  id: number;
  motif: string | null;
  statut: string;
  est_urgent: boolean;
  createdAt: string;
  disponibilite: {
    date: string;
    heure_debut: string;
    heure_fin: string;
  };
  medecin: {
    specialite: string;
    user: {
      nom: string;
      prenom: string;
    };
  };
  paiement: {
    statut: string;
    montant: number;
  } | null;
};

type User = {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: string;
};

export default function PatientDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [rendezvous, setRendezvous] = useState<RendezVous[]>([]);
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!userData || !token) {
      router.push("/login");
      return;
    }

    const userParse = JSON.parse(userData);

    if (userParse.role !== "PATIENT") {
      router.push("/login");
      return;
    }

    setUser(userParse);

    fetch("/api/rendezvous", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setRendezvous(data.rendezvous || []);
        setChargement(false);
      })
      .catch(() => setChargement(false));
  }, [router]);

  const seDeconnecter = () => {
    localStorage.clear();
    router.push("/login");
  };

  const couleurStatut = (statut: string) => {
    switch (statut) {
      case "CONFIRME": return "bg-green-100 text-green-700";
      case "EN_ATTENTE": return "bg-amber-100 text-amber-700";
      case "REFUSE": return "bg-red-100 text-red-700";
      case "ANNULE": return "bg-gray-100 text-gray-600";
      case "TERMINE": return "bg-blue-100 text-blue-700";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  const texteStatut = (statut: string) => {
    switch (statut) {
      case "CONFIRME": return "Confirmé";
      case "EN_ATTENTE": return "En attente";
      case "REFUSE": return "Refusé";
      case "ANNULE": return "Annulé";
      case "TERMINE": return "Terminé";
      default: return statut;
    }
  };

  const stats = {
    total: rendezvous.length,
    enAttente: rendezvous.filter((r) => r.statut === "EN_ATTENTE").length,
    confirmes: rendezvous.filter((r) => r.statut === "CONFIRME").length,
    urgents: rendezvous.filter((r) => r.est_urgent).length,
  };

  if (chargement) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ✅ NAVBAR MODIFIÉE */}
      <nav className="bg-[#0F6E56] px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-semibold">Clinique Alhamdoulillah</h1>

        <div className="flex items-center gap-3">
          <Notifications />

          <span className="text-[#9FE1CB] text-sm">
            {user?.prenom} {user?.nom}
          </span>

          <button
            onClick={seDeconnecter}
            className="text-[#E1F5EE] text-sm border border-[#5DCAA5] px-3 py-1.5 rounded-lg hover:bg-[#1D9E75] transition"
          >
            Déconnexion
          </button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* HEADER */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-800">
            Bonjour, {user?.prenom} 👋
          </h2>
          <p className="text-gray-500 mt-1">
            Gérez vos rendez-vous médicaux
          </p>
        </div>

        {/* URGENCE */}
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              ⚠️
            </div>
            <div>
              <p className="font-medium text-red-800 text-sm">Module Urgences</p>
              <p className="text-red-600 text-xs">Besoin d'un RDV prioritaire ?</p>
            </div>
          </div>
          <Link
            href="/patient/urgence"
            className="bg-red-600 hover:bg-red-700 text-white text-sm px-4 py-2 rounded-lg"
          >
            Urgence
          </Link>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total RDV", valeur: stats.total },
            { label: "En attente", valeur: stats.enAttente },
            { label: "Confirmés", valeur: stats.confirmes },
            { label: "Urgents", valeur: stats.urgents },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl p-4 border text-center">
              <p className="text-2xl font-semibold">{stat.valeur}</p>
              <p className="text-sm text-gray-500">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* ACTIONS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <Link href="/patient/prendre-rdv" className="bg-[#1D9E75] text-white rounded-xl p-5">
            Prendre un rendez-vous
          </Link>

          <Link href="/patient/paiements" className="bg-white border rounded-xl p-5">
            Mes paiements
          </Link>
        </div>

        {/* RDV */}
        <div className="bg-white rounded-xl border">
          <div className="px-6 py-4 border-b flex justify-between">
            <h3 className="font-semibold">Mes rendez-vous</h3>
            <span className="text-sm text-gray-500">{rendezvous.length}</span>
          </div>

          {rendezvous.map((rdv) => (
            <div key={rdv.id} className="px-6 py-4 flex justify-between">

              <div>
                <p className="text-sm font-medium">
                  Dr. {rdv.medecin.user.prenom} {rdv.medecin.user.nom}
                </p>
                <p className="text-xs text-gray-500">
                  {rdv.medecin.specialite}
                </p>
              </div>

              <span className={`text-xs px-2 py-1 rounded ${couleurStatut(rdv.statut)}`}>
                {texteStatut(rdv.statut)}
              </span>

            </div>
          ))}
        </div>

      </div>
    </div>
  );
}