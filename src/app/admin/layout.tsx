import AppSidebar from "@/components/AppSidebar";
import Navbar from "@/components/Navbar";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { SidebarProvider } from "@/components/ui/sidebar";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  // Redirect to login if not authenticated
  if (!token) {
    redirect("/admin-login");
  }

  const defaultOpen = cookieStore.get("sidebar_state")?.value === "true";

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SidebarProvider defaultOpen={defaultOpen}>
        <div className="flex h-screen bg-background font-sans antialiased">
          <AppSidebar />
          <div className="flex-1 flex flex-col min-h-0">
            <Navbar />
            <main className="flex-1  p-6 w-full">
  {children}
</main>

          </div>
        </div>
      </SidebarProvider>
    </ThemeProvider>
  );
}