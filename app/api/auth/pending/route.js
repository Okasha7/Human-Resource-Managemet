// file: app/api/users/pending/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkAuth } from "@/lib/auth";

export async function GET(request) {
  try {
    const user = await checkAuth(request);

    if (user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const pendingUsers = await prisma.user.findMany({
      where: {
        status: "PENDING_APPROVAL",
      },
      include: {
        profile: true,
      },
    });

    return NextResponse.json(pendingUsers, { status: 200 });
  } catch (err) {
    console.error("Failed to fetch pending users:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await checkAuth(request);
    const { id } = await request.json();

    if (user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: id },
      data: {
        status: "APPROVED",
      },
    });

    return NextResponse.json({ message: "User approved successfully", user: updatedUser }, { status: 200 });
  } catch (err) {
    console.error("Failed to approve user:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}