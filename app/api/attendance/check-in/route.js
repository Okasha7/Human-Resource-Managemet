import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkAuth } from "@/lib/auth";

export async function POST(req) {
  try {
    const user = await checkAuth(req);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const existingRecord = await prisma.attendance.findFirst({
      where: {
        userId: user.id,
        checkOutTime: null,
        checkInTime: {
          gte: today,
        },
      },
    });

    if (existingRecord) {
      return NextResponse.json(
        { message: "User is already checked in" },
        { status: 409 }
      );
    }
    const now = new Date();
    const checkInDeadline = 9 * 60 + 30;
    const checkInTimeInMinutes = now.getHours() * 60 + now.getMinutes();
    const isLate = checkInTimeInMinutes > checkInDeadline;

    const newAttendance = await prisma.attendance.create({
      data: {
        userId: user.id,
        checkInTime: now,
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        isLate: isLate,
      },
    });

    return NextResponse.json(
      {
        message: "Check-in successful",
        checkInTime: newAttendance.checkInTime,
        isLate: isLate,
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    if (error.message.startsWith("Unauthorized")) {
      return NextResponse.json({ message: error.message }, { status: 401 });
    }
    console.error("Check-in error:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
