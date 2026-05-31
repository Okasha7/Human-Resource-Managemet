import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request, { params }) {
  try {
    const user = await checkAuth(request);
    const { id } = params;
    const { action } = await request.json();

    const leaveId = isNaN(Number(id)) ? String(id) : Number(id);

    const leave = await prisma.leave.findUnique({
      where: { id: leaveId },
      include: {
        employee: {
          select: {
            id: true,
            managerId: true,
            role: true,
            profile: { select: { departmentId: true } },
          },
        },
      },
    });

    if (!leave) {
      return NextResponse.json(
        { error: `Leave request with ID ${id} not found.` },
        { status: 404 }
      );
    }

    console.log("=== DEBUG LEAVE APPROVAL ===");
    console.log("User role:", user.role);
    console.log("Action:", action);
    console.log("Leave status before:", leave.status);

    let updatedStatus = leave.status;

    if (action === "reject") {
      // Admin, HR, Manager can reject
      if (["ADMIN", "HR", "MANAGER"].includes(user.role)) {
        updatedStatus = "REJECTED";
      } else {
        return NextResponse.json(
          { error: `Role ${user.role} not allowed to reject.` },
          { status: 403 }
        );
      }
    } else if (action === "approve") {
      // Admin or HR can approve any leave
      if (["ADMIN", "HR"].includes(user.role)) {
        updatedStatus = "APPROVED";
      }
      // Manager can approve only if pending manager approval and they are manager
      else if (
        user.role === "MANAGER" &&
        leave.status === "PENDING_MANAGER_APPROVAL"
      ) {
        if (leave.employee.managerId !== user.id) {
          return NextResponse.json(
            { error: "You are not the manager for this employee." },
            { status: 403 }
          );
        }
        updatedStatus = "PENDING_HR_APPROVAL";
      } else {
        return NextResponse.json(
          {
            error: `Role ${user.role} not authorized to approve leave at status ${leave.status}.`,
          },
          { status: 403 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "Invalid action. Must be approve or reject." },
        { status: 400 }
      );
    }

    const updatedLeave = await prisma.leave.update({
      where: { id: leaveId },
      data: { status: updatedStatus },
    });

    console.log("Leave updated:", updatedLeave);

    return NextResponse.json(updatedLeave, { status: 200 });
  } catch (error) {
    console.error("Failed to update leave request:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update leave request" },
      { status: 500 }
    );
  }
}
