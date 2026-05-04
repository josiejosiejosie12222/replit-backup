import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useRole } from "@/hooks/use-role";
import {
  Send,
  Bot,
  Terminal,
  Sparkles,
  Zap,
  Music,
  Shield,
  Hash,
  Globe,
  Lock,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useGetCurrentUser } from "@workspace/api-client-react";

// Typen für Channel
type ChannelType = "text" | "voice" | "announcement" | "forum";
type Channel = {
  id: string;
  name: string;
  type: ChannelType;
  topic?: string;
  position: number;
  parent_id?: string;
};

export default function BotSendPage() {
  const { role } = useRole();
  const [, setLocation] = useLocation();
  const { data: auth } = useGetCurrentUser();
  const [command, setCommand] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedBot, setSelectedBot] = useState("discord");
  const [selectedChannel, setSelectedChannel] = useState("");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [isLoadingChannels, setIsLoadingChannels] = useState(false);
  const [guildId, setGuildId] = useState("1496903421763125299"); // Voreingestellte Server ID
  const [customChannelId, setCustomChannelId] = useState("");
  const [useCustomChannel, setUseCustomChannel] = useState(false);
  const [selectedGuildName, setSelectedGuildName] = useState("");

  // Protection: Nur Owner können diese Seite sehen
  useEffect(() => {
    if (role !== "owner") {
      setLocation("/dashboard");
    }
  }, [role, setLocation]);

  if (role !== "owner") return null;

  // Laden der Channels vom Discord Server
  const loadChannels = async (guild: string) => {
    if (!guild) {
      setResponse("❌ Bitte gib eine Server ID ein!");
      return;
    }

    setIsLoadingChannels(true);
    setResponse("📡 Lade Channels vom Server...");

    try {
      // API-Aufruf zum Laden der Channels
      const apiUrl = `/api/discord/guilds/${guild}/channels`;
      const res = await fetch(apiUrl, {
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }

      const data = await res.json();

      // Filtere nur Text-Channels und sortiere nach Position
      const textChannels = data
        .filter((channel: any) => channel.type === 0 || channel.type === 5) // 0 = GUILD_TEXT, 5 = GUILD_ANNOUNCEMENT
        .map((channel: any) => ({
          id: channel.id,
          name: channel.name,
          type: channel.type === 0 ? "text" : "announcement",
          topic: channel.topic || "",
          position: channel.position,
          parent_id: channel.parent_id,
        }))
        .sort((a: Channel, b: Channel) => a.position - b.position);

      setChannels(textChannels);

      if (textChannels.length > 0) {
        setSelectedChannel(textChannels[0].id);
        setResponse(`✅ ${textChannels.length} Channels erfolgreich geladen!`);
      } else {
        setResponse("⚠️ Keine Text-Channels auf diesem Server gefunden!");
      }
    } catch (error) {
      console.error("Fehler beim Laden der Channels:", error);
      setResponse(
        `❌ Fehler beim Laden der Channels: ${error instanceof Error ? error.message : "Unbekannter Fehler"}`,
      );
      setChannels([]);
    } finally {
      setIsLoadingChannels(false);
    }
  };

  // Automatisches Laden der Channels beim ersten Mal
  useEffect(() => {
    if (guildId) {
      loadChannels(guildId);
    }
  }, []);

  const bots = [
    { id: "discord", name: "Discord Bot", icon: Bot, color: "#5865F2" },
    { id: "music", name: "Music Bot", icon: Music, color: "#1DB954" },
    { id: "mod", name: "Moderation Bot", icon: Shield, color: "#FFB74D" },
  ];

  const getChannelIcon = (type: ChannelType) => {
    switch (type) {
      case "text":
        return <Hash className="w-4 h-4" />;
      case "announcement":
        return <Globe className="w-4 h-4" />;
      case "voice":
        return <Music className="w-4 h-4" />;
      default:
        return <Hash className="w-4 h-4" />;
    }
  };

  const getChannelTypeLabel = (type: ChannelType) => {
    switch (type) {
      case "text":
        return "Text";
      case "voice":
        return "Sprache";
      case "announcement":
        return "Ankündigung";
      case "forum":
        return "Forum";
      default:
        return "Text";
    }
  };

  // Senden einer Nachricht über den Bot
  const handleSendMessage = async () => {
    if (!command.trim()) {
      setResponse("❌ Bitte gib eine Nachricht ein!");
      return;
    }

    const targetChannelId = useCustomChannel
      ? customChannelId
      : selectedChannel;

    if (!targetChannelId) {
      setResponse(
        "❌ Bitte wähle einen Channel aus oder gib eine Channel ID ein!",
      );
      return;
    }

    setIsLoading(true);
    setResponse("📤 Sende Nachricht...");

    try {
      // API-Aufruf zum Senden der Nachricht
      const apiUrl = `/api/discord/channels/${targetChannelId}/messages`;
      const res = await fetch(apiUrl, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: command,
          bot: selectedBot, // Welcher Bot die Nachricht senden soll
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }

      const data = await res.json();

      const channelInfo = channels.find((c) => c.id === targetChannelId);
      const channelName = useCustomChannel
        ? `Custom Channel (${customChannelId})`
        : `#${channelInfo?.name || targetChannelId}`;

      setResponse(
        `
✅ Nachricht erfolgreich gesendet!

📨 Nachricht ID: ${data.id}
🤖 Bot: ${selectedBot}
📺 Channel: ${channelName}
📝 Inhalt: ${command.substring(0, 200)}${command.length > 200 ? "..." : ""}
⏱️ Zeit: ${new Date().toLocaleString()}
👑 Ausgeführt von: ${auth?.user?.username || "Owner"}

ℹ️ Die Nachricht wurde auf dem Discord Server zugestellt.
      `.trim(),
      );

      setCommand(""); // Nachricht leeren nach erfolgreichem Senden
    } catch (error) {
      console.error("Fehler beim Senden:", error);
      setResponse(
        `❌ Fehler beim Senden der Nachricht: ${error instanceof Error ? error.message : "Unbekannter Fehler"}`,
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Senden über Webhook
  const handleSendWebhook = async () => {
    if (!command.trim()) {
      setResponse("❌ Bitte gib eine Nachricht ein!");
      return;
    }

    const targetChannelId = useCustomChannel
      ? customChannelId
      : selectedChannel;

    if (!targetChannelId) {
      setResponse(
        "❌ Bitte wähle einen Channel aus oder gib eine Channel ID ein!",
      );
      return;
    }

    setIsLoading(true);
    setResponse("📤 Sende Nachricht über Webhook...");

    try {
      const apiUrl = `/api/discord/webhooks/${targetChannelId}/send`;
      const res = await fetch(apiUrl, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content: command,
          bot: selectedBot,
          username: `Webhook - ${selectedBot}`,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      }

      const channelInfo = channels.find((c) => c.id === targetChannelId);
      const channelName = useCustomChannel
        ? `Custom Channel (${customChannelId})`
        : `#${channelInfo?.name || targetChannelId}`;

      setResponse(
        `
✅ Webhook Nachricht erfolgreich gesendet!

🤖 Bot: ${selectedBot}
📺 Channel: ${channelName}
📝 Nachricht: ${command.substring(0, 200)}${command.length > 200 ? "..." : ""}
⏱️ Zeit: ${new Date().toLocaleString()}
👑 Ausgeführt von: ${auth?.user?.username || "Owner"}

ℹ️ Die Nachricht wurde als Webhook auf dem Discord Server zugestellt.
      `.trim(),
      );

      setCommand("");
    } catch (error) {
      console.error("Fehler beim Senden:", error);
      setResponse(
        `❌ Fehler beim Senden über Webhook: ${error instanceof Error ? error.message : "Unbekannter Fehler"}`,
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-500/10 via-cyan-500/10 to-emerald-500/10 p-6 border border-white/10">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-cyan-500/5 to-emerald-500/5 animate-gradient-shift" />
        <div className="relative flex items-center gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/30">
            <Bot className="w-8 h-8 text-purple-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent animate-gradient-shift">
              Bot Commander
            </h1>
            <p className="text-slate-400 mt-1">
              Sende Nachrichten an Discord Channels{" "}
              <span className="text-amber-400">(Owner only)</span>
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Linke Seite: Eingabe */}
        <div className="space-y-6">
          {/* Bot Auswahl */}
          <Card className="bg-slate-950/50 border-white/10 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />
                Bot Auswählen
              </CardTitle>
              <CardDescription className="text-slate-400">
                Wähle den Bot aus, der die Nachricht senden soll
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                {bots.map((bot) => {
                  const BotIcon = bot.icon;
                  return (
                    <button
                      key={bot.id}
                      onClick={() => setSelectedBot(bot.id)}
                      className={cn(
                        "flex-1 flex items-center justify-center gap-2 p-3 rounded-xl transition-all duration-300 border",
                        selectedBot === bot.id
                          ? "bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border-purple-500/50 shadow-lg shadow-purple-500/20"
                          : "bg-white/5 border-white/10 hover:bg-white/10",
                      )}
                    >
                      <BotIcon
                        className="w-5 h-5"
                        style={{ color: bot.color }}
                      />
                      <span className="text-white font-medium">{bot.name}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Channel Auswahl */}
          <Card className="bg-slate-950/50 border-white/10 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Hash className="w-5 h-5 text-cyan-400" />
                Channel Auswahl
              </CardTitle>
              <CardDescription className="text-slate-400">
                Server ID:{" "}
                <span className="text-purple-400">1496903421763125299</span>{" "}
                (voreingestellt)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Server/Guild ID Eingabe */}
              <div className="space-y-2">
                <Label htmlFor="guildId" className="text-slate-300">
                  Server ID (Guild)
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="guildId"
                    placeholder="z.B. 1496903421763125299"
                    value={guildId}
                    onChange={(e) => setGuildId(e.target.value)}
                    className="bg-slate-900/50 border-white/10 text-white font-mono"
                  />
                  <Button
                    onClick={() => loadChannels(guildId)}
                    disabled={!guildId || isLoadingChannels}
                    variant="outline"
                    className="border-white/10 bg-white/5 hover:bg-white/10 text-white"
                  >
                    {isLoadingChannels ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      "Channels laden"
                    )}
                  </Button>
                </div>
              </div>

              {/* Channel Auswahl Dropdown */}
              {channels.length > 0 && !useCustomChannel && (
                <div className="space-y-2">
                  <Label htmlFor="channel" className="text-slate-300">
                    Channel auswählen
                  </Label>
                  <Select
                    value={selectedChannel}
                    onValueChange={setSelectedChannel}
                  >
                    <SelectTrigger className="bg-slate-900/50 border-white/10 text-white">
                      <SelectValue placeholder="Wähle einen Channel" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-900 border-white/10 max-h-[300px]">
                      {channels.map((channel) => (
                        <SelectItem
                          key={channel.id}
                          value={channel.id}
                          className="text-white hover:bg-white/10"
                        >
                          <div className="flex items-center gap-2">
                            {getChannelIcon(channel.type)}
                            <span>#{channel.name}</span>
                            <Badge variant="outline" className="ml-2 text-xs">
                              {getChannelTypeLabel(channel.type)}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedChannel && (
                    <div className="mt-2 p-2 rounded-lg bg-white/5 text-xs text-slate-400">
                      Ausgewählter Channel:{" "}
                      <span className="text-cyan-400">
                        #{channels.find((c) => c.id === selectedChannel)?.name}
                      </span>
                      <br />
                      Channel ID:{" "}
                      <span className="font-mono text-xs">
                        {selectedChannel}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Custom Channel Toggle */}
              <div className="flex items-center justify-between pt-2">
                <Label
                  htmlFor="customChannel"
                  className="text-slate-300 flex items-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  Benutzerdefinierte Channel ID
                </Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setUseCustomChannel(!useCustomChannel);
                    if (useCustomChannel) setCustomChannelId("");
                  }}
                  className={cn(
                    "text-xs",
                    useCustomChannel ? "text-purple-400" : "text-slate-400",
                  )}
                >
                  {useCustomChannel ? "Deaktivieren" : "Aktivieren"}
                </Button>
              </div>

              {useCustomChannel && (
                <div className="space-y-2">
                  <Label htmlFor="customChannelId" className="text-slate-300">
                    Channel ID
                  </Label>
                  <Input
                    id="customChannelId"
                    placeholder="z.B. 987654321098765432"
                    value={customChannelId}
                    onChange={(e) => setCustomChannelId(e.target.value)}
                    className="bg-slate-900/50 border-white/10 text-white font-mono"
                  />
                  <p className="text-xs text-slate-500">
                    Gib die Channel ID direkt ein (Rechtsklick auf Channel, dann
                    ID kopieren)
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Nachricht Eingabe */}
          <Card className="bg-slate-950/50 border-white/10 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Terminal className="w-5 h-5 text-cyan-400" />
                Nachricht / Befehl
              </CardTitle>
              <CardDescription className="text-slate-400">
                Gib die Nachricht ein, die gesendet werden soll
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Deine Nachricht hier...\n\nBeispiel: Hallo zusammen! 👋\nOder: /play Never Gonna Give You Up"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                className="min-h-[150px] bg-slate-900/50 border-white/10 text-white font-mono resize-none focus:border-purple-500/50 focus:ring-purple-500/20"
              />
              <div className="flex gap-3">
                <Button
                  onClick={handleSendMessage}
                  disabled={
                    isLoading ||
                    !command.trim() ||
                    (!selectedChannel && !customChannelId)
                  }
                  className="flex-1 bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white shadow-lg shadow-purple-500/30"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                      Senden...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Nachricht senden
                    </>
                  )}
                </Button>
                <Button
                  onClick={handleSendWebhook}
                  disabled={
                    isLoading ||
                    !command.trim() ||
                    (!selectedChannel && !customChannelId)
                  }
                  variant="outline"
                  className="border-white/10 bg-white/5 hover:bg-white/10 text-white"
                >
                  <Sparkles className="w-4 h-4 mr-2 text-purple-400" />
                  Webhook
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Vorschläge */}
          <Card className="bg-slate-950/50 border-white/10 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-white">
                📋 Nachricht Vorschläge
              </CardTitle>
              <CardDescription className="text-slate-400">
                Klicke auf einen Vorschlag um ihn zu übernehmen
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {[
                  "Willkommen auf dem Server! 🎉",
                  "/play Never Gonna Give You Up",
                  "!help - Zeigt alle Befehle an",
                  "Server Regeln: Seid nett zueinander! 🤝",
                  "Neuer Update ist da! 📢",
                  "Vergesst nicht zu lesen! 📚",
                ].map((suggestion) => (
                  <Badge
                    key={suggestion}
                    onClick={() => setCommand(suggestion)}
                    className="cursor-pointer px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 border-white/10 font-mono transition-all hover:scale-105"
                  >
                    {suggestion.length > 30
                      ? suggestion.substring(0, 30) + "..."
                      : suggestion}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Rechte Seite: Antwort */}
        <div className="space-y-6">
          <Card className="bg-slate-950/50 border-white/10 backdrop-blur-sm h-full">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <div className="relative">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <div className="absolute inset-0 w-2 h-2 rounded-full bg-emerald-400 animate-ping opacity-75" />
                </div>
                Status & Antwort
              </CardTitle>
              <CardDescription className="text-slate-400">
                Hier siehst du den Status deiner Nachricht
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="min-h-[400px] p-4 rounded-xl bg-slate-900/30 border border-white/5 font-mono text-sm overflow-auto">
                {response ? (
                  <pre className="text-slate-300 whitespace-pre-wrap break-words">
                    {response}
                  </pre>
                ) : (
                  <div className="text-slate-500 text-center py-12">
                    <Bot className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p>Bereit zum Senden...</p>
                    <p className="text-xs mt-2">
                      1. Channels werden automatisch geladen
                      <br />
                      2. Channel auswählen
                      <br />
                      3. Nachricht eingeben
                      <br />
                      4. Senden klicken
                    </p>
                  </div>
                )}
              </div>

              {response && (
                <Button
                  onClick={() => setResponse("")}
                  variant="ghost"
                  className="mt-4 w-full text-slate-400 hover:text-white hover:bg-white/10"
                >
                  Antwort löschen
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Info Card */}
          <Card className="bg-gradient-to-r from-purple-500/5 to-cyan-500/5 border-purple-500/20">
            <CardHeader>
              <CardTitle className="text-sm text-purple-400">ℹ️ Info</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-slate-400 space-y-1">
              <p>
                • Server ID ist voreingestellt:{" "}
                <span className="font-mono text-purple-400">
                  1496903421763125299
                </span>
              </p>
              <p>
                • Du kannst entweder einen Channel aus der Liste wählen oder
                eine eigene Channel ID eingeben
              </p>
              <p>
                • Die Channel ID findest du durch Rechtsklick auf einen Channel
                (Developer Mode erforderlich)
              </p>
              <p>
                • Nachrichten werden als Bot gesendet, nicht als dein eigener
                Account
              </p>
              <p>
                • Webhooks ermöglichen das Senden als "Webhook" mit
                benutzerdefinierten Namen
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
