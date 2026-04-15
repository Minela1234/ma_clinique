// src/components/Notifications.tsx

"use client";

import { useState, useEffect, useRef } from "react";

type Notification = {
  id: number;
  message: string;
  est_lue: boolean;
  createdAt: string;
};

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [nonLues, setNonLues] = useState(0);
  const [ouvert, setOuvert] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const token = typeof window !== "undefined"
    ? localStorage.getItem("token") : "";

  // Charger les notifications
  const charger = () => {
    if (!token) return;
    fetch("/api/notifications", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setNotifications(data.notifications || []);
        setNonLues(data.nonLues || 0);
      });
  };

  // Polling toutes les 30 secondes pour simuler le temps réel
  useEffect(() => {
    charger();
    const interval = setInterval(charger, 30000);
    return () => clearInterval(interval); // nettoyage au démontage
  }, []);

  // Fermer le panneau si on clique en dehors
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOuvert(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Marquer toutes comme lues
  const toutMarquerLu = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ toutMarquer: true }),
    });
    charger();
  };

  // Formater la date
  const formatDate = (date: string) => {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const heures = Math.floor(diff / 3600000);
    const jours = Math.floor(diff / 86400000);

    if (minutes < 1) return "À l'instant";
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (heures < 24) return `Il y a ${heures}h`;
    return `Il y a ${jours} jour${jours > 1 ? "s" : ""}`;
  };

  return (
    <div className="relative" ref={ref}>

      {/* Bouton cloche */}
      <button
        onClick={() => setOuvert(!ouvert)}
        className="relative p-2 text-[#E1F5EE] hover:bg-[#1D9E75] rounded-lg transition"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {/* Badge nombre non lues */}
        {nonLues > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
            {nonLues > 9 ? "9+" : nonLues}
          </span>
        )}
      </button>

      {/* Panneau des notifications */}
      {ouvert && (
        <div className="absolute right-0 top-12 w-80 bg-white rounded-xl border border-gray-100 shadow-lg z-50">

          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h4 className="font-semibold text-gray-800 text-sm">
              Notifications
              {nonLues > 0 && (
                <span className="ml-2 bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full">
                  {nonLues} nouvelles
                </span>
              )}
            </h4>
            {nonLues > 0 && (
              <button
                onClick={toutMarquerLu}
                className="text-xs text-[#1D9E75] hover:underline"
              >
                Tout lire
              </button>
            )}
          </div>

          {/* Liste */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-gray-400 text-sm">Aucune notification</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition ${
                    !n.est_lue ? "bg-[#F0FBF6]" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Point non lu */}
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                      !n.est_lue ? "bg-[#1D9E75]" : "bg-transparent"
                    }`} />
                    <div className="flex-1">
                      <p className="text-sm text-gray-700">{n.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(n.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      )}
    </div>
  );
}