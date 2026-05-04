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
  getGetBotStatusQueryKey,
} from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Play,
  Pause,
  SkipForward,
  Square,
  Volume2,
  Search,
  X,
  VolumeX,
  Music,
  Sparkles,
  ListMusic,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Playlist Interface
interface Playlist {
  id: string;
  name: string;
  tracks: Array<{
    id: string;
    title: string;
    url: string;
    thumbnail?: string;
    author?: string;
    durationSec: number;
  }>;
  createdAt: Date;
}

// Spotify Track Interface (vereinfacht ohne Token)
interface SpotifyTrack {
  title: string;
  artist: string;
  album?: string;
  thumbnail?: string;
  duration: string;
  spotifyUrl: string;
}

export default function Player() {
  const [selectedGuild, setSelectedGuild] = useState<string>("");
  const [selectedChannel, setSelectedChannel] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [localVolume, setLocalVolume] = useState<number>(100);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<string | null>(null);
  const [showCreatePlaylist, setShowCreatePlaylist] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [isLoadingSpotify, setIsLoadingSpotify] = useState(false);
  const [spotifyTrackInfo, setSpotifyTrackInfo] = useState<SpotifyTrack | null>(
    null,
  );
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Load playlists from localStorage
  useEffect(() => {
    const savedPlaylists = localStorage.getItem("music_playlists");
    if (savedPlaylists) {
      setPlaylists(JSON.parse(savedPlaylists));
    }
  }, []);

  // Save playlists to localStorage
  useEffect(() => {
    localStorage.setItem("music_playlists", JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const isUrl = /^https?:\/\//i.test(searchQuery.trim());
  const isSpotifyUrl = searchQuery.trim().includes("spotify.com/track/");
  const shouldSearch = debouncedQuery.length >= 2 && !isUrl && !isSpotifyUrl;

  const { data: searchData, isFetching: searchLoading } = useSearchTracks(
    { q: shouldSearch ? debouncedQuery : "", limit: 8 },
    { query: { enabled: shouldSearch } },
  );
  const suggestions = shouldSearch ? (searchData?.results ?? []) : [];

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const queryClient = useQueryClient();

  const { data: guildsData } = useListGuilds();
  const { data: channelsData } = useListVoiceChannels(selectedGuild, {
    query: { enabled: !!selectedGuild },
  });

  const { data: botStatus } = useGetBotStatus(selectedGuild, {
    query: {
      enabled: !!selectedGuild,
      refetchInterval: 2000,
      queryKey: getGetBotStatusQueryKey(selectedGuild),
    },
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
    joinMut.mutate(
      { data: { guildId: selectedGuild, channelId: selectedChannel } },
      {
        onSuccess: () =>
          queryClient.invalidateQueries({
            queryKey: getGetBotStatusQueryKey(selectedGuild),
          }),
      },
    );
  };

  const handleLeave = () => {
    if (!selectedGuild) return;
    leaveMut.mutate(
      { data: { guildId: selectedGuild } },
      {
        onSuccess: () =>
          queryClient.invalidateQueries({
            queryKey: getGetBotStatusQueryKey(selectedGuild),
          }),
      },
    );
  };

  const handlePlay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuild || !searchQuery.trim()) return;
    setShowSuggestions(false);

    let queryToPlay = searchQuery;

    // Wenn es ein Spotify-Link ist, konvertiere zu einem Such-String
    if (searchQuery.includes("spotify.com/track/")) {
      // Extrahiere Track-ID aus Spotify URL
      const match = searchQuery.match(/track\/([a-zA-Z0-9]+)/);
      if (match) {
        queryToPlay = `spotify:track:${match[1]}`;
      }
    }

    playMut.mutate(
      { data: { guildId: selectedGuild, query: queryToPlay } },
      {
        onSuccess: () => {
          setSearchQuery("");
          setDebouncedQuery("");
          queryClient.invalidateQueries({
            queryKey: getGetBotStatusQueryKey(selectedGuild),
          });
        },
      },
    );
  };

  const playSuggestion = (url: string) => {
    if (!selectedGuild) return;
    setShowSuggestions(false);
    playMut.mutate(
      { data: { guildId: selectedGuild, query: url } },
      {
        onSuccess: () => {
          setSearchQuery("");
          setDebouncedQuery("");
          queryClient.invalidateQueries({
            queryKey: getGetBotStatusQueryKey(selectedGuild),
          });
        },
      },
    );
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
    action.mutate(
      { data: { guildId: selectedGuild } },
      {
        onSuccess: () =>
          queryClient.invalidateQueries({
            queryKey: getGetBotStatusQueryKey(selectedGuild),
          }),
      },
    );
  };

  // Playlist Functions
  const createPlaylist = () => {
    if (!newPlaylistName.trim()) return;
    const newPlaylist: Playlist = {
      id: Date.now().toString(),
      name: newPlaylistName,
      tracks: [],
      createdAt: new Date(),
    };
    setPlaylists([...playlists, newPlaylist]);
    setNewPlaylistName("");
    setShowCreatePlaylist(false);
  };

  const deletePlaylist = (playlistId: string) => {
    setPlaylists(playlists.filter((p) => p.id !== playlistId));
    if (selectedPlaylist === playlistId) {
      setSelectedPlaylist(null);
    }
  };

  const addTrackToPlaylist = (playlistId: string, track: any) => {
    setPlaylists(
      playlists.map((playlist) => {
        if (playlist.id === playlistId) {
          const trackExists = playlist.tracks.some((t) => t.url === track.url);
          if (!trackExists) {
            return {
              ...playlist,
              tracks: [...playlist.tracks, track],
            };
          }
        }
        return playlist;
      }),
    );
  };

  const removeTrackFromPlaylist = (playlistId: string, trackId: string) => {
    setPlaylists(
      playlists.map((playlist) => {
        if (playlist.id === playlistId) {
          return {
            ...playlist,
            tracks: playlist.tracks.filter((t) => t.id !== trackId),
          };
        }
        return playlist;
      }),
    );
  };

  const playPlaylist = (playlist: Playlist) => {
    if (!selectedGuild || playlist.tracks.length === 0) return;

    playlist.tracks.forEach((track, index) => {
      setTimeout(() => {
        playMut.mutate(
          { data: { guildId: selectedGuild, query: track.url } },
          {
            onSuccess: () => {
              queryClient.invalidateQueries({
                queryKey: getGetBotStatusQueryKey(selectedGuild),
              });
            },
          },
        );
      }, index * 500);
    });
  };

  // Spotify ohne Token - Verwende die öffentliche Embed API
  const extractSpotifyTrack = async () => {
    if (!spotifyUrl.trim()) return;

    setIsLoadingSpotify(true);
    setSpotifyTrackInfo(null);

    try {
      // Extrahiere Track-ID aus verschiedenen Spotify URL Formaten
      let trackId = "";
      const patterns = [
        /spotify\.com\/track\/([a-zA-Z0-9]+)/,
        /open\.spotify\.com\/track\/([a-zA-Z0-9]+)/,
        /spotify:track:([a-zA-Z0-9]+)/,
      ];

      for (const pattern of patterns) {
        const match = spotifyUrl.match(pattern);
        if (match) {
          trackId = match[1];
          break;
        }
      }

      if (!trackId) {
        throw new Error("Keine gültige Spotify Track-ID gefunden");
      }

      // Verwende die öffentliche Spotify Embed API (kein Token benötigt)
      const embedUrl = `https://open.spotify.com/oembed?url=https://open.spotify.com/track/${trackId}`;
      const response = await fetch(embedUrl);
      const data = await response.json();

      if (data && data.title) {
        // Extrahiere Titel und Künstler aus dem Title-String (Format: "Song - Artist")
        const titleParts = data.title.split(" - ");
        const title = titleParts[0] || "Unbekannter Track";
        const artist = titleParts[1] || "Unbekannter Künstler";

        // Thumbnail aus der HTML extrahieren (falls verfügbar)
        let thumbnail = "";
        if (data.thumbnail_url) {
          thumbnail = data.thumbnail_url;
        } else if (data.html) {
          const imgMatch = data.html.match(/<img[^>]+src="([^">]+)"/);
          if (imgMatch) thumbnail = imgMatch[1];
        }

        setSpotifyTrackInfo({
          title: title,
          artist: artist,
          album: data.author_name || "Spotify Track",
          thumbnail: thumbnail,
          duration: "~3-5 min", // Embed API liefert keine Dauer
          spotifyUrl: `https://open.spotify.com/track/${trackId}`,
        });
      } else {
        throw new Error("Konnte Track-Informationen nicht laden");
      }
    } catch (error) {
      console.error("Fehler beim Laden des Spotify Tracks:", error);
      // Fallback: Erstelle manuelle Info
      const match = spotifyUrl.match(/track\/([a-zA-Z0-9]+)/);
      if (match) {
        setSpotifyTrackInfo({
          title: "Spotify Track",
          artist: "Unbekannter Künstler",
          spotifyUrl: spotifyUrl,
          thumbnail: "",
        });
      }
    } finally {
      setIsLoadingSpotify(false);
    }
  };

  const addSpotifyTrackToQueue = () => {
    if (!selectedGuild || !spotifyTrackInfo) return;

    // Verwende den Track-Titel und Künstler für die YouTube-Suche
    const searchQuery = `${spotifyTrackInfo.title} ${spotifyTrackInfo.artist}`;

    playMut.mutate(
      { data: { guildId: selectedGuild, query: searchQuery } },
      {
        onSuccess: () => {
          setSpotifyUrl("");
          setSpotifyTrackInfo(null);
          queryClient.invalidateQueries({
            queryKey: getGetBotStatusQueryKey(selectedGuild),
          });
        },
      },
    );
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUrl(id);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const currentPlaylist = playlists.find((p) => p.id === selectedPlaylist);

  if (!selectedGuild) {
    return (
      <div className="relative min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-500/20 via-cyan-500/10 to-transparent pointer-events-none animate-pulse" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom,_var(--tw-gradient-stops))] from-pink-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 space-y-6 max-w-4xl mx-auto p-8">
          <div>
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent font-serif animate-gradient">
              Music Player
            </h1>
            <p className="text-slate-400 mt-2 font-light tracking-wide">
              Wähle einen Server, um den Musik-Bot zu steuern.
            </p>
          </div>
          <Card className="max-w-md bg-white/5 backdrop-blur-xl border-white/10 shadow-2xl shadow-purple-500/10 hover:shadow-purple-500/20 transition-all duration-500">
            <CardHeader>
              <CardTitle className="text-white text-xl font-semibold tracking-tight">
                Server auswählen
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Select value={selectedGuild} onValueChange={setSelectedGuild}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white hover:border-purple-500/50 transition-colors">
                  <SelectValue placeholder="Server wählen..." />
                </SelectTrigger>
                <SelectContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
                  {guildsData?.guilds?.map((g) => (
                    <SelectItem
                      key={g.id}
                      value={g.id}
                      className="text-white hover:bg-purple-500/20 focus:bg-purple-500/20"
                    >
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const isConnected = botStatus?.connected;
  const isPlaying = botStatus?.playing;
  const isPaused = botStatus?.paused;
  const currentTrack = botStatus?.currentTrack;
  const progressPercent =
    currentTrack && currentTrack.durationSec > 0
      ? (botStatus.positionSec / currentTrack.durationSec) * 100
      : 0;

  return (
    <div className="relative min-h-[calc(100vh-4rem)] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-600/20 rounded-full blur-[100px] animate-pulse delay-1000" />
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-pink-600/20 rounded-full blur-[100px] animate-pulse delay-2000" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-purple-500/15 via-cyan-500/10 to-transparent" />
        <div className="absolute inset-0 bg-grid-white/[0.02] pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto space-y-6 p-8">
        <div className="flex items-center justify-between border-b border-white/10 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-2xl bg-gradient-to-br from-purple-500/30 to-cyan-500/30 backdrop-blur-sm animate-pulse">
                <Sparkles className="w-6 h-6 text-purple-400" />
              </div>
              <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent font-serif animate-gradient">
                Music Player
              </h1>
            </div>
            <p className="text-slate-400 mt-2 pl-11 font-light tracking-wide">
              Bot-Steuerung & Audio-Management
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Select value={selectedGuild} onValueChange={setSelectedGuild}>
              <SelectTrigger className="w-[220px] bg-white/5 border-white/10 text-white hover:bg-white/10 hover:border-purple-500/50 transition-all font-mono text-sm">
                <SelectValue placeholder="Server wechseln..." />
              </SelectTrigger>
              <SelectContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
                {guildsData?.guilds?.map((g) => (
                  <SelectItem
                    key={g.id}
                    value={g.id}
                    className="text-white hover:bg-purple-500/20 focus:bg-purple-500/20"
                  >
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Left Col: Playlists */}
          <div className="lg:col-span-1 space-y-6">
            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden hover:shadow-purple-500/10 transition-all duration-500">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white text-lg font-semibold tracking-tight flex items-center gap-2">
                    <ListMusic className="w-4 h-4 text-purple-400" />
                    Meine Playlists
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCreatePlaylist(true)}
                    className="h-8 w-8 p-0 text-purple-400 hover:text-purple-300"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <CardDescription className="text-slate-400 font-light">
                  {playlists.length} Playlists gespeichert
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {playlists.map((playlist) => (
                      <div
                        key={playlist.id}
                        className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all duration-300 ${
                          selectedPlaylist === playlist.id
                            ? "bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border border-purple-500/30"
                            : "hover:bg-white/5"
                        }`}
                        onClick={() => setSelectedPlaylist(playlist.id)}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Music className="h-3 w-3 text-purple-400" />
                            <p className="text-sm font-medium text-white truncate">
                              {playlist.name}
                            </p>
                          </div>
                          <p className="text-xs text-slate-500 ml-5">
                            {playlist.tracks.length} Tracks
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          {playlist.tracks.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                playPlaylist(playlist);
                              }}
                              className="h-7 w-7 p-0 text-purple-400 hover:text-purple-300"
                              disabled={!isConnected}
                            >
                              <Play className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              deletePlaylist(playlist.id);
                            }}
                            className="h-7 w-7 p-0 text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                    {playlists.length === 0 && (
                      <div className="text-center py-8">
                        <ListMusic className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-400 text-sm">
                          Keine Playlists vorhanden
                        </p>
                        <Button
                          variant="link"
                          onClick={() => setShowCreatePlaylist(true)}
                          className="text-purple-400 text-sm mt-2"
                        >
                          Erstelle deine erste Playlist
                        </Button>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {currentPlaylist && (
              <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl flex flex-col h-[400px] overflow-hidden">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-sm font-semibold tracking-tight flex items-center gap-2">
                    <Music className="w-3 h-3 text-cyan-400" />
                    {currentPlaylist.name}
                  </CardTitle>
                  <CardDescription className="text-slate-400 text-xs">
                    {currentPlaylist.tracks.length} Tracks
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 min-h-0 p-0">
                  <ScrollArea className="h-full px-4 pb-4">
                    <div className="space-y-2">
                      {currentPlaylist.tracks.map((track, idx) => (
                        <div
                          key={track.id}
                          className="flex items-center gap-2 group p-2 rounded-lg hover:bg-white/5 transition-all"
                        >
                          <div className="w-6 text-xs text-purple-400">
                            #{idx + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-white truncate">
                              {track.title}
                            </p>
                            {track.author && (
                              <p className="text-xs text-slate-500 truncate">
                                {track.author}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (selectedGuild) {
                                  playMut.mutate({
                                    data: {
                                      guildId: selectedGuild,
                                      query: track.url,
                                    },
                                  });
                                }
                              }}
                              className="h-6 w-6 p-0 text-purple-400"
                              disabled={!isConnected}
                            >
                              <Play className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                copyToClipboard(track.url, track.id)
                              }
                              className="h-6 w-6 p-0 text-cyan-400"
                            >
                              {copiedUrl === track.id ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                removeTrackFromPlaylist(
                                  currentPlaylist.id,
                                  track.id,
                                )
                              }
                              className="h-6 w-6 p-0 text-red-400"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {currentPlaylist.tracks.length === 0 && (
                        <div className="text-center py-8">
                          <p className="text-slate-400 text-xs">
                            Keine Tracks in dieser Playlist
                          </p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Middle Col: Connection & Queue controls */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden hover:shadow-purple-500/10 transition-all duration-500">
              <CardHeader>
                <CardTitle className="text-white text-lg font-semibold tracking-tight flex items-center gap-2">
                  <div className="relative">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <div className="absolute inset-0 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping opacity-75" />
                  </div>
                  Sprachverbindung
                </CardTitle>
                <CardDescription
                  className={`font-light ${isConnected ? "text-emerald-400" : "text-slate-400"}`}
                >
                  {isConnected
                    ? `Verbunden mit ${botStatus?.channelName || "Sprachkanal"}`
                    : "Mit keinem Sprachkanal verbunden"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!isConnected ? (
                  <div className="space-y-3">
                    <Select
                      value={selectedChannel}
                      onValueChange={setSelectedChannel}
                    >
                      <SelectTrigger className="bg-white/5 border-white/10 text-white hover:border-cyan-500/50 transition-colors">
                        <SelectValue placeholder="Sprachkanal auswählen..." />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-900/95 backdrop-blur-xl border-white/10">
                        {channelsData?.channels?.map((c) => (
                          <SelectItem
                            key={c.id}
                            value={c.id}
                            className="text-white hover:bg-cyan-500/20"
                          >
                            {c.name} ({c.memberCount} Mitglieder)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      className="w-full bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all duration-300 hover:scale-[1.02]"
                      onClick={handleJoin}
                      disabled={!selectedChannel || joinMut.isPending}
                    >
                      Kanal beitreten
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="destructive"
                    className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 font-semibold hover:shadow-lg hover:shadow-red-500/20 transition-all duration-300"
                    onClick={handleLeave}
                    disabled={leaveMut.isPending}
                  >
                    Kanal verlassen
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl flex flex-col h-[420px] overflow-hidden hover:shadow-purple-500/10 transition-all duration-500">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-lg font-semibold tracking-tight flex items-center gap-2">
                  <Music className="w-4 h-4 text-purple-400 animate-pulse" />
                  Warteschlange
                </CardTitle>
                <CardDescription className="text-slate-400 font-light">
                  {botStatus?.queue?.length || 0} Tracks in der Warteschlange
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 min-h-0 p-0">
                <ScrollArea className="h-full px-6 pb-6">
                  <div className="space-y-2">
                    {botStatus?.queue?.map((t, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 group p-2 rounded-lg hover:bg-gradient-to-r hover:from-purple-500/10 hover:to-cyan-500/10 transition-all duration-300"
                      >
                        <div className="w-8 text-xs text-purple-400 font-mono tabular-nums font-semibold">
                          #{idx + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate tracking-tight">
                            {t.title}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {formatTime(t.durationSec)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500/20 hover:text-red-400"
                          onClick={() =>
                            removeMut.mutate({
                              data: { guildId: selectedGuild, trackId: t.id },
                            })
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                    {(!botStatus?.queue || botStatus.queue.length === 0) && (
                      <div className="text-center py-12">
                        <Music className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-400 font-light">
                          Warteschlange ist leer
                        </p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Right Col: Player & Search */}
          <div className="space-y-6 lg:col-span-2">
            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden hover:shadow-purple-500/20 transition-all duration-500">
              <CardContent className="p-0">
                <div className="relative aspect-video bg-gradient-to-br from-slate-900 to-slate-800 flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                  {currentTrack?.thumbnail ? (
                    <img
                      src={currentTrack.thumbnail}
                      alt="thumbnail"
                      className="w-full h-full object-cover opacity-30 group-hover:scale-105 transition-transform duration-700"
                    />
                  ) : (
                    <Music className="w-28 h-28 text-purple-500/20" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/30 to-transparent flex flex-col justify-end p-6">
                    {currentTrack ? (
                      <>
                        <h2 className="text-2xl font-bold text-white line-clamp-2 leading-tight tracking-tight font-serif bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent">
                          {currentTrack.title}
                        </h2>
                        <p className="text-transparent bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-sm mt-1 font-semibold">
                          {currentTrack.author || "Unbekannter Künstler"}
                        </p>
                      </>
                    ) : (
                      <h2 className="text-2xl font-bold text-slate-500 tracking-tight">
                        Nichts wird abgespielt
                      </h2>
                    )}
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  <div className="space-y-2">
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 transition-all duration-500 ease-linear relative"
                        style={{ width: `${progressPercent}%` }}
                      >
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-lg shadow-purple-500" />
                      </div>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 font-mono tabular-nums">
                      <span>{formatTime(botStatus?.positionSec || 0)}</span>
                      <span>{formatTime(currentTrack?.durationSec || 0)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-11 w-11 rounded-full border-white/20 bg-white/5 hover:bg-white/10 hover:border-red-500/50 hover:shadow-lg hover:shadow-red-500/20 transition-all duration-300"
                        onClick={() => handleAction(stopMut)}
                        disabled={!currentTrack}
                      >
                        <Square className="h-4 w-4 text-white" />
                      </Button>

                      {isPlaying && !isPaused ? (
                        <Button
                          size="icon"
                          className="h-14 w-14 rounded-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-lg shadow-purple-500/50 hover:shadow-purple-500/70 transition-all duration-300 hover:scale-110"
                          onClick={() => handleAction(pauseMut)}
                        >
                          <Pause className="h-6 w-6" />
                        </Button>
                      ) : (
                        <Button
                          size="icon"
                          className="h-14 w-14 rounded-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-lg shadow-purple-500/50 hover:shadow-purple-500/70 transition-all duration-300 hover:scale-110"
                          onClick={() => handleAction(resumeMut)}
                          disabled={!currentTrack}
                        >
                          <Play className="h-6 w-6 ml-1" />
                        </Button>
                      )}

                      <Button
                        variant="outline"
                        size="icon"
                        className="h-11 w-11 rounded-full border-white/20 bg-white/5 hover:bg-white/10 hover:border-cyan-500/50 hover:shadow-lg hover:shadow-cyan-500/20 transition-all duration-300"
                        onClick={() => handleAction(skipMut)}
                        disabled={!currentTrack}
                      >
                        <SkipForward className="h-4 w-4 text-white" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-3 w-52">
                      {localVolume === 0 ? (
                        <VolumeX className="h-4 w-4 text-slate-400" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-purple-400 animate-pulse" />
                      )}
                      <Slider
                        value={[localVolume]}
                        max={200}
                        step={1}
                        onValueChange={handleVolumeChange}
                        onValueCommit={handleVolumeCommit}
                        className="flex-1"
                      />
                      <span className="text-xs text-transparent bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text font-mono tabular-nums w-10 font-semibold">
                        {localVolume}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Tabs defaultValue="youtube" className="w-full">
              <TabsList className="bg-white/5 border-white/10 w-full">
                <TabsTrigger
                  value="youtube"
                  className="text-white data-[state=active]:bg-purple-500/20"
                >
                  YouTube
                </TabsTrigger>
                <TabsTrigger
                  value="spotify"
                  className="text-white data-[state=active]:bg-green-500/20"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-500 rounded-full" />
                    Spotify (ohne Token)
                  </div>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="youtube">
                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl hover:shadow-cyan-500/10 transition-all duration-500">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-lg font-semibold tracking-tight flex items-center gap-2">
                      <Search className="w-4 h-4 text-cyan-400 animate-pulse" />
                      Track hinzufügen
                    </CardTitle>
                    <CardDescription className="text-slate-400 font-light">
                      Tippe einen Songnamen für Live-Vorschläge oder füge einen
                      YouTube-Link ein.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form
                      onSubmit={handlePlay}
                      className="flex gap-3"
                      ref={searchBoxRef}
                    >
                      <div className="relative flex-1">
                        <Input
                          placeholder="YouTube durchsuchen oder Link einfügen..."
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setShowSuggestions(true);
                          }}
                          onFocus={() => setShowSuggestions(true)}
                          className="w-full bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 focus:ring-purple-500/20 font-light transition-all duration-300"
                          disabled={!isConnected}
                          autoComplete="off"
                        />
                        {showSuggestions && shouldSearch && (
                          <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-xl border border-white/10 bg-slate-900/95 backdrop-blur-xl shadow-2xl shadow-purple-500/20 overflow-hidden">
                            {searchLoading && suggestions.length === 0 && (
                              <div className="px-4 py-3 text-sm text-purple-400 font-light">
                                <div className="flex items-center gap-2">
                                  <div className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                                  YouTube wird durchsucht...
                                </div>
                              </div>
                            )}
                            {!searchLoading &&
                              suggestions.length === 0 &&
                              debouncedQuery && (
                                <div className="px-4 py-3 text-sm text-slate-400 font-light">
                                  Keine Ergebnisse gefunden.
                                </div>
                              )}
                            {suggestions.length > 0 && (
                              <ul className="max-h-80 overflow-y-auto">
                                {suggestions.map((s) => (
                                  <li key={s.url}>
                                    <button
                                      type="button"
                                      onClick={() => playSuggestion(s.url)}
                                      disabled={
                                        !isConnected || playMut.isPending
                                      }
                                      className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-gradient-to-r hover:from-purple-500/20 hover:to-cyan-500/20 transition-all duration-200 disabled:opacity-50 group"
                                    >
                                      <div className="w-12 h-9 rounded-md bg-white/5 flex-shrink-0 overflow-hidden flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                                        {s.thumbnail ? (
                                          <img
                                            src={s.thumbnail}
                                            alt=""
                                            className="w-full h-full object-cover"
                                          />
                                        ) : (
                                          <Music className="h-4 w-4 text-slate-500" />
                                        )}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="text-sm font-medium text-white truncate tracking-tight group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-purple-400 group-hover:to-cyan-400 group-hover:bg-clip-text transition-all duration-300">
                                          {s.title}
                                        </div>
                                        <div className="text-xs text-slate-500 font-light truncate">
                                          {s.author ?? "Unbekannt"}
                                          {s.durationSec > 0
                                            ? ` · ${formatTime(s.durationSec)}`
                                            : ""}
                                        </div>
                                      </div>
                                      {selectedPlaylist && (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            addTrackToPlaylist(
                                              selectedPlaylist,
                                              {
                                                id: Date.now().toString(),
                                                title: s.title,
                                                url: s.url,
                                                thumbnail: s.thumbnail,
                                                author: s.author,
                                                durationSec: s.durationSec,
                                              },
                                            );
                                          }}
                                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                          <Plus className="h-4 w-4 text-purple-400" />
                                        </Button>
                                      )}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                      <Button
                        type="submit"
                        disabled={
                          !isConnected ||
                          !searchQuery.trim() ||
                          playMut.isPending
                        }
                        className="gap-2 bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white font-semibold shadow-lg shadow-purple-500/30 hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105"
                      >
                        <Search className="h-4 w-4" />
                        Abspielen
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="spotify">
                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl hover:shadow-green-500/10 transition-all duration-500">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-lg font-semibold tracking-tight flex items-center gap-2">
                      <div className="w-5 h-5 bg-green-500 rounded-full" />
                      Spotify Integration (Kein Token nötig)
                    </CardTitle>
                    <CardDescription className="text-slate-400 font-light">
                      Füge einen Spotify-Track-Link ein - wir finden automatisch
                      die YouTube-Version!
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex gap-3">
                        <Input
                          placeholder="Spotify Track-Link einfügen (z.B. https://open.spotify.com/track/...)"
                          value={spotifyUrl}
                          onChange={(e) => setSpotifyUrl(e.target.value)}
                          onKeyPress={(e) =>
                            e.key === "Enter" && extractSpotifyTrack()
                          }
                          className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus:border-green-500/50 focus:ring-green-500/20"
                          disabled={!isConnected}
                        />
                        <Button
                          onClick={extractSpotifyTrack}
                          disabled={
                            !isConnected ||
                            !spotifyUrl.trim() ||
                            isLoadingSpotify
                          }
                          className="gap-2 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400"
                        >
                          {isLoadingSpotify ? (
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Search className="h-4 w-4" />
                          )}
                          Laden
                        </Button>
                      </div>

                      {spotifyTrackInfo && (
                        <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-lg p-4 border border-green-500/20">
                          <div className="flex items-start gap-3">
                            {spotifyTrackInfo.thumbnail ? (
                              <img
                                src={spotifyTrackInfo.thumbnail}
                                alt={spotifyTrackInfo.title}
                                className="w-16 h-16 rounded-md object-cover"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-md bg-green-500/20 flex items-center justify-center">
                                <Music className="w-8 h-8 text-green-400" />
                              </div>
                            )}
                            <div className="flex-1">
                              <h3 className="text-white font-semibold">
                                {spotifyTrackInfo.title}
                              </h3>
                              <p className="text-sm text-slate-400">
                                {spotifyTrackInfo.artist}
                              </p>
                              {spotifyTrackInfo.album && (
                                <p className="text-xs text-slate-500 mt-1">
                                  Album: {spotifyTrackInfo.album}
                                </p>
                              )}
                              <div className="flex gap-2 mt-3">
                                <Button
                                  size="sm"
                                  onClick={addSpotifyTrackToQueue}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  <Play className="h-3 w-3 mr-1" />
                                  Zur Warteschlange hinzufügen
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    window.open(
                                      spotifyTrackInfo.spotifyUrl,
                                      "_blank",
                                    )
                                  }
                                >
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  Auf Spotify öffnen
                                </Button>
                                {selectedPlaylist && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      addTrackToPlaylist(selectedPlaylist, {
                                        id: Date.now().toString(),
                                        title: `${spotifyTrackInfo.title} - ${spotifyTrackInfo.artist}`,
                                        url: `${spotifyTrackInfo.title} ${spotifyTrackInfo.artist}`,
                                        author: spotifyTrackInfo.artist,
                                        durationSec: 0,
                                      });
                                    }}
                                  >
                                    <Plus className="h-3 w-3 mr-1" />
                                    Zur Playlist
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="text-xs text-slate-500 mt-2 p-3 bg-white/5 rounded-lg">
                        <p className="font-semibold mb-1">
                          ℹ️ So funktioniert's:
                        </p>
                        <p>
                          1. Kopiere einen Spotify Track-Link (z.B. von
                          open.spotify.com)
                        </p>
                        <p>2. Füge ihn hier ein und klicke auf "Laden"</p>
                        <p>
                          3. Wir erkennen automatisch den Song und suchen die
                          YouTube-Version dafür
                        </p>
                        <p className="text-green-400/70 mt-1">
                          ✨ Kein Spotify-Token oder Account nötig!
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Create Playlist Dialog */}
      {showCreatePlaylist && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <Card className="bg-slate-900 border-white/10 w-96">
            <CardHeader>
              <CardTitle className="text-white">
                Neue Playlist erstellen
              </CardTitle>
              <CardDescription className="text-slate-400">
                Gib einen Namen für deine Playlist ein
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                placeholder="Playlist-Name..."
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && createPlaylist()}
                className="bg-white/5 border-white/10 text-white"
                autoFocus
              />
              <div className="flex gap-2">
                <Button
                  onClick={createPlaylist}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-purple-500"
                >
                  Erstellen
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowCreatePlaylist(false)}
                  className="flex-1"
                >
                  Abbrechen
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <style>{`
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient {
          background-size: 200% auto;
          animation: gradient 3s linear infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.6; }
        }
        .delay-1000 {
          animation-delay: 1s;
        }
        .delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </div>
  );
}
