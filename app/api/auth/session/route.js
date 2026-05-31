import { NextResponse } from 'next/server';
import { checkAuth } from '@/lib/auth';

export async function GET(req) {
  try {
    // Use your existing checkAuth function to get the user
    const user = await checkAuth(req);

    // If authentication succeeds, return the user data
    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        // Include other user properties you need
      },
    });
  } catch (error) {
    if (error.message.startsWith("Unauthorized")) {
      return NextResponse.json({ message: error.message }, { status: 401 });
    }
    console.error('Session error:', error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}