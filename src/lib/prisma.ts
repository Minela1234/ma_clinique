// lib/prisma.ts

import { PrismaClient } from "@prisma/client";

// On déclare une variable globale pour stocker le client Prisma
// Cela évite de créer plusieurs connexions en développement
declare global {
  var prisma: PrismaClient | undefined;
}

// Si le client existe déjà on le réutilise, sinon on en crée un nouveau
const prisma = global.prisma || new PrismaClient();

// En développement, on sauvegarde le client dans la variable globale
if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

export default prisma;