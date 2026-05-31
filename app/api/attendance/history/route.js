import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkAuth } from "@/lib/auth"; // Assuming checkAuth returns the session user

export async function GET(req) {
  try {
    const sessionUser = await checkAuth(req);

    // 1. Get query parameters from the request URL
    const { searchParams } = new URL(req.url);
    const targetUserId = searchParams.get("userId");
    
    let whereCondition = {};
    
    // Logic for filtering records
    if (targetUserId) {
      // Scenario A: Client is requesting records for a specific user (targetUserId)
      
      // Authorization Check: 
      // Only an ADMIN or the TARGET USER can view these records.
      if (sessionUser.role !== "ADMIN" && sessionUser.id !== targetUserId) {
        return NextResponse.json(
          { message: "Unauthorized: You can only view your own records." },
          { status: 401 }
        );
      }
      
      // Set the filter to fetch only the requested user's records
      whereCondition = { userId: targetUserId };
      
    } else {
      // Scenario B: No userId provided. Assume ADMIN is requesting ALL records.
      
      // Authorization Check:
      if (sessionUser.role !== "ADMIN") {
        return NextResponse.json(
          { message: "Unauthorized: A user ID must be provided to view individual records." },
          { status: 401 }
        );
      }
      // If ADMIN, whereCondition remains {} (no filter)
    }

    // 2. Fetch records using the determined filter
    const attendanceRecords = await prisma.attendance.findMany({
      where: whereCondition, // Use the dynamically set condition
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
      orderBy: {
        checkInTime: "desc",
      },
    });

    return NextResponse.json(attendanceRecords);
    
  } catch (error) {
    if (error.message.startsWith("Unauthorized")) {
      return NextResponse.json({ message: error.message }, { status: 401 });
    }
    console.error("Failed to fetch attendance records:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}