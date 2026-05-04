import { useState, useEffect, useRef } from "react";
import {
  Mic,
  Clock,
  Hash,
  Search,
  Volume2,
  VolumeX,
  Loader2,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useVoiceStream } from "@/hooks/useVoiceStream";
import { useQuery } from "@tanstack/react-query";

interface VoiceRecording {
  id: string;
  channelId: string;
  channelName: string;
  userId: string;
  username: string;
  userAvatar?: string;
  transcript: string;
  timestamp: string;
  duration?: number;
}

export function RealTimeVoiceRecordings() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChannel, setSelectedChannel] = useState<string>("all");
  const [autoScroll, setAutoScroll] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { recordings: liveRecordings, isConnected } = useVoiceStream();

  const { data: historyRecordings = [] } = useQuery<VoiceRecording[]>({
    queryKey: ["voice-recordings-history", selectedChannel],
    queryFn: async () => {
      const url =
        selectedChannel !== "all"
          ? `/api/voice/recordings?channel=${selectedChannel}&limit=100`
          : "/api/voice/recordings?limit=100";
      const res = await fetch(url);
      return res.json();
    },
  });

  // Kombiniere Live und History
  const allRecordings = [...liveRecordings, ...historyRecordings];
  const uniqueRecordings = Array.from(
    new Map(allRecordings.map((r) => [r.id, r])).values(),
  ).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  const channels = [...new Set(uniqueRecordings.map((r) => r.channelId))];

  const filteredRecordings = uniqueRecordings.filter(
    (recording) =>
      (searchTerm === "" ||
        recording.transcript.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recording.username.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (selectedChannel === "all" || recording.channelId === selectedChannel),
  );

  // Auto-scroll bei neuen Nachrichten
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [liveRecordings, autoScroll]);

  return (
    <div className="space-y-6">
      {/* Header mit Status */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Voice Transkriptionen
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Echtzeit-Transkriptionen aus Voice-Channels
          </p>
        </div>
        <div className="flex gap-2">
          <Badge
            className={
              isConnected
                ? "bg-green-500/20 text-green-400"
                : "bg-red-500/20 text-red-400"
            }
          >
            {isConnected ? (
              <Wifi className="w-3 h-3 mr-1" />
            ) : (
              <WifiOff className="w-3 h-3 mr-1" />
            )}
            {isConnected ? "Live Verbunden" : "Verbindung getrennt"}
          </Badge>
          <Badge
            variant="outline"
            className="bg-purple-500/20 text-purple-400 border-purple-500/30"
          >
            <Mic className="w-3 h-3 mr-1 animate-pulse" />
            Aufnahme Aktiv
          </Badge>
        </div>
      </div>

      {/* Connection Info */}
      {!isConnected && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 text-yellow-400 text-sm">
          <Loader2 className="w-4 h-4 inline mr-2 animate-spin" />
          Verbinde zu Live-Stream... Aktuelle Aufnahmen werden angezeigt.
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Suchen nach Text oder Benutzer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 bg-white/5 border-white/10 text-white placeholder:text-slate-400"
          />
        </div>
        <select
          value={selectedChannel}
          onChange={(e) => setSelectedChannel(e.target.value)}
          className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm"
        >
          <option value="all">Alle Channels ({channels.length})</option>
          {channels.map((channelId) => {
            const channel = uniqueRecordings.find(
              (r) => r.channelId === channelId,
            );
            return channel ? (
              <option key={channelId} value={channelId}>
                #{channel.channelName}
              </option>
            ) : null;
          })}
        </select>
        <button
          onClick={() => setAutoScroll(!autoScroll)}
          className={`px-3 py-2 rounded-lg transition-colors ${
            autoScroll
              ? "bg-purple-500/20 text-purple-400"
              : "bg-white/5 text-slate-400"
          }`}
        >
          {autoScroll ? "Auto-Scroll An" : "Auto-Scroll Aus"}
        </button>
      </div>

      {/* Live Recordings */}
      <ScrollArea className="h-[600px] rounded-lg" ref={scrollRef}>
        <div className="space-y-3">
          {filteredRecordings.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Mic className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Keine Voice-Aufnahmen vorhanden</p>
              <p className="text-sm mt-1">
                Sobald jemand in einem Voice-Channel spricht, werden hier
                Transkriptionen angezeigt.
              </p>
            </div>
          ) : (
            filteredRecordings.map((recording, index) => (
              <VoiceMessageCard
                key={recording.id}
                recording={recording}
                isNew={index < liveRecordings.length}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function VoiceMessageCard({
  recording,
  isNew,
}: {
  recording: VoiceRecording;
  isNew?: boolean;
}) {
  const time = new Date(recording.timestamp).toLocaleTimeString("de-DE");
  const date = new Date(recording.timestamp).toLocaleDateString("de-DE");
  const isToday = date === new Date().toLocaleDateString("de-DE");

  return (
    <Card
      className={`
      bg-white/5 border-white/10 hover:bg-white/10 transition-all duration-300
      ${isNew ? "animate-in slide-in-from-top-2 fade-in duration-300 border-purple-500/50" : ""}
    `}
    >
      <CardContent className="p-4">
        <div className="flex gap-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={recording.userAvatar} />
            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-cyan-500">
              {recording.username?.[0]?.toUpperCase() || "?"}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="font-medium text-white">
                {recording.username || "Unbekannt"}
              </span>
              <Badge
                variant="outline"
                className="text-xs bg-purple-500/10 text-purple-400"
              >
                <Hash className="w-3 h-3 mr-1" />
                {recording.channelName}
              </Badge>
              <div className="flex items-center gap-1 text-xs text-slate-400">
                <Clock className="w-3 h-3" />
                {time}
              </div>
              {!isToday && <div className="text-xs text-slate-500">{date}</div>}
              {recording.duration && (
                <Badge
                  variant="outline"
                  className="text-xs bg-blue-500/10 text-blue-400"
                >
                  {recording.duration}s
                </Badge>
              )}
              {isNew && (
                <Badge className="text-xs bg-green-500/20 text-green-400 animate-pulse">
                  Neu
                </Badge>
              )}
            </div>
            <p className="text-slate-200 leading-relaxed">
              <Volume2 className="w-3 h-3 inline mr-1 text-purple-400" />"
              {recording.transcript}"
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
