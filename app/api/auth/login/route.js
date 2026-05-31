// app/api/auth/login/route.js

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req) {
  try {
    const { email, password } = await req.json();

    console.log(email, password);
    
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    // const user = await prisma.user.findUnique({ 
    //   where: { email },
    //   include: {
    //     profile: true
    //   }
    // });

    const user = await prisma.user.findFirst({   
      where: { email },
      include: {
        profile: true
      }
    });

    console.log(user);

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    try {
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
      }
    } catch (bcryptError) {
      console.error("Bcrypt compare failed:", bcryptError);
      return NextResponse.json({ error: "Password comparison failed" }, { status: 500 });
    }

    if (user.status === "DECLINED") {
      return NextResponse.json(
        { error: "Your account has been declined by an administrator." },
        { status: 403 }
      );
    }
    
    if (user.status === "PENDING_APPROVAL") {
      return NextResponse.json(
        { error: "Your account is pending approval. Please wait for an administrator to review it." },
        { status: 403 }
      );
    }
    
    try {
      const token = jwt.sign(
        { 
          id: user.id, 
          email: user.email,
          role: user.role, 
          status: user.status 
        },
        process.env.JWT_SECRET,
        { expiresIn: "6h" }
      );

      const roleRedirects = {
        ADMIN: "/dashboard/admin",
        EMPLOYEE: "/dashboard/employee", 
        HR: "/dashboard/hr",
        MANAGER: "/dashboard/manager"
      };

      const redirectUrl = roleRedirects[user.role] || "/dashboard";

      const response = NextResponse.json({ 
        redirectUrl,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.profile?.firstName,
          lastName: user.profile?.lastName
        }
      }, { status: 200 });

      response.cookies.set("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 6 * 60 * 60, 
      });

      return response;
    } catch (jwtError) {
      console.error("JWT signing failed:", jwtError);
      return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
    }
  } catch (err) {
    console.error("Login route failed:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}