import { useQuery } from "@tanstack/react-query";
import { Mic, MicOff, Users, Activity, Clock, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface VoiceChannel {
  id: string;
  name: string;
  isRecording: boolean;
  activeSpeakers: number;
  totalMembers: number;
  lastActivity: string;
  recordingDuration?: number;
}

// Demo-Daten
const DEMO_CHANNELS: VoiceChannel[] = [
  {
    id: "1",
    name: "General Voice",
    isRecording: true,
    activeSpeakers: 3,
    totalMembers: 8,
    lastActivity: new Date().toISOString(),
    recordingDuration: 1245,
  },
  {
    id: "2",
    name: "Gaming Channel",
    isRecording: true,
    activeSpeakers: 2,
    totalMembers: 5,
    lastActivity: new Date(Date.now() - 60000).toISOString(),
    recordingDuration: 3600,
  },
  {
    id: "3",
    name: "Music Lounge",
    isRecording: false,
    activeSpeakers: 0,
    totalMembers: 12,
    lastActivity: new Date(Date.now() - 3600000).toISOString(),
    recordingDuration: 0,
  },
];

export function VoiceChannelOverview() {
  const { data: channels = DEMO_CHANNELS, isLoading } = useQuery<
    VoiceChannel[]
  >({
    queryKey: ["voice-channels"],
    queryFn: async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return DEMO_CHANNELS;
    },
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
          Voice Channel Übersicht
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Status und Aktivität aller Voice-Channels
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {channels?.map((channel) => (
          <VoiceChannelCard key={channel.id} channel={channel} />
        ))}
      </div>
    </div>
  );
}

function VoiceChannelCard({ channel }: { channel: VoiceChannel }) {
  const activityPercent =
    channel.totalMembers > 0
      ? (channel.activeSpeakers / channel.totalMembers) * 100
      : 0;

  const formatDuration = (seconds?: number) => {
    if (!seconds || seconds === 0) return "Inaktiv";
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    if (hours > 0) return `${hours}h ${minutes % 60}min`;
    return `${minutes} min`;
  };

  return (
    <Card className="bg-white/5 border-white/10 hover:bg-white/10 transition-all duration-300">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg font-semibold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-400" />
            {channel.name}
          </CardTitle>
          <Badge
            className={
              channel.isRecording
                ? "bg-red-500/20 text-red-400"
                : "bg-slate-500/20 text-slate-400"
            }
          >
            {channel.isRecording ? (
              <>
                <Mic className="w-3 h-3 mr-1 animate-pulse" />
                Recording
              </>
            ) : (
              <>
                <MicOff className="w-3 h-3 mr-1" />
                Idle
              </>
            )}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Aktive Sprecher</span>
            <span className="text-white font-medium">
              {channel.activeSpeakers} / {channel.totalMembers}
            </span>
          </div>
          <Progress value={activityPercent} className="h-2" />

          <div className="flex justify-between text-sm">
            <span className="text-slate-400 flex items-center gap-1">
              <Activity className="w-3 h-3" />
              Letzte Aktivität
            </span>
            <span className="text-slate-300">
              {new Date(channel.lastActivity).toLocaleTimeString("de-DE")}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Aufnahmedauer
            </span>
            <span className="text-slate-300">
              {formatDuration(channel.recordingDuration)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
