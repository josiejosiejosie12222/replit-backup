import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { LayoutDashboard, Music, Terminal, Activity, Settings, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarProvider,
  SidebarInset,
} from "@/components/ui/sidebar";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: auth, isLoading } = useGetCurrentUser();

  useEffect(() => {
    if (!isLoading && !auth?.authenticated && location !== "/login") {
      setLocation("/login");
    }
  }, [isLoading, auth, location, setLocation]);

  if (isLoading || (!auth?.authenticated && location !== "/login")) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Wird geladen...</div>;
  }

  const isActive = (path: string) => location === path;

  return (
    <SidebarProvider>
      <Sidebar className="border-r border-border/50 bg-sidebar">
        <SidebarHeader className="p-6">
          <div className="flex items-center gap-2">
            <div className="bg-primary rounded-md p-1.5">
              <MessageSquare className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg tracking-tight">Discord Web Interface</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground tracking-wider mb-2">HAUPTMENÜ</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/dashboard")}>
                    <Link href="/dashboard" className="flex items-center gap-3">
                      <LayoutDashboard className="w-4 h-4" />
                      <span>Dashboard</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/player")}>
                    <Link href="/player" className="flex items-center gap-3">
                      <Music className="w-4 h-4" />
                      <span>Player</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/commands")}>
                    <Link href="/commands" className="flex items-center gap-3">
                      <Terminal className="w-4 h-4" />
                      <span>Befehle</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup className="mt-6">
            <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground tracking-wider mb-2">SONSTIGES</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/logs")}>
                    <Link href="/logs" className="flex items-center gap-3">
                      <Activity className="w-4 h-4" />
                      <span>Protokolle</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={isActive("/settings")}>
                    <Link href="/settings" className="flex items-center gap-3">
                      <Settings className="w-4 h-4" />
                      <span>Einstellungen</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="p-4">
          <div className="flex items-center gap-3 bg-muted/50 rounded-lg p-3">
            <Avatar className="w-9 h-9 border border-border">
              <AvatarImage src={auth?.user?.avatarUrl || ""} />
              <AvatarFallback>{auth?.user?.username?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-sm font-medium truncate">{auth?.user?.username}</span>
              <span className="text-xs text-muted-foreground truncate">{auth?.user?.globalName}</span>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="bg-background">
        <header className="h-16 flex items-center justify-between px-6 border-b border-border/50 sticky top-0 bg-background/95 backdrop-blur z-10">
          <div className="flex items-center text-sm text-muted-foreground">
            <span>Start</span>
            <span className="mx-2">&gt;</span>
            <span className="text-foreground capitalize">{
              {
                "/": "Dashboard",
                "/dashboard": "Dashboard",
                "/player": "Player",
                "/commands": "Befehle",
                "/logs": "Protokolle",
                "/settings": "Einstellungen",
              }[location] ?? "Dashboard"
            }</span>
          </div>
          <div className="flex items-center gap-4">
            {/* Top right stuff if needed */}
          </div>
        </header>
        <main className="p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
