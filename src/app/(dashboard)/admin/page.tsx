"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Notifications from "@/components/Notifications";

type Stats = {
  totalRDV: number;
  enAttente: number;
  confirmes: number;
  urgents: number;
  totalPaiements: number;
};

type RendezVous = {
  id: number;
  statut: string;
  est_urgent: boolean;
  createdAt: string;
  patient: { nom: string; prenom: string; email: string };
  medecin: { specialite: string; user: { nom: string; prenom: string } };
  disponibilite: { date: string };
  paiement: { statut: string; montant: number } | null;
};

export default function AdminDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<any>(null); // ✅ ajouté
  const [rendezvous, setRendezvous] = useState<RendezVous[]>([]);
  const [chargement, setChargement] = useState(true);

  const [stats, setStats] = useState<Stats>({
    totalRDV: 0,
    enAttente: 0,
    confirmes: 0,
    urgents: 0,
    totalPaiements: 0,
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) {
      router.push("/login");
      return;
    }

    const u = JSON.parse(userData);
    setUser(u); // ✅ on stocke l'utilisateur

    if (u.role !== "ADMIN") {
      router.push("/login");
      return;
    }

    fetch("/api/rendezvous", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        const rdvs: RendezVous[] = data.rendezvous || [];
        setRendezvous(rdvs);

        setStats({
          totalRDV: rdvs.length,
          enAttente: rdvs.filter((r) => r.statut === "EN_ATTENTE").length,
          confirmes: rdvs.filter((r) => r.statut === "CONFIRME").length,
          urgents: rdvs.filter((r) => r.est_urgent).length,
          totalPaiements: rdvs
            .filter((r) => r.paiement?.statut === "PAYE")
            .reduce((acc, r) => acc + (r.paiement?.montant || 0), 0),
        });

        setChargement(false);
      });
  }, [router]);

  const seDeconnecter = () => {
    localStorage.clear();
    router.push("/login");
  };

  if (chargement)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Chargement...</p>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ✅ NOUVELLE NAVBAR */}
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

      <div className="max-w-5xl mx-auto px-4 py-8">

        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-800">Tableau de bord</h2>
          <p className="text-gray-500 mt-1">Vue d'ensemble de la clinique</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {[
            { label: "Total RDV", valeur: stats.totalRDV, couleur: "text-gray-800" },
            { label: "En attente", valeur: stats.enAttente, couleur: "text-amber-600" },
            { label: "Confirmés", valeur: stats.confirmes, couleur: "text-green-600" },
            { label: "Urgents", valeur: stats.urgents, couleur: "text-red-600" },
            {
              label: "Recettes (FCFA)",
              valeur: stats.totalPaiements.toLocaleString("fr-FR"),
              couleur: "text-[#0F6E56]",
            },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl p-4 border border-gray-100 text-center">
              <p className={`text-xl font-semibold ${s.couleur}`}>{s.valeur}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tableau */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-semibold text-gray-800">Tous les rendez-vous</h3>
            <span className="text-sm text-gray-500">{rendezvous.length} au total</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {["Patient", "Médecin", "Date", "Statut", "Paiement", "Urgent"].map((col) => (
                    <th key={col} className="text-left px-6 py-3 text-xs font-medium text-gray-500">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-50">
                {rendezvous.map((rdv) => (
                  <tr key={rdv.id} className={`hover:bg-gray-50 ${rdv.est_urgent ? "bg-red-50" : ""}`}>
                    
                    <td className="px-6 py-3">
                      <p className="font-medium">{rdv.patient.prenom} {rdv.patient.nom}</p>
                      <p className="text-xs text-gray-400">{rdv.patient.email}</p>
                    </td>

                    <td className="px-6 py-3">
                      <p>Dr. {rdv.medecin.user.prenom} {rdv.medecin.user.nom}</p>
                      <p className="text-xs text-gray-400">{rdv.medecin.specialite}</p>
                    </td>

                    <td className="px-6 py-3 text-xs">
                      {new Date(rdv.disponibilite.date).toLocaleDateString("fr-FR")}
                    </td>

                    <td className="px-6 py-3">
                      <span className="text-xs px-2 py-1 rounded-full bg-gray-100">
                        {rdv.statut}
                      </span>
                    </td>

                    <td className="px-6 py-3 text-xs">
                      {rdv.paiement?.statut === "PAYE"
                        ? `${rdv.paiement.montant} FCFA`
                        : "Non payé"}
                    </td>

                    <td className="px-6 py-3">
                      {rdv.est_urgent && <span className="text-red-500 text-xs">Urgent</span>}
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </div>
      </div>
    </div>
  );
}