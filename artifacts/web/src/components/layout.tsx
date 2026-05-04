import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useGetCurrentUser } from "@workspace/api-client-react";
import {
  LayoutDashboard,
  Music,
  Terminal,
  Activity,
  Settings,
  MessageSquare,
  Sparkles,
  Zap,
  Disc,
  ChevronLeft,
  ChevronRight,
  Shield,
  Ticket,
  Crown,
  Headphones,
  Gift,
  Server,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useState } from "react";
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
import { useRole, type RoleTier } from "@/hooks/use-role";

const ROLE_LABELS: Record<RoleTier, string> = {
  owner: "Owner",
  dev: "Developer",
  mod: "Moderator",
  member: "Member",
};

const ROLE_COLORS: Record<RoleTier, string> = {
  owner: "text-amber-400 bg-amber-500/20 border-amber-500/30",
  dev: "text-purple-400 bg-purple-500/20 border-purple-500/30",
  mod: "text-cyan-400 bg-cyan-500/20 border-cyan-500/30",
  member: "text-slate-400 bg-white/5 border-white/10",
};

type MenuItem = {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  rgbHue: number;
  roles: RoleTier[];
};

type MenuSection = {
  title: string;
  roles: RoleTier[];
  items: MenuItem[];
};

const ALL_ROLES: RoleTier[] = ["owner", "dev", "mod", "member"];
const ELEVATED_ROLES: RoleTier[] = ["owner", "dev", "mod"];
const ADMIN_ROLES: RoleTier[] = ["owner", "dev"];
const OWNER_ONLY: RoleTier[] = ["owner"];

const MENU_SECTIONS: MenuSection[] = [
  {
    title: "HAUPTMENÜ",
    roles: ALL_ROLES,
    items: [
      {
        path: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        color: "#8b5cf6",
        rgbHue: 270,
        roles: ALL_ROLES,
      },
      {
        path: "/player",
        label: "Player",
        icon: Music,
        color: "#06b6d4",
        rgbHue: 180,
        roles: ADMIN_ROLES,
      },
      {
        path: "/commands",
        label: "Befehle",
        icon: Terminal,
        color: "#10b981",
        rgbHue: 150,
        roles: ADMIN_ROLES,
      },
    ],
  },
  {
    title: "MUSIK",
    roles: ALL_ROLES,
    items: [
      {
        path: "/last-songs",
        label: "Last Songs",
        icon: Headphones,
        color: "#f59e0b",
        rgbHue: 45,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: "GIVEAWAY",
    roles: ALL_ROLES,
    items: [
      {
        path: "/giveaway",
        label: "Giveaway",
        icon: Gift,
        color: "#ec4899",
        rgbHue: 330,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: "SERVER",
    roles: ALL_ROLES,
    items: [
      {
        path: "/status",
        label: "Server Status",
        icon: Server,
        color: "#10b981",
        rgbHue: 150,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: "MEINE ROLLEN",
    roles: ADMIN_ROLES,
    items: [
      {
        path: "/my-roles",
        label: "Meine Rollen",
        icon: Shield,
        color: "#8b5cf6",
        rgbHue: 270,
        roles: ADMIN_ROLES,
      },
    ],
  },
  {
    title: "SUPPORT",
    roles: ALL_ROLES,
    items: [
      {
        path: "/tickets",
        label: "Tickets",
        icon: Ticket,
        color: "#f59e0b",
        rgbHue: 45,
        roles: ALL_ROLES,
      },
    ],
  },
  {
    title: "VERWALTUNG",
    roles: ELEVATED_ROLES,
    items: [
      {
        path: "/logs",
        label: "Protokolle",
        icon: Activity,
        color: "#f59e0b",
        rgbHue: 30,
        roles: ELEVATED_ROLES,
      },
    ],
  },
  {
    title: "SONSTIGES",
    roles: ALL_ROLES,
    items: [
      {
        path: "/settings",
        label: "Einstellungen",
        icon: Settings,
        color: "#64748b",
        rgbHue: 0,
        roles: ALL_ROLES,
      },
    ],
  },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: auth, isLoading } = useGetCurrentUser();
  const { role } = useRole();
  const [collapsed, setCollapsed] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [activeRGB, setActiveRGB] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveRGB((prev) => (prev + 1) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isLoading && !auth?.authenticated && location !== "/login") {
      setLocation("/login");
    }
  }, [isLoading, auth, location, setLocation]);

  if (isLoading || (!auth?.authenticated && location !== "/login")) {
    return (
      <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/20 rounded-full blur-[120px] animate-pulse delay-1000" />
        </div>
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 blur-2xl opacity-60 animate-pulse" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
              <Disc className="w-8 h-8 text-white animate-spin" />
            </div>
          </div>
          <p className="text-slate-400 font-light animate-pulse">
            Wird geladen...
          </p>
        </div>
      </div>
    );
  }

  const isActive = (path: string) => location === path;

  const visibleSections = MENU_SECTIONS.filter((s) => s.roles.includes(role))
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => i.roles.includes(role)),
    }))
    .filter((s) => s.items.length > 0);

  const pageTitles: Record<string, string> = {
    "/": "Dashboard",
    "/dashboard": "Dashboard",
    "/last-songs": "Last Songs",
    "/giveaway": "Giveaway",
    "/player": "Player",
    "/commands": "Befehle",
    "/my-roles": "Meine Rollen",
    "/status": "Server Status",
    "/logs": "Protokolle",
    "/tickets": "Tickets",
    "/settings": "Einstellungen",
  };

  const RoleIcon = role === "owner" ? Crown : Shield;

  return (
    <SidebarProvider>
      <div className="relative flex min-h-screen overflow-hidden">
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-0 -left-80 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[140px] animate-pulse" />
          <div className="absolute top-1/3 -right-80 w-[600px] h-[600px] bg-cyan-600/20 rounded-full blur-[140px] animate-pulse delay-700" />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-pink-600/15 rounded-full blur-[140px] animate-pulse delay-1400" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(139,92,246,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.02)_1px,transparent_1px)] bg-[size:50px_50px]" />
        </div>

        <Sidebar
          className={cn(
            "relative border-r border-white/10 bg-gradient-to-b from-slate-950/90 to-slate-950/50 backdrop-blur-2xl transition-all duration-500 z-20",
            collapsed ? "w-20" : "w-72",
          )}
        >
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />

          <SidebarHeader
            className={cn(
              "p-6 border-b border-white/10 relative",
              collapsed && "px-3",
            )}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-cyan-500/5 to-emerald-500/5" />
            <div
              className={cn(
                "flex items-center gap-3",
                collapsed && "justify-center",
              )}
            >
              <div className="relative">
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 blur-xl opacity-60 animate-pulse" />
                <div className="relative p-2.5 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/30">
                  <MessageSquare className="w-5 h-5 text-purple-400" />
                </div>
              </div>
              {!collapsed && (
                <div className="flex-1">
                  <h1 className="text-lg font-bold bg-gradient-to-r from-purple-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent font-serif tracking-tight animate-gradient-shift">
                    Discord Web Interface
                  </h1>
                  <p className="text-xs text-slate-500 font-light flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5 text-purple-400" />
                    Control Panel • RGB Mode
                  </p>
                </div>
              )}
            </div>
          </SidebarHeader>

          <SidebarContent className="flex-1 py-4">
            {visibleSections.map((section, sectionIdx) => (
              <SidebarGroup key={sectionIdx} className="mb-6">
                {!collapsed && (
                  <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 pl-4">
                    {section.title}
                  </SidebarGroupLabel>
                )}
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-1">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(item.path);
                      const isHovered = hoveredItem === item.path;
                      const rgbHue = (activeRGB + item.rgbHue) % 360;

                      return (
                        <SidebarMenuItem key={item.path}>
                          <SidebarMenuButton asChild isActive={active}>
                            <Link
                              href={item.path}
                              className={cn(
                                "relative flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300",
                                collapsed && "justify-center px-2",
                                "group overflow-hidden",
                                active &&
                                  "bg-gradient-to-r from-purple-500/10 to-cyan-500/10 border border-purple-500/30 shadow-lg",
                              )}
                              onMouseEnter={() => setHoveredItem(item.path)}
                              onMouseLeave={() => setHoveredItem(null)}
                            >
                              <div
                                className={cn(
                                  "absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 pointer-events-none",
                                  (active || isHovered) && "opacity-100",
                                )}
                                style={{
                                  background: `radial-gradient(circle at center, hsla(${rgbHue}, 100%, 60%, 0.15), transparent 70%)`,
                                  boxShadow: `0 0 20px hsla(${rgbHue}, 100%, 60%, 0.3)`,
                                }}
                              />

                              {active && !collapsed && (
                                <div
                                  className="absolute left-0 w-1 h-6 rounded-r-full"
                                  style={{
                                    background: `linear-gradient(180deg, hsl(${rgbHue}, 100%, 60%), hsl(${rgbHue + 60}, 100%, 60%))`,
                                  }}
                                />
                              )}

                              <div
                                className={cn(
                                  "relative transition-all duration-300",
                                  (active || isHovered) && "scale-110",
                                )}
                              >
                                <span
                                  className="relative w-5 h-5 block transition-all duration-300"
                                  style={
                                    active || isHovered
                                      ? {
                                          background: `linear-gradient(135deg, hsl(${rgbHue}, 100%, 60%), hsl(${rgbHue + 60}, 100%, 60%))`,
                                          backgroundClip: "text",
                                          WebkitBackgroundClip: "text",
                                        }
                                      : undefined
                                  }
                                >
                                  <Icon
                                    className={cn(
                                      "w-5 h-5",
                                      active || isHovered
                                        ? "text-transparent"
                                        : "text-slate-400",
                                    )}
                                  />
                                </span>
                              </div>

                              {!collapsed && (
                                <span
                                  className={cn(
                                    "text-sm font-medium transition-all duration-300",
                                    active || isHovered
                                      ? "text-transparent bg-clip-text"
                                      : "text-slate-300",
                                  )}
                                  style={
                                    active || isHovered
                                      ? {
                                          backgroundImage: `linear-gradient(135deg, hsl(${rgbHue}, 100%, 60%), hsl(${rgbHue + 60}, 100%, 60%))`,
                                          backgroundClip: "text",
                                          WebkitBackgroundClip: "text",
                                        }
                                      : undefined
                                  }
                                >
                                  {item.label}
                                </span>
                              )}

                              {collapsed && (
                                <div className="absolute left-full ml-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 border border-purple-500/30 shadow-lg shadow-purple-500/20">
                                  <span
                                    className="bg-clip-text text-transparent"
                                    style={{
                                      backgroundImage: `linear-gradient(135deg, hsl(${rgbHue}, 100%, 60%), hsl(${rgbHue + 60}, 100%, 60%))`,
                                      backgroundClip: "text",
                                    }}
                                  >
                                    {item.label}
                                  </span>
                                </div>
                              )}
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>

          <SidebarFooter className="p-4 border-t border-white/10">
            <div
              className={cn(
                "relative group",
                collapsed
                  ? "flex justify-center"
                  : "flex flex-col gap-2 bg-white/5 rounded-xl p-3 hover:bg-white/10 transition-all duration-300",
              )}
            >
              <div
                className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at center, rgba(139, 92, 246, 0.15), transparent 70%)`,
                }}
              />
              <div
                className={cn(
                  "flex items-center gap-3",
                  collapsed && "justify-center",
                )}
              >
                <Avatar
                  className={cn(
                    "relative w-9 h-9 border-2 transition-all duration-300 group-hover:scale-105",
                    collapsed
                      ? "border-purple-500"
                      : "border-purple-500/50 group-hover:border-purple-500",
                  )}
                >
                  <AvatarImage src={auth?.user?.avatarUrl || ""} />
                  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-cyan-500 text-white">
                    {auth?.user?.username?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                {!collapsed && (
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-sm font-medium text-white truncate">
                      {auth?.user?.username}
                    </span>
                    <span className="text-xs text-slate-400 truncate">
                      {auth?.user?.globalName || "Discord User"}
                    </span>
                  </div>
                )}

                {collapsed && (
                  <div className="absolute left-full ml-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 border border-purple-500/30 shadow-lg shadow-purple-500/20">
                    <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                      {auth?.user?.username}
                    </span>
                  </div>
                )}
              </div>

              {!collapsed && (
                <Badge
                  className={cn(
                    "self-start text-xs font-semibold border",
                    ROLE_COLORS[role],
                  )}
                >
                  <RoleIcon className="w-3 h-3 mr-1" />
                  {ROLE_LABELS[role]}
                </Badge>
              )}
            </div>
          </SidebarFooter>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="absolute -right-3 top-20 p-1.5 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 transition-all duration-300 shadow-lg shadow-purple-500/30 z-30 hover:scale-110"
          >
            {collapsed ? (
              <ChevronRight className="w-3 h-3 text-white" />
            ) : (
              <ChevronLeft className="w-3 h-3 text-white" />
            )}
          </button>
        </Sidebar>

        <SidebarInset className="relative bg-transparent z-10">
          <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/50 backdrop-blur-xl">
            <div className="flex items-center text-sm">
              <span className="text-slate-400 font-light">Start</span>
              <span className="mx-2 text-slate-600">&gt;</span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400 font-medium capitalize">
                {pageTitles[location] ?? "Dashboard"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 backdrop-blur-sm border border-white/10">
                <div className="relative">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <div className="absolute inset-0 w-2 h-2 rounded-full bg-emerald-400 animate-ping opacity-75" />
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  System Online
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 backdrop-blur-sm border border-white/10">
                <Sparkles className="w-3 h-3 text-purple-400" />
                <span className="text-xs bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent font-mono font-semibold">
                  RGB Mode Active
                </span>
              </div>
            </div>
          </header>

          <main className="p-6">{children}</main>
        </SidebarInset>
      </div>

      <style>{`
        @keyframes gradient-shift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient-shift {
          background-size: 200% auto;
          animation: gradient-shift 3s linear infinite;
        }
      `}</style>
    </SidebarProvider>
  );
}
