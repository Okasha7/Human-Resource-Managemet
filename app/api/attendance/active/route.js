import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";

export async function GET(req) {
  const token = req.cookies.get("token")?.value;

  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let currentUser;
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const decoded = jwt.verify(token, secret);
    currentUser = { id: decoded.id, role: decoded.role };
  } catch (error) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let attendanceQuery = {
    where: {
      status: "checked_in",
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          managerId: true,
          profile: {
            select: {
              firstName: true,
              lastName: true,
              jobTitle: true,
            },
          },
        },
      },
    },
  };

  if (currentUser.role === "ADMIN" || currentUser.role === "HR") {
  } else if (currentUser.role === "MANAGER") {
    attendanceQuery.where.user = { managerId: currentUser.id };
  } else {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  try {
    const activeAttendance = await prisma.attendance.findMany(attendanceQuery);
    return NextResponse.json(activeAttendance);
  } catch (error) {
    console.error("Get active attendance error:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
