import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  try {
    const user = await checkAuth(request);

    const employee = await prisma.user.findUnique({
      where: { id: user.id },
      include: {
        profile: { include: { department: true } },
      },
    });

    if (!employee) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const { password, ...safeData } = employee;
    return NextResponse.json(safeData, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch employee profile:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const user = await checkAuth(request);
    const body = await request.json();
    const { profile: profileData } = body;

    const allowedUpdates = {
      firstName: profileData.firstName,
      lastName: profileData.lastName,
      jobTitle: profileData.jobTitle,
      phoneNumber: profileData.phoneNumber,
      address: profileData.address,
      pastExperience: profileData.pastExperience,
    };

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        profile: {
          update: allowedUpdates,
        },
      },
      include: {
        profile: { include: { department: true } },
      },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    console.error("Failed to update employee profile:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
