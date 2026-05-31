import { prisma } from "@/lib/prisma";
import { checkAuth } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const user = await checkAuth(req);

    const { userId: employeeId } = await req.json();

    if (!employeeId) {
      return NextResponse.json(
        { message: "Employee ID is required" },
        { status: 400 }
      );
    }

    const now = new Date();

    const latestAttendance = await prisma.attendance.findFirst({
      where: {
        userId: employeeId,
        checkOutTime: null,
      },
      orderBy: {
        checkInTime: "desc",
      },
    });

    if (!latestAttendance) {
      return NextResponse.json(
        { message: "No active check-in found for this employee" },
        { status: 404 }
      );
    }

    const totalDuration = Math.floor(
      (now.getTime() - latestAttendance.checkInTime.getTime()) / 1000
    );

    const updatedAttendance = await prisma.attendance.update({
      where: { id: latestAttendance.id },
      data: {
        checkOutTime: now,
        totalDuration,
        status: "checked_out",
      },
    });

    return NextResponse.json({
      message: `Check-out successful for user ${employeeId}`,
      totalDuration,
      attendance: updatedAttendance,
    });
  } catch (error) {
    console.error("Check-out error:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
