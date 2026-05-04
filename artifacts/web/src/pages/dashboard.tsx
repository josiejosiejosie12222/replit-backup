import {
  useGetCurrentUser,
  useGetStatsSummary,
  useGetPlaybackHistory,
  useGetTopGuilds,
  useGetTopTracks,
} from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Server,
  Activity,
  Music,
  Clock,
  PlayCircle,
  TrendingUp,
  Users,
  Headphones,
  Award,
  CalendarDays,
  Sparkles,
} from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";

export default function Dashboard() {
  const { data: auth } = useGetCurrentUser();
  const { data: stats } = useGetStatsSummary();
  const { data: history } = useGetPlaybackHistory({});
  const { data: topGuilds } = useGetTopGuilds();
  const { data: topTracks } = useGetTopTracks({});

  // Definiere Theme-Farben für Charts
  const chartColors = {
    primary: "#8b5cf6",
    secondary: "#06b6d4",
    accent: "#f59e0b",
    gradient: "url(#lineGradient)",
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 font-sans antialiased">
      {/* Hintergrund-Effekte */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-500/10 via-transparent to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-grid-white/[0.02] pointer-events-none" />

      <div className="relative z-10 space-y-8 p-8">
        {/* Header mit Begrüßung */}
        <div className="space-y-3 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 backdrop-blur-sm">
              <Sparkles className="w-6 h-6 text-purple-400" />
            </div>
            <h1 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-white via-purple-200 to-cyan-200 bg-clip-text text-transparent font-serif">
              Willkommen zurück, {auth?.user?.username}
            </h1>
          </div>
          <p className="text-slate-400 text-lg pl-11 font-light tracking-wide">
            • Echtzeit-Analysen
          </p>
        </div>

        {/* Kennzahlen Grid - Highend Stats Cards */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <Card className="group relative overflow-hidden bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-400 font-mono">
                Aktive Communities
              </CardTitle>
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500/20 to-purple-600/20 group-hover:scale-110 transition-transform duration-300">
                <Server className="h-4 w-4 text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white tracking-tight font-mono">
                {stats?.totalGuilds?.toLocaleString() || 0}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-light">
                angeschlossene Server
              </p>
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl hover:shadow-emerald-500/10 transition-all duration-500 hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-400 font-mono">
                Live-Verbindungen
              </CardTitle>
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 group-hover:scale-110 transition-transform duration-300">
                <Activity className="h-4 w-4 text-emerald-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white tracking-tight font-mono">
                {stats?.activeVoiceConnections?.toLocaleString() || 0}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-light">
                aktive Sprachkanäle
              </p>
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl hover:shadow-orange-500/10 transition-all duration-500 hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-400 font-mono">
                Musik-Streams
              </CardTitle>
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-orange-500/20 to-amber-500/20 group-hover:scale-110 transition-transform duration-300">
                <Music className="h-4 w-4 text-orange-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white tracking-tight font-mono">
                {stats?.totalSongsPlayed?.toLocaleString() || 0}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-light">
                erfolgreiche Wiedergaben
              </p>
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl hover:shadow-cyan-500/10 transition-all duration-500 hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-slate-400 font-mono">
                Konsumierte Stunden
              </CardTitle>
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 group-hover:scale-110 transition-transform duration-300">
                <Clock className="h-4 w-4 text-cyan-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white tracking-tight font-mono">
                {stats?.totalListeningHours?.toLocaleString() || 0}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-light">
                akkumulierte Spielzeit
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Diagramme Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white text-xl flex items-center gap-2 font-semibold tracking-tight">
                    <TrendingUp className="w-5 h-5 text-purple-400" />
                    Aktivitätstrend
                  </CardTitle>
                  <CardDescription className="text-slate-400 font-light">
                    Wiedergabe-Volumen der letzten 7 Tage
                  </CardDescription>
                </div>
                <CalendarDays className="w-4 h-4 text-slate-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history?.points || []}>
                    <defs>
                      <linearGradient
                        id="lineGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor="#8b5cf6"
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor="#8b5cf6"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.05)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      stroke="#64748b"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tick={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      stroke="#64748b"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `${value}`}
                      tick={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 11,
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(15, 23, 42, 0.95)",
                        borderColor: "rgba(139, 92, 246, 0.3)",
                        borderRadius: "8px",
                        backdropFilter: "blur(8px)",
                        color: "white",
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "12px",
                        padding: "8px 12px",
                      }}
                      itemStyle={{
                        color: "#a78bfa",
                        fontFamily: "'JetBrains Mono', monospace",
                      }}
                      labelStyle={{
                        fontFamily: "'Inter', sans-serif",
                        fontWeight: 500,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#8b5cf6"
                      strokeWidth={2.5}
                      fill="url(#lineGradient)"
                      dot={{ fill: "#a78bfa", strokeWidth: 2, r: 4 }}
                      activeDot={{ r: 6, fill: "#c4b5fd" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white text-xl flex items-center gap-2 font-semibold tracking-tight">
                    <Users className="w-5 h-5 text-cyan-400" />
                    Community-Ranking
                  </CardTitle>
                  <CardDescription className="text-slate-400 font-light">
                    Server mit der höchsten Nachfrage
                  </CardDescription>
                </div>
                <Award className="w-4 h-4 text-amber-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topGuilds?.guilds || []}
                    layout="vertical"
                    margin={{ top: 0, right: 10, left: 20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.05)"
                      horizontal={false}
                    />
                    <XAxis
                      type="number"
                      stroke="#64748b"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tick={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      dataKey="guildName"
                      type="category"
                      stroke="#64748b"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      width={110}
                      tick={{
                        fontFamily: "'Inter', sans-serif",
                        fontSize: 12,
                        fontWeight: 500,
                      }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(15, 23, 42, 0.95)",
                        borderColor: "rgba(6, 182, 212, 0.3)",
                        borderRadius: "8px",
                        backdropFilter: "blur(8px)",
                        fontFamily: "'Inter', sans-serif",
                        fontSize: "12px",
                      }}
                      cursor={{ fill: "rgba(255,255,255,0.03)" }}
                    />
                    <Bar
                      dataKey="playCount"
                      fill="#06b6d4"
                      radius={[0, 8, 8, 0]}
                      background={{
                        fill: "rgba(255,255,255,0.03)",
                        radius: [0, 8, 8, 0],
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
