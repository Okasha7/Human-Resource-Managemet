import { NextResponse } from 'next/server';
import { checkAuth } from '@/lib/auth';
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET(request) {
  try {
    const user = await checkAuth(request);

    if (user.role !== 'ADMIN' && user.role !== 'HR' && user.role !== 'MANAGER') {
      return NextResponse.json({ error: 'Forbidden: You do not have permission to view this resource.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const roleFilter = searchParams.get('role');

    let employees;

    if (roleFilter === 'MANAGER') {
      employees = await prisma.user.findMany({
        where: {
          role: 'MANAGER'
        },
        select: {
          id: true,
          email: true,
          profile: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
      });
    } else {
      employees = await prisma.user.findMany({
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
              department: { select: { name: true } },
              hireDate: true,
              category: true,
              gender: true,
            },
          },
        },
      });
    }

    const formattedEmployees = employees.map(emp => ({
      ...emp,
      profile: emp.profile ? {
        ...emp.profile,
        hireDate: emp.profile.hireDate ? new Date(emp.profile.hireDate).toISOString().split('T')[0] : null,
      } : null,
    }));

    return NextResponse.json(formattedEmployees, { status: 200 });

  } catch (error) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error('Failed to fetch employees:', error);
    return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await checkAuth(request);

    if (user.role !== 'ADMIN' && user.role !== 'HR') {
      return NextResponse.json({ error: 'Forbidden: Only HR/Admin can add new employees' }, { status: 403 });
    }

    const { user: userData, profile: profileData, managerId } = await request.json();
    const { email, password, role } = userData;
    const { firstName, lastName, ...restOfProfileData } = profileData;

    if (role === 'EMPLOYEE' && !managerId) {
      return NextResponse.json({ error: 'Manager must be assigned for new employees.' }, { status: 400 });
    }
    
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const department = await prisma.department.findFirst({
        where: { name: restOfProfileData.department },
    });

    if (!department) {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 });
    }

    const newEmployee = await prisma.user.create({
      data: {
        email: email,
        password: hashedPassword,
        role: role || "EMPLOYEE",
        status: "APPROVED",
        managerId: managerId,
        profile: {
          create: {
            firstName: firstName || "",
            lastName: lastName || "",
            jobTitle: restOfProfileData.jobTitle,
            salary: restOfProfileData.salary ?? 0,
            hireDate: restOfProfileData.hireDate ? new Date(restOfProfileData.hireDate) : new Date(),
            phoneNumber: restOfProfileData.phoneNumber ?? null,
            address: restOfProfileData.address ?? null,
            gender: restOfProfileData.gender,
            category: restOfProfileData.category,
            department: { connect: { id: department.id } },
          },
        },
      },
      include: { profile: true },
    });

    return NextResponse.json(newEmployee, { status: 201 });
  } catch (error) {
    if (error.message.includes('Unauthorized')) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error('Failed to create employee:', error);
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 });
  }
}