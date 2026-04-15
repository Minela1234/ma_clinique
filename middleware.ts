// middleware.ts

import { NextRequest, NextResponse } from "next/server";
import { verifierToken } from "./src/lib/jwt";

// Liste des routes qui nécessitent d'être connecté
const routesProtegees = [
  "/dashboard",
  "/api/users",
  "/api/medecins",
  "/api/disponibilites",
  "/api/rendezvous",
  "/api/paiements",
  "/api/urgences",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Vérifie si la route actuelle est protégée
  const estProtegee = routesProtegees.some((route) =>
    pathname.startsWith(route)
  );

  // Si la route n'est pas protégée, on laisse passer
  if (!estProtegee) {
    return NextResponse.next();
  }

  // On récupère le token depuis le header Authorization
  // Le client doit envoyer : Authorization: Bearer MON_TOKEN
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.split(" ")[1]; // on prend la partie après "Bearer "

  // Si pas de token → on refuse l'accès
  if (!token) {
    return NextResponse.json(
      { message: "Non autorisé : token manquant" },
      { status: 401 }
    );
  }

  // On vérifie que le token est valide
  try {
    verifierToken(token);
    return NextResponse.next(); // token valide → on laisse passer
  } catch {
    return NextResponse.json(
      { message: "Non autorisé : token invalide ou expiré" },
      { status: 401 }
    );
  }
}

// Ce middleware s'applique uniquement sur ces chemins
export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};