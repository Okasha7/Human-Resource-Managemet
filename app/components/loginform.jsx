"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FaEye, FaEyeSlash } from "react-icons/fa"; 

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        router.push(data.redirectUrl);
      } else {
        setError(data.error || "Login failed");
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    }
  }

  return (
    <div className="relative flex items-center justify-center min-h-screen">
  
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url('/images/homepagebg.svg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      ></div>

      <div
        className="absolute inset-0 bg-blue-800"
        style={{ mixBlendMode: "multiply", opacity: 0.9 }}
      ></div>
      
      <div className="absolute bottom-210 left-4 flex items-center text-white z-20">
        <img
          src="/images/devlogo.png" 
          alt="Company Logo"
          className="h-25 w-70 "
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="relative p-8 rounded mt-39 w-150 bg-transparent"
      >
        <h2 className="text-white text-6xl font-bold mb-7 text-center">Login</h2>
        <p className="text-white mb-6 text-3xl text-center">Login to your account.</p>

        {error && <p className="text-red-500 mb-4 text-center">{error}</p>}


        <label className="block mb-2 text-white font-bold text-lg font-sans">
          E-mail Address
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-3 mt-3 mb-4 border rounded bg-white text-black"
          />
        </label>

        <label className="block mb-2 text-white font-bold text-lg font-sans">
          Password
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full p-3 mt-3 mb-4 border rounded bg-white text-black pr-10" 
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 mt-0.5 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
            </button>
          </div>
        </label>

        <div className="flex justify-between items-center mb-6 text-white">
          <label className="flex items-center text-lg font-normal">
            <input type="checkbox" className="mr-3 ml-1 rounded" style={{ transform: 'scale(1.75,1.55)' }} />
            Remember me
          </label>
          <a href="#" className="hover:underline  items-center text-lg font-semibold ">
            Reset Password?
          </a>
        </div>

        <button
          type="submit"
          className="w-full bg-yellow-500 text-black p-3 rounded hover:bg-yellow-600 text-2xl"
        >
          Sign In
        </button>
        <div className="text-center mt-6 text-white text-lg">
          Don't have an account?{" "}
          <Link href="/signup" className="hover:underline font-semibold">
            Sign up
          </Link>
        </div>
      </form>
    </div>
  );
}