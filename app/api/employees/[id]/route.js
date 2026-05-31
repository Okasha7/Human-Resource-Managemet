import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request, { params }) {
  try {
    const user = await checkAuth(request);
    const { id } = params;
    const body = await request.json();

    if (user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json(
        { error: "Forbidden: Only HR/Admin can update employee details" },
        { status: 403 }
      );
    }

    const { user: userData, profile: profileData, managerId } = body;

    let departmentId = null;
    if (profileData.department) {
      const department = await prisma.department.upsert({
        where: { name: profileData.department },
        create: { name: profileData.department },
        update: {},
      });
      departmentId = department.id;
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        email: userData.email,
        role: userData.role,
        managerId: managerId,
        profile: {
          update: {
            firstName: profileData.firstName,
            lastName: profileData.lastName,
            jobTitle: profileData.jobTitle,
            hireDate: profileData.hireDate,
            category: profileData.category,
            gender: profileData.gender,
            salary: profileData.salary,
            department: {
              connect: departmentId ? { id: departmentId } : undefined,
            },
          },
        },
      },
      include: {
        profile: {
          include: { department: true },
        },
      },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    console.error("Failed to update employee:", error);
    return NextResponse.json(
      { error: "Failed to update employee" },
      { status: 500 }
    );
  }
}

export async function GET(request, { params }) {
  try {
    const user = await checkAuth(request);
    const { id } = params;

    if (user.id !== id && user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json(
        { error: "Forbidden: Cannot view this profile" },
        { status: 403 }
      );
    }

    const employee = await prisma.user.findUnique({
      where: { id },
      include: {
        profile: {
          include: { department: true },
        },
      },
    });

    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const { password, ...safeEmployeeData } = employee;
    return NextResponse.json(safeEmployeeData, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch employee:", error);
    return NextResponse.json(
      { error: "Failed to fetch employee" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await checkAuth(request);
    const { id } = params;

    if (user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json(
        { error: "Forbidden: Only HR/Admin can delete employees" },
        { status: 403 }
      );
    }

    if (!id) {
      return NextResponse.json(
        { error: "Missing employee ID" },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Employee deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    if (error.message?.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }

    console.error("Failed to delete employee:", error);
    return NextResponse.json(
      { error: "Failed to delete employee" },
      { status: 500 }
    );
  }
}
