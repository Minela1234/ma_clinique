// src/app/api/create-admin/route.ts

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const passwordHashe = await bcrypt.hash("lamine", 10);

    const admin = await prisma.user.create({
      data: {
        nom: "Admin",
        prenom: "Clinique",
        email: "minelatounky@gmail.com",
        password: passwordHashe,
        role: "ADMIN",
        telephone: null,
      },
    });

    return NextResponse.json({
      message: "Admin créé avec succès !",
      email: admin.email,
      role: admin.role,
    });

  } catch (error: any) {
    return NextResponse.json(
      { message: error.message },
      { status: 500 }
    );
  }
}