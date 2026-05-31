import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  try {
    const user = await checkAuth(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let where = {};
    if (user.role === "ADMIN" || user.role === "HR") {
      
    }
    
    else if (user.role === "MANAGER") {
      where = {
        employee: {
          managerId: user.id,
        },
      };
    }
    
    else {
      where = {
        employeeId: user.id,
      };
    }

    const leaves = await prisma.leave.findMany({
      where,
      include: {
        employee: {
          include: {
            profile: {
              include: {
                department: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    
    return NextResponse.json(
      { userRole: user.role, leaveRequests: leaves },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET] /api/leaves error:", error);
    return NextResponse.json(
      { error: "Failed to fetch leave applications", detail: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const user = await checkAuth(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.role === "ADMIN" || user.role === "HR") {
      return NextResponse.json(
        { error: "Forbidden: Only employees can submit leave requests." },
        { status: 403 }
      );
    }

    const { leaveType, startDate, endDate, reason } = await request.json();

    if (!leaveType || !startDate || !endDate || !reason) {
      return NextResponse.json(
        { error: "Missing required fields." },
        { status: 400 }
      );
    }

    const newLeave = await prisma.leave.create({
      data: {
        employeeId: user.id,
        leaveType,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason,
        status: "PENDING_MANAGER_APPROVAL",
      },
    });

    return NextResponse.json(newLeave, { status: 201 });
  } catch (error) {
    console.error("[POST] /api/leaves error:", error);
    return NextResponse.json(
      { error: "Failed to create leave application", detail: error.message },
      { status: 500 }
    );
  }
}
