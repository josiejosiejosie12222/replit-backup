import { useGetTopTracks } from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Music,
  PlayCircle,
  Headphones,
  Sparkles,
  TrendingUp,
  CalendarRange,
} from "lucide-react";

export default function LastSongs() {
  const { data: topTracks } = useGetTopTracks({});

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 font-sans antialiased">
      {/* Hintergrund-Effekte */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-500/10 via-transparent to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-grid-white/[0.02] pointer-events-none" />

      <div className="relative z-10 space-y-8 p-8">
        {/* Header mit Titel */}
        <div className="space-y-3 border-b border-white/10 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 backdrop-blur-sm">
              <Headphones className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-white via-amber-200 to-orange-200 bg-clip-text text-transparent font-serif">
              Last Songs
            </h1>
          </div>
          <p className="text-slate-400 text-lg pl-11 font-light tracking-wide flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400" />• Die beliebtesten
            Tracks im aktuellen Zeitraum
          </p>
        </div>

        {/* Top Tracks - Premium Card */}
        <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-white text-xl flex items-center gap-2 font-semibold tracking-tight">
                  <Headphones className="w-5 h-5 text-amber-400" />
                  Trending Tracks
                </CardTitle>
                <CardDescription className="text-slate-400 font-light">
                  Die beliebtesten Songs im aktuellen Zeitraum
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-semibold tracking-wide font-mono">
                  Live-Chart
                </div>
                <div className="px-3 py-1 rounded-full bg-purple-500/10 text-purple-400 text-xs font-semibold tracking-wide font-mono flex items-center gap-1">
                  <CalendarRange className="w-3 h-3" />
                  Aktuelle Woche
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topTracks?.tracks?.map((track, i) => (
                <div
                  key={i}
                  className="group flex items-center gap-4 p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all duration-300 border border-white/0 hover:border-white/10"
                >
                  <div className="font-bold text-2xl text-slate-600 w-10 text-center group-hover:text-amber-400 transition-colors font-mono tabular-nums">
                    #{i + 1}
                  </div>
                  {track.thumbnail ? (
                    <img
                      src={track.thumbnail}
                      alt={track.title}
                      className="w-14 h-14 rounded-lg object-cover shadow-lg ring-1 ring-white/10 group-hover:ring-amber-500/50 transition-all"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center">
                      <Music className="w-7 h-7 text-slate-500" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-base font-semibold text-white truncate group-hover:text-amber-300 transition-colors font-medium tracking-tight">
                      {track.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 font-light">
                      Track-Stream
                    </p>
                  </div>
                  <div className="text-sm text-slate-400 whitespace-nowrap flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 group-hover:bg-amber-500/10 transition-all">
                    <PlayCircle className="w-4 h-4 text-amber-400" />
                    <span className="font-mono tabular-nums font-semibold">
                      {track.playCount.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500 font-light">
                      Wiedergaben
                    </span>
                  </div>
                </div>
              ))}
              {(!topTracks?.tracks || topTracks.tracks.length === 0) && (
                <div className="text-center py-12">
                  <Music className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 font-medium">
                    Noch keine Track-Daten verfügbar
                  </p>
                  <p className="text-xs text-slate-500 mt-1 font-light">
                    Die Wiedergaben werden hier angezeigt, sobald Musik
                    gestreamt wird
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Zusätzliche Info-Karte */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-400" />
                <CardTitle className="text-white text-sm font-semibold tracking-tight">
                  Wöchentlicher Trend
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-slate-400 text-sm font-light leading-relaxed">
                Die Tracks werden basierend auf den meistgespielten Songs der
                letzten 7 Tage berechnet. Das Ranking aktualisiert sich täglich
                um Mitternacht.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-cyan-400" />
                <CardTitle className="text-white text-sm font-semibold tracking-tight">
                  Globale Statistiken
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-slate-400 text-sm font-light leading-relaxed">
                Die Liste zeigt die beliebtesten Songs aus allen angeschlossenen
                Servern. Exklusive Wiedergaben werden nicht berücksichtigt.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl">
            <CardHeader>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <CardTitle className="text-white text-sm font-semibold tracking-tight">
                  Realtime-Updates
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-slate-400 text-sm font-light leading-relaxed">
                Die Chart-Daten werden in Echtzeit aktualisiert. Jede neue
                Wiedergabe kann das Ranking beeinflussen.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
