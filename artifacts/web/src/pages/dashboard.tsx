import { useGetCurrentUser, useGetStatsSummary, useGetPlaybackHistory, useGetTopGuilds, useGetTopTracks } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Server, Activity, Music, Clock, PlayCircle } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Dashboard() {
  const { data: auth } = useGetCurrentUser();
  const { data: stats } = useGetStatsSummary();
  const { data: history } = useGetPlaybackHistory({});
  const { data: topGuilds } = useGetTopGuilds();
  const { data: topTracks } = useGetTopTracks({});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Willkommen, {auth?.user?.username}!</h1>
        <p className="text-muted-foreground mt-2">Hier siehst du, was auf allen verbundenen Servern passiert.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Server insgesamt</CardTitle>
            <div className="p-2 bg-blue-500/10 rounded-full">
              <Server className="h-4 w-4 text-blue-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalGuilds || 0}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktive Sprachverbindungen</CardTitle>
            <div className="p-2 bg-green-500/10 rounded-full">
              <Activity className="h-4 w-4 text-green-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeVoiceConnections || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Abgespielte Songs</CardTitle>
            <div className="p-2 bg-orange-500/10 rounded-full">
              <Music className="h-4 w-4 text-orange-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalSongsPlayed || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Hörstunden</CardTitle>
            <div className="p-2 bg-purple-500/10 rounded-full">
              <Clock className="h-4 w-4 text-purple-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalListeningHours || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Wiedergabeverlauf</CardTitle>
            <CardDescription>Abgespielte Songs der letzten 7 Tage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history?.points || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }}
                    itemStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Top-Server</CardTitle>
            <CardDescription>Server mit den meisten Wiedergabeanfragen</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topGuilds?.guilds || []} layout="vertical" margin={{ top: 0, right: 0, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis dataKey="guildName" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={100} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderColor: "hsl(var(--border))" }}
                    cursor={{ fill: "hsl(var(--muted))" }}
                  />
                  <Bar dataKey="playCount" fill="hsl(var(--chart-4))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card">
        <CardHeader>
          <CardTitle>Top-Tracks</CardTitle>
          <CardDescription>Am häufigsten angefragte Songs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topTracks?.tracks?.map((track, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="font-bold text-muted-foreground w-6 text-center">{i + 1}</div>
                {track.thumbnail ? (
                  <img src={track.thumbnail} alt={track.title} className="w-12 h-12 rounded object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded bg-muted flex items-center justify-center">
                    <Music className="w-6 h-6 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{track.title}</p>
                </div>
                <div className="text-sm text-muted-foreground whitespace-nowrap flex items-center gap-1">
                  <PlayCircle className="w-4 h-4" />
                  {track.playCount} Wiedergaben
                </div>
              </div>
            ))}
            {(!topTracks?.tracks || topTracks.tracks.length === 0) && (
              <div className="text-center py-6 text-muted-foreground">
                Noch keine Tracks abgespielt.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
