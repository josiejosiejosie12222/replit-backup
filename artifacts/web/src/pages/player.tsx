import { useState, useEffect, useRef } from "react";
import { 
  useListGuilds, 
  useListVoiceChannels, 
  useGetBotStatus, 
  useBotJoin, 
  useBotLeave, 
  useBotPlay, 
  useBotPause, 
  useBotResume, 
  useBotSkip, 
  useBotStop, 
  useBotRemoveQueueItem, 
  useBotSetVolume,
  useSearchTracks,
  getGetBotStatusQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Pause, SkipForward, Square, Volume2, Search, X, VolumeX, Music } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQueryClient } from "@tanstack/react-query";

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function Player() {
  const [selectedGuild, setSelectedGuild] = useState<string>("");
  const [selectedChannel, setSelectedChannel] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [localVolume, setLocalVolume] = useState<number>(100);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const isUrl = /^https?:\/\//i.test(searchQuery.trim());
  const shouldSearch = debouncedQuery.length >= 2 && !isUrl;
  const { data: searchData, isFetching: searchLoading } = useSearchTracks(
    { q: shouldSearch ? debouncedQuery : "", limit: 8 },
    { query: { enabled: shouldSearch } },
  );
  const suggestions = shouldSearch ? searchData?.results ?? [] : [];

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const queryClient = useQueryClient();

  const { data: guildsData } = useListGuilds();
  const { data: channelsData } = useListVoiceChannels(selectedGuild, {
    query: { enabled: !!selectedGuild }
  });

  const { data: botStatus } = useGetBotStatus(selectedGuild, {
    query: { 
      enabled: !!selectedGuild, 
      refetchInterval: 2000,
      queryKey: getGetBotStatusQueryKey(selectedGuild)
    }
  });

  const joinMut = useBotJoin();
  const leaveMut = useBotLeave();
  const playMut = useBotPlay();
  const pauseMut = useBotPause();
  const resumeMut = useBotResume();
  const skipMut = useBotSkip();
  const stopMut = useBotStop();
  const removeMut = useBotRemoveQueueItem();
  const volumeMut = useBotSetVolume();

  // Sync volume from server if we aren't dragging
  useEffect(() => {
    if (botStatus && !volumeMut.isPending) {
      setLocalVolume(botStatus.volume);
    }
  }, [botStatus?.volume]);

  const handleJoin = () => {
    if (!selectedGuild || !selectedChannel) return;
    joinMut.mutate({ data: { guildId: selectedGuild, channelId: selectedChannel } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey(selectedGuild) })
    });
  };

  const handleLeave = () => {
    if (!selectedGuild) return;
    leaveMut.mutate({ data: { guildId: selectedGuild } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey(selectedGuild) })
    });
  };

  const handlePlay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuild || !searchQuery.trim()) return;
    setShowSuggestions(false);
    playMut.mutate({ data: { guildId: selectedGuild, query: searchQuery } }, {
      onSuccess: () => {
        setSearchQuery("");
        setDebouncedQuery("");
        queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey(selectedGuild) });
      }
    });
  };

  const playSuggestion = (url: string) => {
    if (!selectedGuild) return;
    setShowSuggestions(false);
    playMut.mutate({ data: { guildId: selectedGuild, query: url } }, {
      onSuccess: () => {
        setSearchQuery("");
        setDebouncedQuery("");
        queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey(selectedGuild) });
      }
    });
  };

  const handleVolumeChange = (val: number[]) => {
    const v = val[0];
    setLocalVolume(v);
  };

  const handleVolumeCommit = (val: number[]) => {
    const v = val[0];
    if (!selectedGuild) return;
    volumeMut.mutate({ data: { guildId: selectedGuild, volume: v } });
  };

  const handleAction = (action: any) => {
    if (!selectedGuild) return;
    action.mutate({ data: { guildId: selectedGuild } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey(selectedGuild) })
    });
  };

  if (!selectedGuild) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Player</h1>
          <p className="text-muted-foreground mt-2">Wähle einen Server, um den Musik-Bot zu steuern.</p>
        </div>
        <Card className="max-w-md bg-card">
          <CardHeader>
            <CardTitle>Server auswählen</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedGuild} onValueChange={setSelectedGuild}>
              <SelectTrigger>
                <SelectValue placeholder="Server wählen..." />
              </SelectTrigger>
              <SelectContent>
                {guildsData?.guilds?.map(g => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isConnected = botStatus?.connected;
  const isPlaying = botStatus?.playing;
  const isPaused = botStatus?.paused;
  const currentTrack = botStatus?.currentTrack;
  const progressPercent = currentTrack && currentTrack.durationSec > 0 
    ? (botStatus.positionSec / currentTrack.durationSec) * 100 
    : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Player</h1>
          <p className="text-muted-foreground mt-2">Bot-Steuerung für diesen Server.</p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={selectedGuild} onValueChange={setSelectedGuild}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Server wechseln..." />
            </SelectTrigger>
            <SelectContent>
              {guildsData?.guilds?.map(g => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Left Col: Connection & Queue controls */}
        <div className="space-y-6 md:col-span-1">
          <Card className="bg-card">
            <CardHeader>
              <CardTitle>Sprachverbindung</CardTitle>
              <CardDescription>
                {isConnected 
                  ? `Verbunden mit ${botStatus?.channelName || 'Sprachkanal'}` 
                  : "Mit keinem Sprachkanal verbunden"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!isConnected ? (
                <div className="space-y-2">
                  <Select value={selectedChannel} onValueChange={setSelectedChannel}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sprachkanal auswählen..." />
                    </SelectTrigger>
                    <SelectContent>
                      {channelsData?.channels?.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name} ({c.memberCount} Mitglieder)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button className="w-full" onClick={handleJoin} disabled={!selectedChannel || joinMut.isPending}>
                    Kanal beitreten
                  </Button>
                </div>
              ) : (
                <Button variant="destructive" className="w-full" onClick={handleLeave} disabled={leaveMut.isPending}>
                  Kanal verlassen
                </Button>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card flex flex-col h-[400px]">
            <CardHeader className="pb-3">
              <CardTitle>Warteschlange</CardTitle>
              <CardDescription>{botStatus?.queue?.length || 0} Tracks in der Warteschlange</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 p-0">
              <ScrollArea className="h-full px-6 pb-6">
                <div className="space-y-3">
                  {botStatus?.queue?.map((t, idx) => (
                    <div key={idx} className="flex items-center gap-3 group">
                      <div className="w-8 text-xs text-muted-foreground font-mono">{idx + 1}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{t.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{formatTime(t.durationSec)}</p>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removeMut.mutate({ data: { guildId: selectedGuild, trackId: t.id } })}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {(!botStatus?.queue || botStatus.queue.length === 0) && (
                    <div className="text-center text-muted-foreground text-sm mt-4">
                      Warteschlange ist leer
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Player */}
        <div className="space-y-6 md:col-span-2">
          <Card className="bg-card overflow-hidden">
            <CardContent className="p-0">
              <div className="relative aspect-video bg-black/50 flex items-center justify-center">
                {currentTrack?.thumbnail ? (
                  <img src={currentTrack.thumbnail} alt="thumbnail" className="w-full h-full object-cover opacity-50" />
                ) : (
                  <Music className="w-24 h-24 text-muted-foreground/30" />
                )}
                
                {/* Now Playing Info overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent flex flex-col justify-end p-6">
                  {currentTrack ? (
                    <>
                      <h2 className="text-2xl font-bold line-clamp-2 leading-tight">{currentTrack.title}</h2>
                      <p className="text-muted-foreground text-sm mt-1">{currentTrack.author || "Unbekannter Künstler"}</p>
                    </>
                  ) : (
                    <h2 className="text-2xl font-bold text-muted-foreground">Nichts wird abgespielt</h2>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Progress bar */}
                <div className="space-y-2">
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary transition-all duration-500 ease-linear" 
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground font-mono">
                    <span>{formatTime(botStatus?.positionSec || 0)}</span>
                    <span>{formatTime(currentTrack?.durationSec || 0)}</span>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" className="h-12 w-12 rounded-full" onClick={() => handleAction(stopMut)} disabled={!currentTrack}>
                      <Square className="h-5 w-5" />
                    </Button>
                    
                    {isPlaying && !isPaused ? (
                      <Button size="icon" className="h-14 w-14 rounded-full bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => handleAction(pauseMut)}>
                        <Pause className="h-6 w-6" />
                      </Button>
                    ) : (
                      <Button size="icon" className="h-14 w-14 rounded-full bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => handleAction(resumeMut)} disabled={!currentTrack}>
                        <Play className="h-6 w-6 ml-1" />
                      </Button>
                    )}

                    <Button variant="outline" size="icon" className="h-12 w-12 rounded-full" onClick={() => handleAction(skipMut)} disabled={!currentTrack}>
                      <SkipForward className="h-5 w-5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-3 w-48">
                    {localVolume === 0 ? <VolumeX className="h-5 w-5 text-muted-foreground" /> : <Volume2 className="h-5 w-5 text-muted-foreground" />}
                    <Slider 
                      value={[localVolume]} 
                      max={200} 
                      step={1} 
                      onValueChange={handleVolumeChange}
                      onValueCommit={handleVolumeCommit}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card">
            <CardHeader className="pb-3">
              <CardTitle>Track hinzufügen</CardTitle>
              <CardDescription>Tippe einen Songnamen für Live-Vorschläge oder füge einen YouTube-Link ein.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePlay} className="flex gap-3" ref={searchBoxRef}>
                <div className="relative flex-1">
                  <Input
                    placeholder="YouTube durchsuchen oder Link einfügen..."
                    value={searchQuery}
                    onChange={e => { setSearchQuery(e.target.value); setShowSuggestions(true); }}
                    onFocus={() => setShowSuggestions(true)}
                    className="w-full"
                    disabled={!isConnected}
                    autoComplete="off"
                  />
                  {showSuggestions && shouldSearch && (
                    <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-md border border-border bg-popover shadow-lg overflow-hidden">
                      {searchLoading && suggestions.length === 0 && (
                        <div className="px-4 py-3 text-sm text-muted-foreground">YouTube wird durchsucht...</div>
                      )}
                      {!searchLoading && suggestions.length === 0 && (
                        <div className="px-4 py-3 text-sm text-muted-foreground">Keine Ergebnisse.</div>
                      )}
                      {suggestions.length > 0 && (
                        <ul className="max-h-80 overflow-y-auto">
                          {suggestions.map((s) => (
                            <li key={s.url}>
                              <button
                                type="button"
                                onClick={() => playSuggestion(s.url)}
                                disabled={!isConnected || playMut.isPending}
                                className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-accent/40 transition-colors disabled:opacity-50"
                              >
                                <div className="w-16 h-10 rounded bg-muted flex-shrink-0 overflow-hidden flex items-center justify-center">
                                  {s.thumbnail ? (
                                    <img src={s.thumbnail} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <Music className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium truncate">{s.title}</div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {s.author ?? "Unbekannt"}
                                    {s.durationSec > 0 ? ` · ${formatTime(s.durationSec)}` : ""}
                                  </div>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
                <Button type="submit" disabled={!isConnected || !searchQuery.trim() || playMut.isPending} className="gap-2">
                  <Search className="h-4 w-4" />
                  Abspielen
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
