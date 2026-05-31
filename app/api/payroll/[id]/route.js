import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request, { params }) {
  try {
    const user = await checkAuth(request);
    const { id } = params;
    const {
      status,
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

    const updateData = {};
    if (typeof status === "string") updateData.status = status;
    if (typeof basicSalary === "number") updateData.basicSalary = basicSalary;
    if (typeof hra === "number") updateData.hra = hra;
    if (typeof medical === "number") updateData.medical = medical;
    if (typeof conveyance === "number") updateData.conveyance = conveyance;
    if (typeof providentFund === "number")
      updateData.providentFund = providentFund;
    if (typeof incomeTax === "number") updateData.incomeTax = incomeTax;
    if (typeof paymentPeriod === "string")
      updateData.paymentPeriod = paymentPeriod;

    const shouldRecalculate = [
      "basicSalary",
      "hra",
      "medical",
      "conveyance",
      "providentFund",
      "incomeTax",
    ].some((k) => Object.prototype.hasOwnProperty.call(updateData, k));

    if (shouldRecalculate) {
      const current = await prisma.payroll.findUnique({ where: { id } });
      const finalBasic = Object.prototype.hasOwnProperty.call(
        updateData,
        "basicSalary"
      )
        ? updateData.basicSalary
        : current.basicSalary;
      const finalHra = Object.prototype.hasOwnProperty.call(updateData, "hra")
        ? updateData.hra
        : current.hra;
      const finalMedical = Object.prototype.hasOwnProperty.call(
        updateData,
        "medical"
      )
        ? updateData.medical
        : current.medical;
      const finalConveyance = Object.prototype.hasOwnProperty.call(
        updateData,
        "conveyance"
      )
        ? updateData.conveyance
        : current.conveyance;
      const finalPf = Object.prototype.hasOwnProperty.call(
        updateData,
        "providentFund"
      )
        ? updateData.providentFund
        : current.providentFund;
      const finalTax = Object.prototype.hasOwnProperty.call(
        updateData,
        "incomeTax"
      )
        ? updateData.incomeTax
        : current.incomeTax;

      const totalEarnings =
        finalBasic + finalHra + finalMedical + finalConveyance;
      const totalDeductions = finalPf + finalTax;
      const netSalary = totalEarnings - totalDeductions;
      updateData.totalEarnings = totalEarnings;
      updateData.totalDeductions = totalDeductions;
      updateData.netSalary = netSalary;
    }

    const updatedPayroll = await prisma.payroll.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updatedPayroll, { status: 200 });
  } catch (error) {
    if (error.message.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Failed to update payroll status:", error);
    return NextResponse.json(
      { error: "Failed to update payroll status" },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await checkAuth(request);
    const { id } = params;

    if (user.role !== "ADMIN" && user.role !== "HR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.payroll.delete({ where: { id } });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    if (error.message?.includes("Unauthorized")) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error("Failed to delete payroll:", error);
    return NextResponse.json(
      { error: "Failed to delete payroll" },
      { status: 500 }
    );
  }
}
