// src/app/page.tsx

import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">

      {/* ===== NAVBAR ===== */}
      <nav className="bg-[#0F6E56] px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-semibold text-lg">
          Clinique Alhamdoulillah
        </h1>
        <div className="flex gap-3">
          <Link
            href="/login"
            className="text-[#E1F5EE] text-sm hover:text-white transition"
          >
            Connexion
          </Link>
          <Link
            href="/register"
            className="bg-white text-[#0F6E56] text-sm px-4 py-1.5 rounded-lg font-medium hover:bg-[#E1F5EE] transition"
          >
            S'inscrire
          </Link>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <section className="bg-[#1D9E75] text-white py-20 px-6 text-center">
        <h2 className="text-3xl font-semibold mb-3">
          Votre santé, notre priorité
        </h2>
        <p className="text-[#9FE1CB] text-lg mb-8">
          Prenez rendez-vous avec nos médecins en quelques clics
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/register"
            className="bg-white text-[#0F6E56] px-6 py-3 rounded-lg font-medium hover:bg-[#E1F5EE] transition"
          >
            Prendre un rendez-vous
          </Link>
          <Link
            href="/login"
            className="border border-white/50 text-white px-6 py-3 rounded-lg hover:bg-white/10 transition"
          >
            Se connecter
          </Link>
        </div>
      </section>

      {/* ===== SERVICES ===== */}
      <section className="py-16 px-6">
        <h3 className="text-center text-xl font-semibold text-gray-800 mb-10">
          Nos services
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">

          {/* Card 1 */}
          <div className="bg-gray-50 rounded-xl p-6 text-center hover:shadow-md transition">
            <div className="w-12 h-12 bg-[#E1F5EE] rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-[#0F6E56]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h4 className="font-medium text-gray-800 mb-1">Nos médecins</h4>
            <p className="text-sm text-gray-500">Spécialistes qualifiés et expérimentés</p>
          </div>

          {/* Card 2 */}
          <div className="bg-gray-50 rounded-xl p-6 text-center hover:shadow-md transition">
            <div className="w-12 h-12 bg-[#FAEEDA] rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-[#854F0B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h4 className="font-medium text-gray-800 mb-1">Disponibilités</h4>
            <p className="text-sm text-gray-500">Créneaux disponibles en temps réel</p>
          </div>

          {/* Card 3 */}
          <div className="bg-gray-50 rounded-xl p-6 text-center hover:shadow-md transition">
            <div className="w-12 h-12 bg-[#E6F1FB] rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-[#185FA5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h4 className="font-medium text-gray-800 mb-1">Données sécurisées</h4>
            <p className="text-sm text-gray-500">Vos informations sont protégées</p>
          </div>

          {/* Card 4 — Urgences */}
          <div className="bg-gray-50 rounded-xl p-6 text-center hover:shadow-md transition">
            <div className="w-12 h-12 bg-[#FCEBEB] rounded-xl flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-[#A32D2D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h4 className="font-medium text-gray-800 mb-1">Urgences 24h/24</h4>
            <p className="text-sm text-gray-500">Prise en charge prioritaire rapide</p>
          </div>

        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="bg-[#0F6E56] text-[#9FE1CB] text-center py-6 text-sm">
        © 2024 Clinique Alhamdoulillah — Tous droits réservés
      </footer>

    </main>
  );
}