import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";

export async function checkAuth(request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;

  if (!token) {
    throw new Error("Unauthorized: No token provided");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },

      select: {
        id: true,
        email: true,
        role: true,
        status: true,
      },
    });

    if (!user) {
      throw new Error("Unauthorized: User not found");
    }

    if (user.status === "DECLINED") {
      throw new Error("Unauthorized: Your account has been declined.");
    }

    if (user.status !== "APPROVED") {
      throw new Error("Unauthorized: Your account is pending approval.");
    }

    return user;
  } catch (err) {
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      throw new Error("Unauthorized: Invalid or expired token");
    }
    console.error("Authentication error:", err);
    throw new Error("Internal Server Error");
  }
}
