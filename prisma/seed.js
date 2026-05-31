import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  try {
    const passwordAdmin = await bcrypt.hash("admin123", 10);
    const passwordHr = await bcrypt.hash("hr123", 10);
    const passwordManager = await bcrypt.hash("manager123", 10);
    const passwordEmp = await bcrypt.hash("emp123", 10);

    const hrDepartment = await prisma.department.upsert({
      where: { name: "HR" },
      update: {},
      create: { name: "HR" },
    });

    const itDepartment = await prisma.department.upsert({
      where: { name: "IT" },
      update: {},
      create: { name: "IT" },
    });

    await prisma.user.upsert({
      where: { email: "admin1@example.com" },
      update: {
        password: passwordAdmin,
        status: "APPROVED",
      },
      create: {
        email: "admin1@example.com",
        password: passwordAdmin,
        role: "ADMIN",
        status: "APPROVED",
        profile: {
          create: {
            firstName: "Admin",
            lastName: "User",
            jobTitle: "Administrator",
            salary: 0,
            hireDate: new Date(),
            department: { connect: { id: hrDepartment.id } },
          },
        },
      },
    });

    await prisma.user.upsert({
      where: { email: "hr1@example.com" },
      update: {
        password: passwordHr,
        status: "APPROVED",
      },
      create: {
        email: "hr1@example.com",
        password: passwordHr,
        role: "HR",
        status: "APPROVED",
        profile: {
          create: {
            firstName: "HR",
            lastName: "Manager",
            jobTitle: "HR Manager",
            salary: 75000,
            hireDate: new Date(),
            department: { connect: { id: hrDepartment.id } },
          },
        },
      },
    });
    // Manager User
    const managerUser = await prisma.user.upsert({
      where: { email: "manager1@example.com" },
      update: {
        password: passwordManager,
        status: "APPROVED",
      },
      create: {
        email: "manager1@example.com",
        password: passwordManager,
        role: "MANAGER",
        status: "APPROVED",
        profile: {
          create: {
            firstName: "Jane",
            lastName: "Smith",
            jobTitle: "Team Manager",
            salary: 90000,
            hireDate: new Date(),
            department: { connect: { id: itDepartment.id } },
          },
        },
      },
    });

    await prisma.user.upsert({
      where: { email: "employee1@example.com" },
      update: {
        password: passwordEmp,
        status: "APPROVED",
        managerId: managerUser.id,
      },
      create: {
        email: "employee1@example.com",
        password: passwordEmp,
        role: "EMPLOYEE",
        status: "APPROVED",
        managerId: managerUser.id,
        profile: {
          create: {
            firstName: "John",
            lastName: "Doe",
            jobTitle: "Software Engineer",
            salary: 60000,
            hireDate: new Date(),
            department: { connect: { id: itDepartment.id } },
          },
        },
      },
    });

    console.log("Seeding finished successfully.");
  } catch (e) {
    if (e.code === "P2002") {
      console.error(" Error: A user with this email already exists.");
    } else {
      console.error(" Seeding error:", e);
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
