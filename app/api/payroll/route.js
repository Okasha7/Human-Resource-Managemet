import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  try {
    const user = await checkAuth(request);

    if (user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    let payrollData;
    try {
      payrollData = await prisma.user.findMany({
        where: {
          role: "EMPLOYEE",
        },
        select: {
          id: true,
          email: true,
          status: true,
          profile: {
            select: {
              firstName: true,
              lastName: true,
              jobTitle: true,
              department: {
                select: {
                  name: true,
                },
              },
            },
          },
          payroll: true,
        },
        orderBy: {
          createdAt: "asc",
        },
      });
    } catch (err) {
      if (err.code === "P2021") {
        payrollData = await prisma.user.findMany({
          where: { role: "EMPLOYEE" },
          select: {
            id: true,
            email: true,
            status: true,
            profile: {
              select: {
                firstName: true,
                lastName: true,
                jobTitle: true,
                department: { select: { name: true } },
              },
            },
          },
          orderBy: { createdAt: "asc" },
        });
      } else {
        throw err;
      }
    }

    return NextResponse.json(payrollData, { status: 200 });
  } catch (error) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Failed to fetch payroll data:", error);
    return NextResponse.json(
      { error: "Failed to fetch payroll data" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const user = await checkAuth(request);
    const {
      userId,
      basicSalary,
      hra,
      medical,
      conveyance,
      providentFund,
      incomeTax,
      paymentPeriod,
    } = await request.json();

    if (user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const totalEarnings = basicSalary + hra + medical + conveyance;
    const totalDeductions = providentFund + incomeTax;
    const netSalary = totalEarnings - totalDeductions;

    const newPayroll = await prisma.payroll.create({
      data: {
        userId,
        basicSalary,
        hra,
        medical,
        conveyance,
        providentFund,
        incomeTax,
        paymentPeriod,
        totalEarnings,
        totalDeductions,
        netSalary,
        status: "PENDING",
      },
    });

    return NextResponse.json(newPayroll, { status: 201 });
  } catch (error) {
    if (error.code === "P2002" && error.meta.target.includes("userId")) {
      return NextResponse.json(
        { error: "A payroll record for this user already exists." },
        { status: 409 }
      );
    }
    console.error("Failed to create payroll record:", error);
    return NextResponse.json(
      { error: "Failed to create payroll record" },
      { status: 500 }
    );
  }
}
