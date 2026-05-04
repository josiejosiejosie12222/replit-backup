import {
  Sparkles,
  Users,
  Shield,
  Crown,
  Star,
  Zap,
  UserCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useRole, type RoleTier } from "@/hooks/use-role";
import { useState, useEffect } from "react";

const ROLE_TIER_COLORS: Record<RoleTier, string> = {
  owner: "text-amber-400 bg-amber-500/20 border-amber-500/30",
  dev: "text-purple-400 bg-purple-500/20 border-purple-500/30",
  mod: "text-cyan-400 bg-cyan-500/20 border-cyan-500/30",
  member: "text-slate-400 bg-white/5 border-white/10",
};

const ROLE_TIER_LABELS: Record<RoleTier, string> = {
  owner: "Owner",
  dev: "Developer",
  mod: "Moderator",
  member: "Member",
};

const ROLE_TIER_ICONS: Record<
  RoleTier,
  React.ComponentType<{ className?: string }>
> = {
  owner: Crown,
  dev: Star,
  mod: Shield,
  member: UserCheck,
};

const ROLE_TIER_DESCRIPTIONS: Record<RoleTier, string> = {
  owner: "Vollständiger Zugriff auf alle Funktionen des Discord Web Interface.",
  dev: "Entwickler-Zugriff mit nahezu vollständigen Berechtigungen.",
  mod: "Moderatoren-Zugriff für Server-Verwaltung und Support.",
  member: "Standard-Mitglied mit Basis-Zugriff.",
};

function hexColor(color: string | null | undefined): string {
  if (!color) return "#64748b";
  return color.startsWith("#") ? color : `#${color}`;
}

export default function MyRoles() {
  const [refreshKey, setRefreshKey] = useState(0);
  const { data: auth, isLoading, refetch } = useGetCurrentUser();

  // Fetch alle 5 Sekunden
  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
      setRefreshKey((prev) => prev + 1);
    }, 5000);

    return () => clearInterval(interval);
  }, [refetch]);

  const { role } = useRole();

  if (isLoading) {
    return (
      <div className="relative min-h-[calc(100vh-8rem)] flex items-center justify-center p-8">
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center animate-spin">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <p className="text-slate-400 font-light">Lade Rollen...</p>
        </div>
      </div>
    );
  }

  const discordRoles = auth?.discordRoles ?? [];
  const RoleTierIcon = ROLE_TIER_ICONS[role];
  const tierColor = ROLE_TIER_COLORS[role];

  return (
    <div className="relative min-h-[calc(100vh-8rem)] p-8" key={refreshKey}>
      {/* Live-Indikator */}
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-black/50 backdrop-blur-md rounded-full px-3 py-1.5 border border-green-500/30">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-xs text-green-400 font-mono">Live Sync (5s)</span>
      </div>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/20 rounded-full blur-[120px] animate-pulse delay-700" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-600/10 rounded-full blur-[100px] animate-pulse delay-1400" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20">
              <Shield className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent font-serif">
              Meine Rollen
            </h1>
            <Badge
              variant="outline"
              className="bg-green-500/10 text-green-400 border-green-500/30"
            >
              <span className="animate-pulse mr-1">●</span> Live
            </Badge>
          </div>
          <p className="text-slate-400 font-light ml-11">
            Discord-Rollen und Berechtigungsstufe auf diesem Server (Live-Sync
            alle 5 Sekunden)
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden lg:col-span-1 relative">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />
            <CardContent className="p-6 text-center">
              <div className="flex flex-col items-center gap-4">
                <Avatar className="w-24 h-24 border-2 border-purple-500/50">
                  <AvatarImage src={auth?.user?.avatarUrl ?? ""} />
                  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-cyan-500 text-3xl text-white">
                    {auth?.user?.username?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {auth?.user?.username}
                  </h2>
                  {auth?.user?.globalName && (
                    <p className="text-sm text-slate-400">
                      {auth.user.globalName}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 font-mono mt-1">
                    ID: {auth?.user?.id}
                  </p>
                </div>
                <Badge
                  className={`px-4 py-2 text-sm font-semibold border ${tierColor}`}
                >
                  <RoleTierIcon className="w-4 h-4 mr-2" />
                  {ROLE_TIER_LABELS[role]}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden lg:col-span-2 relative">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />
            <CardHeader>
              <CardTitle className="text-white text-xl flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-400" />
                Berechtigungsstufe
              </CardTitle>
              <CardDescription className="text-slate-400">
                Deine aktuelle Zugriffsstufe im Discord Web Interface
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className={`p-4 rounded-xl border ${tierColor} mb-4`}>
                <div className="flex items-center gap-3">
                  <RoleTierIcon className="w-6 h-6" />
                  <div>
                    <p className="text-base font-bold">
                      {ROLE_TIER_LABELS[role]}
                    </p>
                    <p className="text-xs opacity-75 mt-0.5">
                      {ROLE_TIER_DESCRIPTIONS[role]}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-slate-400">
                  {discordRoles.length} Discord-Rollen auf dem Server
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />
          <CardHeader>
            <CardTitle className="text-white text-xl flex items-center gap-2">
              <Users className="w-5 h-5 text-purple-400" />
              Alle Discord-Rollen
            </CardTitle>
            <CardDescription className="text-slate-400">
              Direkt aus Discord synchronisiert – Live-Aktualisierung alle 5
              Sekunden
            </CardDescription>
          </CardHeader>
          <CardContent>
            {discordRoles.length === 0 ? (
              <div className="text-center py-12">
                <Shield className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">Keine Rollen synchronisiert</p>
                <p className="text-xs text-slate-500 mt-1">
                  Stelle sicher, dass der Bot auf deinem Server aktiv ist
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {discordRoles.map((role, index) => {
                  const color = hexColor(role.color);
                  return (
                    <div
                      key={`${role.id}-${refreshKey}`}
                      className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/10 transition-all duration-300 border border-white/0 hover:border-white/10 group"
                    >
                      <div className="flex items-center gap-4">
                        <span className="text-xl font-bold text-slate-600 group-hover:text-purple-400 transition-colors w-8 text-center">
                          #{index + 1}
                        </span>
                        <div
                          className="w-1 h-8 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <div className="flex items-center gap-3">
                          <div
                            className="w-3 h-3 rounded-full animate-pulse"
                            style={{ backgroundColor: color }}
                          />
                          <div>
                            <p className="text-base font-semibold text-white">
                              {role.name}
                            </p>
                            <p className="text-xs text-slate-500 font-mono">
                              ID: {role.id}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div
                        className="px-3 py-1 rounded-full text-xs font-mono border"
                        style={{
                          borderColor: `${color}50`,
                          color,
                          backgroundColor: `${color}15`,
                        }}
                      >
                        {color}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 backdrop-blur-xl border-purple-500/30">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <p className="text-sm text-slate-300">
                Rollen werden live synchronisiert – alle 5 Sekunden automatisch
                aktualisiert. Änderungen in Discord erscheinen sofort im
                Interface.
              </p>
            </div>
          </CardContent>
        </Card>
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
    </div>
  );
}
