"use client";

import { LogOut, Moon, Settings, Sun, User } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import { useTheme } from "next-themes";
import { SidebarTrigger } from "./ui/sidebar";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const Navbar = () => {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const [user, setUser] = useState({ first_name: '', email: '', role: '' });
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Safely get user data from localStorage on component mount
  useEffect(() => {
    const loadUserData = () => {
      try {
        const userData = localStorage.getItem("user");
        if (userData) {
          const parsedUser = JSON.parse(userData);
          setUser(parsedUser);
          console.log('User data loaded:', parsedUser);
        }
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };

    loadUserData();

    // Listen for storage changes (in case user data is updated elsewhere)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "user") {
        loadUserData();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const clearAllClientData = () => {
    // Clear all possible cookie paths
    const paths = ['/', '/admin', '/admin-login'];
    const domains = [window.location.hostname, `.${window.location.hostname}`];
    
    paths.forEach(path => {
      domains.forEach(domain => {
        document.cookie = `auth_token=; path=${path}; domain=${domain}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
      });
      // Also without domain
      document.cookie = `auth_token=; path=${path}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    });

    // Clear all storage
    localStorage.removeItem("user");
    localStorage.clear();
    sessionStorage.clear();

    // Clear IndexedDB if you're using it
    if (window.indexedDB) {
      window.indexedDB.databases?.().then(databases => {
        databases.forEach(db => {
          if (db.name) {
            window.indexedDB.deleteDatabase(db.name);
          }
        });
      });
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    
    setIsLoggingOut(true);
    
    try {
      console.log('🔄 Starting logout process...');
      
      const res = await fetch(`${API_URL}/api/users/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('📡 Logout response status:', res.status);
      
      if (res.ok) {
        const data = await res.json();
        console.log('✅ Backend logout successful:', data);
      } else {
        console.warn('⚠️ Backend logout failed, clearing client-side data only');
      }
    } catch (err) {
      console.error('❌ Logout API call failed:', err);
    } finally {
      // Always clear client data regardless of API response
      clearAllClientData();
      
      console.log('🔀 Redirecting to login...');
      
      // Use router.push for SPA navigation, then refresh to trigger middleware
      router.push("/admin-login");
      
      // Small delay to ensure navigation happens before refresh
      setTimeout(() => {
        window.location.reload();
      }, 100);
    }
  };

  const getInitials = () => {
    if (user.first_name) {
      return user.first_name.charAt(0).toUpperCase();
    }
    if (user.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'A';
  };

  const getUserDisplayName = () => {
    if (user.first_name) return user.first_name;
    if (user.email) return user.email.split('@')[0];
    return 'Admin User';
  };

  const getUserEmail = () => {
    return user.email || 'admin@example.com';
  };

  return (
    <nav className="p-4 flex items-center justify-between sticky top-0 bg-background z-10 border-b">
      {/* LEFT */}
      <div className="flex items-center gap-4">
        <SidebarTrigger />
        <Link href="/admin" className="font-semibold text-lg">
          Dashboard
        </Link>
      </div>

      {/* RIGHT */}
      <div className="flex items-center gap-4">
        {/* THEME MENU */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="rounded-full">
              <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setTheme("light")}>
              Light
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("dark")}>
              Dark
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setTheme("system")}>
              System
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* USER MENU */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarImage src="/admin.png" alt="Admin" />
                <AvatarFallback>
                  {getInitials()}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">
                  {getUserDisplayName()}
                </p>
                <p className="text-xs leading-none text-muted-foreground">
                  {getUserEmail()}
                </p>
                {user.role && (
                  <p className="text-xs leading-none text-muted-foreground capitalize">
                    {user.role}
                  </p>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/admin/profile" className="cursor-pointer">
                <User className="h-4 w-4 mr-2" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/admin/settings" className="cursor-pointer">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="text-red-600 focus:text-red-600 cursor-pointer focus:bg-red-50"
            >
              <LogOut className="h-4 w-4 mr-2" />
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
};

export default Navbar;