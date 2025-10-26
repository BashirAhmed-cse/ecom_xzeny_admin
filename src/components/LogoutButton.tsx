// components/LogoutButton.tsx
"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const handleLogout = async () => {
    try {
      const res = await fetch(`${API_URL}/api/users/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (res.ok) {
        // Clear client-side storage
        localStorage.removeItem("user");
        
        // Redirect to login page
        router.push("/admin-login");
        router.refresh(); // Refresh to trigger middleware
      }
    } catch (error) {
      console.error("Logout error:", error);
      // Fallback: clear client-side and redirect anyway
      localStorage.removeItem("user");
      router.push("/admin-login");
    }
  };

  return (
    <button 
      onClick={handleLogout}
      className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
    >
      Logout
    </button>
  );
}