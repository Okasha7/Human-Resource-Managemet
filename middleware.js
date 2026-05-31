import { NextResponse } from "next/server";
import * as jose from "jose";


const publicRoutes = ["/", "/login", "/signup"];
const protectedRoutes = ["/dashboard"];


export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  const isPublicPath = publicRoutes.includes(pathname);
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));


  if (token && isPublicPath) {
    try {
      const userRole = await verifyTokenAndGetRole(token);
      return NextResponse.redirect(new URL(`/dashboard/${userRole}`, request.url));
    } catch (error) {

      const response = NextResponse.next();
      response.cookies.delete("token");
      return response;
    }
  }


  if (!token && isProtectedRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }


  if (token && isProtectedRoute) {
    try {
      const userRole = await verifyTokenAndGetRole(token);
      const authorizedPath = `/dashboard/${userRole}`;
      
      if (!pathname.startsWith(authorizedPath)) {
        return NextResponse.redirect(new URL(authorizedPath, request.url));
      }
    } catch (error) {

      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.delete("token");
      return response;
    }
  }
  
  return NextResponse.next();
}

async function verifyTokenAndGetRole(token) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET);
  const { payload } = await jose.jwtVerify(token, secret);
  return payload.role.toLowerCase();
}