
import { NextResponse } from 'next/server';
import { checkAuth } from '@/lib/auth';
import { prisma } from "@/lib/prisma";

export async function GET(request) {
  try {
    const user = await checkAuth(request);

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    let salarySlip;
    try {
      salarySlip = await prisma.payroll.findUnique({
        where: { userId: user.id },
        include: {
          user: {
            select: {
              email: true,
              profile: {
                include: {
                  department: true,
                },
              },
            },
          },
        },
      });
    } catch (err) {
      if (err.code === 'P2021') {
        return NextResponse.json({ error: 'Payroll not set up yet.' }, { status: 404 });
      }
      throw err;
    }

    if (!salarySlip) {
      return NextResponse.json({ error: 'No salary slip found for this user.' }, { status: 404 });
    }

    return NextResponse.json(salarySlip, { status: 200 });
  } catch (error) {
    if (error.message.includes('Unauthorized')) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    console.error('Failed to fetch salary slip:', error);
    return NextResponse.json({ error: 'Failed to fetch salary slip' }, { status: 500 });
  }
}