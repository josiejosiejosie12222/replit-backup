import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Mic,
  Clock,
  User,
  Hash,
  Search,
  Calendar,
  Loader2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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

// Demo-Daten für die Anzeige (später durch API ersetzen)
const DEMO_RECORDINGS: VoiceRecording[] = [
  {
    id: "1",
    channelId: "voice-1",
    channelName: "General Voice",
    userId: "user1",
    username: "MaxMustermann",
    userAvatar: "",
    transcript:
      "Hey, hat jemand den neuen Patch gesehen? Die Änderungen sind ja der Wahnsinn!",
    timestamp: new Date().toISOString(),
    duration: 4,
  },
  {
    id: "2",
    channelId: "voice-1",
    channelName: "General Voice",
    userId: "user2",
    username: "AnnaBeispiel",
    userAvatar: "",
    transcript:
      "Ja, total! Besonders die neuen Features im Musik-Bot sind super.",
    timestamp: new Date(Date.now() - 30000).toISOString(),
    duration: 5,
  },
  {
    id: "3",
    channelId: "voice-2",
    channelName: "Gaming Channel",
    userId: "user3",
    username: "GamerPro",
    userAvatar: "",
    transcript:
      "Können wir bitte noch eine Runde machen? Das war grad voll spannend!",
    timestamp: new Date(Date.now() - 120000).toISOString(),
    duration: 3,
  },
];

export function VoiceRecordings() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChannel, setSelectedChannel] = useState<string>("all");
  const [channels, setChannels] = useState<string[]>([]);

  // TODO: Später durch echte API ersetzen
  const { data: recordings = DEMO_RECORDINGS, isLoading } = useQuery<
    VoiceRecording[]
  >({
    queryKey: ["voice-recordings", selectedChannel],
    queryFn: async () => {
      // Simuliere API-Aufruf
      await new Promise((resolve) => setTimeout(resolve, 500));
      return DEMO_RECORDINGS;
    },
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (recordings) {
      const uniqueChannels = [...new Set(recordings.map((r) => r.channelId))];
      setChannels(uniqueChannels);
    }
  }, [recordings]);

  const filteredRecordings = recordings?.filter(
    (recording) =>
      (searchTerm === "" ||
        recording.transcript.toLowerCase().includes(searchTerm.toLowerCase()) ||
        recording.username.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (selectedChannel === "all" || recording.channelId === selectedChannel),
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Voice Transkriptionen
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Live-Transkriptionen aus allen Voice-Channels
          </p>
        </div>
        <Badge
          variant="outline"
          className="bg-green-500/10 text-green-400 border-green-500/30"
        >
          <Mic className="w-3 h-3 mr-1" />
          Live Recording Active
        </Badge>
      </div>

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
          <option value="all">Alle Channels</option>
          {channels.map((channel) => (
            <option key={channel} value={channel}>
              #
              {recordings?.find((r) => r.channelId === channel)?.channelName ||
                channel}
            </option>
          ))}
        </select>
      </div>

      {/* Recordings List */}
      <Tabs defaultValue="live" className="w-full">
        <TabsList className="bg-white/5 border border-white/10">
          <TabsTrigger
            value="live"
            className="data-[state=active]:bg-purple-500/20"
          >
            Live Feed
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="data-[state=active]:bg-purple-500/20"
          >
            Verlauf
          </TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="mt-4">
          <ScrollArea className="h-[600px] rounded-lg">
            <div className="space-y-3">
              {filteredRecordings
                ?.slice()
                .reverse()
                .map((recording) => (
                  <VoiceMessageCard key={recording.id} recording={recording} />
                ))}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <ScrollArea className="h-[600px] rounded-lg">
            <div className="space-y-3">
              {filteredRecordings
                ?.slice()
                .reverse()
                .map((recording) => (
                  <VoiceMessageCard key={recording.id} recording={recording} />
                ))}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function VoiceMessageCard({ recording }: { recording: VoiceRecording }) {
  const time = new Date(recording.timestamp).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const date = new Date(recording.timestamp).toLocaleDateString("de-DE");

  return (
    <Card className="bg-white/5 border-white/10 hover:bg-white/10 transition-all duration-300">
      <CardContent className="p-4">
        <div className="flex gap-3">
          <Avatar className="w-10 h-10">
            <AvatarImage src={recording.userAvatar} />
            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-cyan-500">
              {recording.username[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="font-medium text-white">
                {recording.username}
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
              <div className="flex items-center gap-1 text-xs text-slate-400">
                <Calendar className="w-3 h-3" />
                {date}
              </div>
            </div>
            <p className="text-slate-200 leading-relaxed">
              "{recording.transcript}"
            </p>
            {recording.duration && (
              <div className="mt-2 text-xs text-slate-400">
                Dauer: {recording.duration}s
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
