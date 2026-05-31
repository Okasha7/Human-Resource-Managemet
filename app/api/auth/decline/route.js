
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkAuth } from "@/lib/auth";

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
        status: "DECLINED",
      },
    });

    return NextResponse.json({ message: "User declined successfully", user: updatedUser }, { status: 200 });
  } catch (err) {
    console.error("Failed to decline user:", err);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}