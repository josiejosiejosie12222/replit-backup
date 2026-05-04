import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Server,
  Activity,
  Database,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Cpu,
  HardDrive,
  RefreshCw,
  Key,
  Shield,
} from "lucide-react";

interface ServiceStatus {
  name: string;
  status: "online" | "offline" | "degraded";
  latency: number;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

interface SystemMetrics {
  cpu: number;
  memory: number;
  uptime: number;
}

export default function Status() {
  const [services, setServices] = useState<ServiceStatus[]>([
    {
      name: "API Server",
      status: "online",
      latency: 0,
      icon: Server,
      description: "Haupt-API Server",
    },
    {
      name: "Login System",
      status: "online",
      latency: 0,
      icon: Key,
      description: "Authentifizierung & Session Management",
    },
    {
      name: "Discord Backend",
      status: "online",
      latency: 0,
      icon: Shield,
      description: "Discord API Integration",
    },
  ]);

  const [metrics, setMetrics] = useState<SystemMetrics>({
    cpu: 0,
    memory: 0,
    uptime: 0,
  });

  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // API Server Check
  const checkAPI = async () => {
    const startTime = performance.now();
    try {
      const response = await fetch("/api/healthz");
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok) {
        setServices((prev) =>
          prev.map((service) =>
            service.name === "API Server"
              ? { ...service, status: "online", latency }
              : service,
          ),
        );
      } else {
        setServices((prev) =>
          prev.map((service) =>
            service.name === "API Server"
              ? { ...service, status: "offline", latency: 0 }
              : service,
          ),
        );
      }
    } catch (err) {
      setServices((prev) =>
        prev.map((service) =>
          service.name === "API Server"
            ? { ...service, status: "offline", latency: 0 }
            : service,
        ),
      );
    }
  };

  // Login System Check
  const checkLoginSystem = async () => {
    const startTime = performance.now();
    try {
      const response = await fetch("/api/auth/me");
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok || response.status === 401) {
        setServices((prev) =>
          prev.map((service) =>
            service.name === "Login System"
              ? { ...service, status: "online", latency }
              : service,
          ),
        );
      } else {
        setServices((prev) =>
          prev.map((service) =>
            service.name === "Login System"
              ? { ...service, status: "degraded", latency }
              : service,
          ),
        );
      }
    } catch (err) {
      setServices((prev) =>
        prev.map((service) =>
          service.name === "Login System"
            ? { ...service, status: "offline", latency: 0 }
            : service,
        ),
      );
    }
  };

  // Discord Backend Check
  const checkDiscordBackend = async () => {
    const startTime = performance.now();
    try {
      const response = await fetch("/api/discord/status");
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok) {
        const data = await response.json();
        setServices((prev) =>
          prev.map((service) =>
            service.name === "Discord Backend"
              ? {
                  ...service,
                  status: data.status === "online" ? "online" : "degraded",
                  latency,
                }
              : service,
          ),
        );
      } else {
        setServices((prev) =>
          prev.map((service) =>
            service.name === "Discord Backend"
              ? { ...service, status: "degraded", latency }
              : service,
          ),
        );
      }
    } catch (err) {
      setServices((prev) =>
        prev.map((service) =>
          service.name === "Discord Backend"
            ? { ...service, status: "offline", latency: 0 }
            : service,
        ),
      );
    }
  };

  // System Metriken
  const fetchSystemMetrics = async () => {
    try {
      const response = await fetch("/api/metrics");
      if (response.ok) {
        const data = await response.json();
        setMetrics({
          cpu: data.cpu || 0,
          memory: data.memory || 0,
          uptime: data.uptime || 0,
        });
      }
    } catch (err) {
      console.error("Failed to fetch metrics:", err);
    }
  };

  // Alle Services aktualisieren
  const refreshAllServices = async () => {
    setIsRefreshing(true);
    setError(null);

    try {
      await Promise.all([
        checkAPI(),
        checkLoginSystem(),
        checkDiscordBackend(),
        fetchSystemMetrics(),
      ]);
      setLastUpdated(new Date());
    } catch (err) {
      setError("Fehler beim Aktualisieren der Statusdaten");
      console.error(err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Initialer Load und Interval
  useEffect(() => {
    refreshAllServices();

    const interval = setInterval(refreshAllServices, 5000);

    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "online":
        return <CheckCircle className="w-5 h-5 text-emerald-400" />;
      case "offline":
        return <XCircle className="w-5 h-5 text-red-400" />;
      case "degraded":
        return <AlertCircle className="w-5 h-5 text-amber-400" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "online":
        return (
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-1.5" />
            Online
          </Badge>
        );
      case "offline":
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            Offline
          </Badge>
        );
      case "degraded":
        return (
          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
            Eingeschränkt
          </Badge>
        );
      default:
        return null;
    }
  };

  const formatUptime = (hours: number) => {
    const days = Math.floor(hours / 24);
    const remainingHours = Math.floor(hours % 24);
    const minutes = Math.floor((hours % 1) * 60);

    if (days > 0) {
      return `${days}d ${remainingHours}h ${minutes}m`;
    }
    if (remainingHours > 0) {
      return `${remainingHours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20">
            <Activity className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent font-serif">
            Server Status
          </h1>
          <Badge
            variant="outline"
            className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
          >
            <span className="animate-pulse mr-1">●</span> Live
          </Badge>
        </div>
        <p className="text-slate-400 font-light ml-11">
          Echtzeit-Status aller Systeme (Live-Checks alle 5 Sekunden)
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
          {error}
        </div>
      )}

      {/* System Metriken */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500 to-teal-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <Cpu className="w-5 h-5 text-emerald-400" />
              <span className="text-2xl font-bold text-white">
                {metrics.cpu}%
              </span>
            </div>
            <p className="text-sm text-slate-400">CPU Auslastung</p>
            <div className="mt-3 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
                style={{ width: `${metrics.cpu}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-blue-500 to-cyan-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <HardDrive className="w-5 h-5 text-blue-400" />
              <span className="text-2xl font-bold text-white">
                {metrics.memory}%
              </span>
            </div>
            <p className="text-sm text-slate-400">RAM Auslastung</p>
            <div className="mt-3 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-500"
                style={{ width: `${metrics.memory}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 to-pink-500" />
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <Clock className="w-5 h-5 text-purple-400" />
              <span className="text-2xl font-bold text-white">
                {formatUptime(metrics.uptime)}
              </span>
            </div>
            <p className="text-sm text-slate-400">Betriebsdauer</p>
          </CardContent>
        </Card>
      </div>

      {/* Services Status */}
      <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 animate-gradient-shift" />
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-white text-xl flex items-center gap-2">
                <Database className="w-5 h-5 text-emerald-400" />
                System Status
              </CardTitle>
              <CardDescription className="text-slate-400">
                Aktueller Status aller verbundenen Dienste
              </CardDescription>
            </div>
            <button
              onClick={refreshAllServices}
              disabled={isRefreshing}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-all duration-300 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 text-slate-400 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {services.map((service, index) => {
              const Icon = service.icon;
              const StatusIcon = getStatusIcon(service.status);

              return (
                <div
                  key={index}
                  className={`flex items-center justify-between p-4 rounded-xl transition-all duration-300 border ${
                    service.status === "degraded"
                      ? "bg-amber-500/5 border-amber-500/20 hover:bg-amber-500/10"
                      : service.status === "offline"
                        ? "bg-red-500/5 border-red-500/20 hover:bg-red-500/10"
                        : "bg-white/5 border-white/0 hover:bg-white/10 hover:border-white/10"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-gradient-to-br from-white/10 to-white/5">
                      <Icon className="w-5 h-5 text-slate-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-base font-semibold text-white">
                          {service.name}
                        </p>
                        {StatusIcon}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {service.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-mono text-slate-300">
                        {service.latency > 0 ? `${service.latency}ms` : "—"}
                      </p>
                      <p className="text-xs text-slate-500">Latenz</p>
                    </div>
                    {getStatusBadge(service.status)}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="mt-6 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 backdrop-blur-xl border-emerald-500/30">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <div className="absolute inset-0 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </div>
            <p className="text-sm text-slate-300">
              Alle Systeme werden in Echtzeit überwacht • Letzte Aktualisierung:{" "}
              {lastUpdated.toLocaleTimeString("de-DE")}
            </p>
          </div>
        </CardContent>
      </Card>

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
