import { useState, useEffect } from "react";
import { useGetCurrentUser } from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Gift,
  Sparkles,
  Trophy,
  Users,
  Clock,
  Ticket,
  Plus,
  Edit,
  Trash2,
  CalendarDays,
  Award,
  AlertCircle,
  CheckCircle,
  XCircle,
  Timer,
  Hourglass,
  Activity,
  Loader2,
  Crown,
} from "lucide-react";
import { useRole } from "@/hooks/use-role";
import { Badge } from "@/components/ui/badge";

// Typdefinition für Giveaway
type GiveawayStatus = "active" | "ended" | "draft";
type GiveawayDuration = "1d" | "3d" | "7d" | "14d" | "30d" | "custom";

type Participant = {
  discordName: string;
  discordId: string;
  joinedAt: string;
};

type Giveaway = {
  id: string;
  title: string;
  description: string;
  prize: string;
  prizeDescription: string;
  winnerCount: number;
  createdAt: string;
  endDate: string;
  duration: GiveawayDuration;
  status: GiveawayStatus;
  participants: Participant[];
  winners?: string[];
  requirements?: string[];
  createdBy: string;
  createdByName: string;
};

const DURATION_LABELS: Record<GiveawayDuration, string> = {
  "1d": "1 Tag",
  "3d": "3 Tage",
  "7d": "1 Woche",
  "14d": "2 Wochen",
  "30d": "1 Monat",
  custom: "Benutzerdefiniert",
};

const DURATION_HOURS: Record<GiveawayDuration, number> = {
  "1d": 24,
  "3d": 72,
  "7d": 168,
  "14d": 336,
  "30d": 720,
  custom: 0,
};

// Local Storage Key
const STORAGE_KEY = "giveaways";

export default function Giveaway() {
  const { data: auth } = useGetCurrentUser();
  const { role } = useRole();
  const isOwner = role === "owner";
  const currentUserId = auth?.user?.id || "unknown";
  const currentDiscordName = auth?.user?.username || "";
  const currentDiscordId = auth?.user?.id || "";

  const [giveaways, setGiveaways] = useState<Giveaway[]>([]);
  const [selectedGiveaway, setSelectedGiveaway] = useState<Giveaway | null>(
    null,
  );
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false);
  const [selectedJoinGiveaway, setSelectedJoinGiveaway] =
    useState<Giveaway | null>(null);
  const [joinDiscordName, setJoinDiscordName] = useState("");
  const [joinDiscordId, setJoinDiscordId] = useState("");
  const [isJoining, setIsJoining] = useState(false);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  // Formular State für neues/editiertes Giveaway
  const [formData, setFormData] = useState<Partial<Giveaway>>({
    title: "",
    description: "",
    prize: "",
    prizeDescription: "",
    winnerCount: 1,
    duration: "7d",
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    status: "active",
    requirements: [],
  });

  const [newRequirement, setNewRequirement] = useState("");
  const [customDays, setCustomDays] = useState(7);

  // Load giveaways from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Migriere alte Daten und update status
        const updated = parsed.map((g: any) => {
          // Stelle sicher, dass participants ein Array ist
          if (!g.participants || !Array.isArray(g.participants)) {
            g.participants = [];
          }
          // Stelle sicher, dass requirements ein Array ist
          if (!g.requirements || !Array.isArray(g.requirements)) {
            g.requirements = [];
          }
          return {
            ...g,
            status: new Date(g.endDate) < new Date() ? "ended" : g.status,
          };
        });
        setGiveaways(updated);
      } catch (e) {
        console.error("Failed to load giveaways:", e);
        // Bei Fehler mit leerem Array starten
        setGiveaways([]);
      }
    }
  }, []);

  // Save giveaways to localStorage whenever they change
  useEffect(() => {
    if (giveaways.length > 0 || localStorage.getItem(STORAGE_KEY)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(giveaways));
    }
  }, [giveaways]);

  const calculateEndDate = (
    duration: GiveawayDuration,
    customDaysValue?: number,
  ) => {
    const now = new Date();
    if (duration === "custom" && customDaysValue) {
      return new Date(now.getTime() + customDaysValue * 24 * 60 * 60 * 1000);
    }
    const hours = DURATION_HOURS[duration];
    return new Date(now.getTime() + hours * 60 * 60 * 1000);
  };

  const handleDurationChange = (duration: GiveawayDuration) => {
    setFormData({ ...formData, duration });
    if (duration !== "custom") {
      const endDate = calculateEndDate(duration);
      setFormData((prev) => ({ ...prev, endDate: endDate.toISOString() }));
    }
  };

  const handleCustomDaysChange = (days: number) => {
    setCustomDays(days);
    const endDate = calculateEndDate("custom", days);
    setFormData((prev) => ({ ...prev, endDate: endDate.toISOString() }));
  };

  const handleCreateGiveaway = () => {
    if (!auth?.user?.username) return;

    const endDate =
      formData.duration === "custom"
        ? calculateEndDate("custom", customDays)
        : calculateEndDate(formData.duration as GiveawayDuration);

    const newGiveaway: Giveaway = {
      id: Date.now().toString(),
      title: formData.title || "Neues Giveaway",
      description: formData.description || "",
      prize: formData.prize || "",
      prizeDescription: formData.prizeDescription || "",
      winnerCount: formData.winnerCount || 1,
      createdAt: new Date().toISOString(),
      endDate: endDate.toISOString(),
      duration: (formData.duration as GiveawayDuration) || "7d",
      status: "active",
      participants: [],
      requirements: formData.requirements || [],
      createdBy: auth.user.id || "unknown",
      createdByName: auth.user.username,
    };
    const updatedGiveaways = [newGiveaway, ...giveaways];
    setGiveaways(updatedGiveaways);
    setIsCreateDialogOpen(false);
    resetForm();
  };

  const handleEditGiveaway = () => {
    if (!selectedGiveaway) return;
    const updatedGiveaways = giveaways.map((g) =>
      g.id === selectedGiveaway.id
        ? {
            ...selectedGiveaway,
            ...formData,
            participants: selectedGiveaway.participants || [],
          }
        : g,
    );
    setGiveaways(updatedGiveaways);
    setIsEditDialogOpen(false);
    setSelectedGiveaway(null);
    resetForm();
  };

  const handleDeleteGiveaway = () => {
    if (!selectedGiveaway) return;
    const updatedGiveaways = giveaways.filter(
      (g) => g.id !== selectedGiveaway.id,
    );
    setGiveaways(updatedGiveaways);
    setIsDeleteDialogOpen(false);
    setSelectedGiveaway(null);
  };

  const handleJoinGiveaway = () => {
    if (!selectedJoinGiveaway || !joinDiscordName || !joinDiscordId) {
      setJoinError("Bitte fülle alle Felder aus!");
      return;
    }

    // Stelle sicher, dass participants ein Array ist
    const participants = selectedJoinGiveaway.participants || [];

    // Prüfen ob Benutzer bereits teilgenommen hat
    const alreadyParticipated = participants.some(
      (p: Participant) => p.discordId === joinDiscordId,
    );

    if (alreadyParticipated) {
      setJoinError("Du hast bereits an diesem Giveaway teilgenommen!");
      return;
    }

    setIsJoining(true);
    setJoinError(null);
    setJoinSuccess(null);

    // Simulation einer API-Anfrage
    setTimeout(() => {
      const newParticipant: Participant = {
        discordName: joinDiscordName,
        discordId: joinDiscordId,
        joinedAt: new Date().toISOString(),
      };

      const updatedGiveaways = giveaways.map((g) =>
        g.id === selectedJoinGiveaway.id
          ? { ...g, participants: [...(g.participants || []), newParticipant] }
          : g,
      );
      setGiveaways(updatedGiveaways);

      setIsJoining(false);
      setJoinSuccess(
        `Du hast erfolgreich an "${selectedJoinGiveaway.title}" teilgenommen!`,
      );

      // Dialog nach 2 Sekunden schließen
      setTimeout(() => {
        setIsJoinDialogOpen(false);
        setSelectedJoinGiveaway(null);
        setJoinDiscordName("");
        setJoinDiscordId("");
        setJoinSuccess(null);
        setJoinError(null);
      }, 2000);
    }, 1000);
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      prize: "",
      prizeDescription: "",
      winnerCount: 1,
      duration: "7d",
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      status: "active",
      requirements: [],
    });
    setNewRequirement("");
    setCustomDays(7);
  };

  const addRequirement = () => {
    if (newRequirement.trim()) {
      setFormData({
        ...formData,
        requirements: [...(formData.requirements || []), newRequirement.trim()],
      });
      setNewRequirement("");
    }
  };

  const removeRequirement = (index: number) => {
    setFormData({
      ...formData,
      requirements: (formData.requirements || []).filter((_, i) => i !== index),
    });
  };

  const openEditDialog = (giveaway: Giveaway) => {
    setSelectedGiveaway(giveaway);
    setFormData({
      title: giveaway.title,
      description: giveaway.description,
      prize: giveaway.prize,
      prizeDescription: giveaway.prizeDescription,
      winnerCount: giveaway.winnerCount,
      duration: giveaway.duration,
      endDate: giveaway.endDate,
      status: giveaway.status,
      requirements: giveaway.requirements || [],
    });
    if (giveaway.duration === "custom") {
      const days = Math.ceil(
        (new Date(giveaway.endDate).getTime() -
          new Date(giveaway.createdAt).getTime()) /
          (24 * 60 * 60 * 1000),
      );
      setCustomDays(days);
    }
    setIsEditDialogOpen(true);
  };

  const openJoinDialog = (giveaway: Giveaway) => {
    // Auto-fill with current user data if available
    if (currentDiscordName && currentDiscordId) {
      setJoinDiscordName(currentDiscordName);
      setJoinDiscordId(currentDiscordId);
    } else {
      setJoinDiscordName("");
      setJoinDiscordId("");
    }
    setSelectedJoinGiveaway(giveaway);
    setJoinError(null);
    setJoinSuccess(null);
    setIsJoinDialogOpen(true);
  };

  const hasUserParticipated = (giveaway: Giveaway) => {
    // Stelle sicher, dass participants ein Array ist
    const participants = giveaway.participants || [];
    return participants.some(
      (p: Participant) => p.discordId === currentDiscordId,
    );
  };

  const getStatusBadge = (status: GiveawayStatus, endDate: string) => {
    const isExpired = new Date(endDate) < new Date();
    if (isExpired && status === "active") {
      return (
        <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
          <Timer className="w-3 h-3 mr-1" />
          Abgelaufen
        </Badge>
      );
    }
    switch (status) {
      case "active":
        return (
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
            <CheckCircle className="w-3 h-3 mr-1" />
            Aktiv
          </Badge>
        );
      case "ended":
        return (
          <Badge className="bg-slate-500/20 text-slate-400 border-slate-500/30">
            <XCircle className="w-3 h-3 mr-1" />
            Beendet
          </Badge>
        );
      case "draft":
        return (
          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
            <AlertCircle className="w-3 h-3 mr-1" />
            Entwurf
          </Badge>
        );
      default:
        return null;
    }
  };

  const getRemainingTime = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    if (end < now) return "Beendet";

    const diff = end.getTime() - now.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) return `${days} Tag(e) ${hours} Std`;
    if (hours > 0) return `${hours} Stunden ${minutes} Min`;
    if (minutes > 0) return `${minutes} Minuten`;
    return "Weniger als 1 Minute";
  };

  const isGiveawayActive = (endDate: string, status: string) => {
    return status === "active" && new Date(endDate) > new Date();
  };

  // Alle aktiven Giveaways für alle Benutzer anzeigen
  const allActiveGiveaways = giveaways.filter((g) =>
    isGiveawayActive(g.endDate, g.status),
  );
  const endedGiveaways = giveaways.filter(
    (g) => !isGiveawayActive(g.endDate, g.status) || g.status === "ended",
  );

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 font-sans antialiased">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-pink-500/10 via-transparent to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-grid-white/[0.02] pointer-events-none" />

      <div className="relative z-10 space-y-8 p-8">
        {/* Header mit Titel und Admin-Button */}
        <div className="space-y-3 border-b border-white/10 pb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-2xl bg-gradient-to-br from-pink-500/20 to-rose-500/20 backdrop-blur-sm">
                <Gift className="w-6 h-6 text-pink-400" />
              </div>
              <h1 className="text-5xl font-bold tracking-tight bg-gradient-to-r from-white via-pink-200 to-rose-200 bg-clip-text text-transparent font-serif">
                Giveaways
              </h1>
            </div>
            {isOwner && (
              <Dialog
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-lg shadow-pink-500/30">
                    <Plus className="w-4 h-4 mr-2" />
                    Giveaway erstellen
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-slate-900 border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-pink-400 to-rose-400 bg-clip-text text-transparent">
                      Neues Giveaway erstellen
                    </DialogTitle>
                    <DialogDescription className="text-slate-400">
                      Erstelle ein neues Gewinnspiel für deine Community
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Titel *</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        className="bg-white/5 border-white/10 text-white"
                        placeholder="z.B. Nitro Giveaway"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Beschreibung *</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                        className="bg-white/5 border-white/10 text-white"
                        placeholder="Beschreibe das Giveaway..."
                        rows={3}
                      />
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="prize">Preis *</Label>
                        <Input
                          id="prize"
                          value={formData.prize}
                          onChange={(e) =>
                            setFormData({ ...formData, prize: e.target.value })
                          }
                          className="bg-white/5 border-white/10 text-white"
                          placeholder="z.B. Discord Nitro"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="winnerCount">Anzahl Gewinner *</Label>
                        <Input
                          id="winnerCount"
                          type="number"
                          min="1"
                          max="100"
                          value={formData.winnerCount}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              winnerCount: parseInt(e.target.value),
                            })
                          }
                          className="bg-white/5 border-white/10 text-white"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prizeDescription">
                        Preis-Beschreibung (optional)
                      </Label>
                      <Textarea
                        id="prizeDescription"
                        value={formData.prizeDescription}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            prizeDescription: e.target.value,
                          })
                        }
                        className="bg-white/5 border-white/10 text-white"
                        placeholder="Detaillierte Beschreibung des Preises..."
                        rows={2}
                      />
                    </div>

                    {/* Dauer Auswahl */}
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Hourglass className="w-4 h-4 text-pink-400" />
                        Dauer des Giveaways *
                      </Label>
                      <Select
                        value={formData.duration as string}
                        onValueChange={(value: GiveawayDuration) =>
                          handleDurationChange(value)
                        }
                      >
                        <SelectTrigger className="bg-white/5 border-white/10 text-white">
                          <SelectValue placeholder="Dauer auswählen" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 border-white/10 text-white">
                          <SelectItem value="1d">1 Tag</SelectItem>
                          <SelectItem value="3d">3 Tage</SelectItem>
                          <SelectItem value="7d">1 Woche</SelectItem>
                          <SelectItem value="14d">2 Wochen</SelectItem>
                          <SelectItem value="30d">1 Monat</SelectItem>
                          <SelectItem value="custom">
                            Benutzerdefiniert
                          </SelectItem>
                        </SelectContent>
                      </Select>

                      {formData.duration === "custom" && (
                        <div className="mt-2 flex items-center gap-2">
                          <Input
                            type="number"
                            min="1"
                            max="365"
                            value={customDays}
                            onChange={(e) =>
                              handleCustomDaysChange(
                                parseInt(e.target.value) || 1,
                              )
                            }
                            className="bg-white/5 border-white/10 text-white w-32"
                          />
                          <span className="text-slate-400">Tage</span>
                        </div>
                      )}

                      <p className="text-xs text-slate-500 mt-1">
                        Enddatum:{" "}
                        {new Date(
                          formData.endDate || new Date(),
                        ).toLocaleDateString()}{" "}
                        {new Date(
                          formData.endDate || new Date(),
                        ).toLocaleTimeString()}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Teilnahmebedingungen (optional)</Label>
                      <div className="flex gap-2">
                        <Input
                          value={newRequirement}
                          onChange={(e) => setNewRequirement(e.target.value)}
                          className="bg-white/5 border-white/10 text-white flex-1"
                          placeholder="z.B. Server beitreten"
                          onKeyPress={(e) =>
                            e.key === "Enter" && addRequirement()
                          }
                        />
                        <Button
                          type="button"
                          onClick={addRequirement}
                          variant="outline"
                          className="border-white/10"
                        >
                          Hinzufügen
                        </Button>
                      </div>
                      <div className="space-y-1 mt-2">
                        {(formData.requirements || []).map((req, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-white/5 rounded-lg p-2"
                          >
                            <span className="text-sm text-slate-300">
                              • {req}
                            </span>
                            <button
                              onClick={() => removeRequirement(index)}
                              className="text-red-400 hover:text-red-300 transition-colors"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setIsCreateDialogOpen(false)}
                      className="border-white/10"
                    >
                      Abbrechen
                    </Button>
                    <Button
                      onClick={handleCreateGiveaway}
                      className="bg-gradient-to-r from-pink-500 to-rose-500"
                    >
                      Erstellen
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <p className="text-slate-400 text-lg pl-11 font-light tracking-wide flex items-center gap-2">
            <Trophy className="w-4 h-4 text-pink-400" />• Nimm an Gewinnspielen
            teil und gewinne tolle Preise!
          </p>
        </div>

        {/* Stat Cards - nur für Owner sichtbar */}
        {isOwner && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl hover:shadow-pink-500/10 transition-all duration-300">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-pink-400" />
                  <CardTitle className="text-white text-sm font-semibold tracking-tight">
                    Meine Giveaways
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-rose-400">
                  {
                    giveaways.filter((g) => g.createdBy === currentUserId)
                      .length
                  }
                </p>
                <p className="text-xs text-slate-500 mt-1 font-light">
                  erstellte Gewinnspiele
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl hover:shadow-pink-500/10 transition-all duration-300">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <CardTitle className="text-white text-sm font-semibold tracking-tight">
                    Aktive Giveaways
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-400">
                  {allActiveGiveaways.length}
                </p>
                <p className="text-xs text-slate-500 mt-1 font-light">
                  aktuell laufend
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl hover:shadow-pink-500/10 transition-all duration-300">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-400" />
                  <CardTitle className="text-white text-sm font-semibold tracking-tight">
                    Gesamt-Teilnehmer
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
                  {giveaways.reduce(
                    (sum, g) => sum + (g.participants?.length || 0),
                    0,
                  )}
                </p>
                <p className="text-xs text-slate-500 mt-1 font-light">
                  über alle Giveaways
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl hover:shadow-pink-500/10 transition-all duration-300">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <CardTitle className="text-white text-sm font-semibold tracking-tight">
                    Beendete Giveaways
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-400">
                  {endedGiveaways.length}
                </p>
                <p className="text-xs text-slate-500 mt-1 font-light">
                  abgeschlossene Gewinnspiele
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Aktive Giveaways Liste - für ALLE sichtbar */}
        {allActiveGiveaways.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
              <Timer className="w-5 h-5 text-emerald-400" />
              Aktive Giveaways
            </h2>
            {allActiveGiveaways.map((giveaway) => {
              const hasParticipated = hasUserParticipated(giveaway);
              const isGiveawayOwner = giveaway.createdBy === currentUserId;
              const participantCount = giveaway.participants?.length || 0;

              return (
                <Card
                  key={giveaway.id}
                  className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden hover:shadow-pink-500/10 transition-all duration-300"
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between flex-wrap gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <h3 className="text-xl font-semibold text-white">
                            {giveaway.title}
                          </h3>
                          {getStatusBadge(giveaway.status, giveaway.endDate)}
                          <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                            <Clock className="w-3 h-3 mr-1" />
                            Endet in: {getRemainingTime(giveaway.endDate)}
                          </Badge>
                          {isGiveawayOwner && (
                            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                              <Crown className="w-3 h-3 mr-1" />
                              Dein Giveaway
                            </Badge>
                          )}
                        </div>
                        <p className="text-slate-400 mb-3">
                          {giveaway.description}
                        </p>
                        <div className="flex flex-wrap gap-4 text-sm">
                          <div className="flex items-center gap-1 text-pink-400">
                            <Award className="w-4 h-4" />
                            <span>{giveaway.prize}</span>
                          </div>
                          <div className="flex items-center gap-1 text-cyan-400">
                            <Users className="w-4 h-4" />
                            <span>{participantCount} Teilnehmer</span>
                          </div>
                          <div className="flex items-center gap-1 text-amber-400">
                            <CalendarDays className="w-4 h-4" />
                            <span>
                              Endet:{" "}
                              {new Date(giveaway.endDate).toLocaleDateString()}{" "}
                              um{" "}
                              {new Date(giveaway.endDate).toLocaleTimeString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-emerald-400">
                            <Ticket className="w-4 h-4" />
                            <span>{giveaway.winnerCount} Gewinner</span>
                          </div>
                        </div>
                        {giveaway.requirements &&
                          giveaway.requirements.length > 0 && (
                            <div className="mt-3">
                              <p className="text-xs text-slate-500 mb-1">
                                Teilnahmebedingungen:
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {giveaway.requirements.map((req, idx) => (
                                  <Badge
                                    key={idx}
                                    variant="outline"
                                    className="border-white/20 text-slate-400"
                                  >
                                    • {req}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                      <div className="flex gap-2">
                        {isOwner && isGiveawayOwner && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(giveaway)}
                              className="border-white/10 hover:bg-white/10"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedGiveaway(giveaway);
                                setIsDeleteDialogOpen(true);
                              }}
                              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          onClick={() => openJoinDialog(giveaway)}
                          disabled={
                            hasParticipated ||
                            new Date(giveaway.endDate) < new Date()
                          }
                          className={`bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 ${
                            hasParticipated
                              ? "opacity-50 cursor-not-allowed"
                              : ""
                          }`}
                        >
                          {hasParticipated ? (
                            <>
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Bereits teilgenommen
                            </>
                          ) : (
                            <>
                              <Ticket className="w-4 h-4 mr-2" />
                              Teilnehmen
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="relative w-20 h-20 mx-auto mb-4">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 blur-2xl opacity-60 animate-pulse" />
              <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-pink-500/20 to-rose-500/20 flex items-center justify-center border border-pink-500/30">
                <Gift className="w-8 h-8 text-pink-400" />
              </div>
            </div>
            <p className="text-slate-400 font-medium text-lg">
              Keine aktiven Giveaways
            </p>
            <p className="text-sm text-slate-500 mt-2 font-light">
              {isOwner
                ? "Klicke auf 'Giveaway erstellen', um dein erstes Gewinnspiel zu starten!"
                : "Der Owner hat noch keine Giveaways erstellt. Schau später wieder vorbei!"}
            </p>
          </div>
        )}

        {/* Beendete Giveaways - für ALLE sichtbar */}
        {endedGiveaways.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-slate-400" />
              Beendete Giveaways
            </h2>
            {endedGiveaways.map((giveaway) => {
              const participantCount = giveaway.participants?.length || 0;
              const isGiveawayOwner = giveaway.createdBy === currentUserId;

              return (
                <Card
                  key={giveaway.id}
                  className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden opacity-75"
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold text-white">
                            {giveaway.title}
                          </h3>
                          {getStatusBadge(giveaway.status, giveaway.endDate)}
                        </div>
                        <p className="text-slate-400 mb-3">
                          {giveaway.description}
                        </p>
                        <div className="flex flex-wrap gap-4 text-sm">
                          <div className="flex items-center gap-1 text-pink-400">
                            <Award className="w-4 h-4" />
                            <span>{giveaway.prize}</span>
                          </div>
                          <div className="flex items-center gap-1 text-cyan-400">
                            <Users className="w-4 h-4" />
                            <span>{participantCount} Teilnehmer</span>
                          </div>
                          <div className="flex items-center gap-1 text-amber-400">
                            <CalendarDays className="w-4 h-4" />
                            <span>
                              Beendet am:{" "}
                              {new Date(giveaway.endDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      {isOwner && isGiveawayOwner && (
                        <div className="flex gap-2 ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(giveaway)}
                            className="border-white/10 hover:bg-white/10"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedGiveaway(giveaway);
                              setIsDeleteDialogOpen(true);
                            }}
                            className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-slate-900 border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-pink-400 to-rose-400 bg-clip-text text-transparent">
              Giveaway bearbeiten
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Bearbeite die Details des Gewinnspiels
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Titel *</Label>
              <Input
                id="edit-title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Beschreibung *</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="bg-white/5 border-white/10 text-white"
                rows={3}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-prize">Preis *</Label>
                <Input
                  id="edit-prize"
                  value={formData.prize}
                  onChange={(e) =>
                    setFormData({ ...formData, prize: e.target.value })
                  }
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-winnerCount">Anzahl Gewinner *</Label>
                <Input
                  id="edit-winnerCount"
                  type="number"
                  min="1"
                  value={formData.winnerCount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      winnerCount: parseInt(e.target.value),
                    })
                  }
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: GiveawayStatus) =>
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10 text-white">
                  <SelectItem value="active">Aktiv</SelectItem>
                  <SelectItem value="draft">Entwurf</SelectItem>
                  <SelectItem value="ended">Beendet</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
              className="border-white/10"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleEditGiveaway}
              className="bg-gradient-to-r from-pink-500 to-rose-500"
            >
              Speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="bg-slate-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-red-400">
              Giveaway löschen
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Bist du sicher, dass du dieses Giveaway löschen möchtest? Diese
              Aktion kann nicht rückgängig gemacht werden.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
              className="border-white/10"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleDeleteGiveaway}
              className="bg-red-500 hover:bg-red-600"
            >
              Löschen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Join Dialog */}
      <Dialog open={isJoinDialogOpen} onOpenChange={setIsJoinDialogOpen}>
        <DialogContent className="bg-slate-900 border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold bg-gradient-to-r from-pink-400 to-rose-400 bg-clip-text text-transparent">
              An Giveaway teilnehmen
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedJoinGiveaway?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {joinSuccess ? (
              <div className="bg-emerald-500/20 border border-emerald-500/30 rounded-lg p-4 text-center">
                <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-emerald-400 font-medium">{joinSuccess}</p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="join-discordName">
                    Dein Discord Benutzername *
                  </Label>
                  <Input
                    id="join-discordName"
                    value={joinDiscordName}
                    onChange={(e) => setJoinDiscordName(e.target.value)}
                    className="bg-white/5 border-white/10 text-white"
                    placeholder="Benutzername#1234"
                    disabled={isJoining}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="join-discordId">
                    Deine Discord User ID *
                  </Label>
                  <Input
                    id="join-discordId"
                    value={joinDiscordId}
                    onChange={(e) => setJoinDiscordId(e.target.value)}
                    className="bg-white/5 border-white/10 text-white"
                    placeholder="123456789012345678"
                    disabled={isJoining}
                  />
                </div>
                {selectedJoinGiveaway?.requirements &&
                  selectedJoinGiveaway.requirements.length > 0 && (
                    <div className="bg-white/5 rounded-lg p-3">
                      <p className="text-sm text-slate-400 mb-2">
                        Teilnahmebedingungen:
                      </p>
                      <ul className="text-xs text-slate-500 space-y-1">
                        {selectedJoinGiveaway.requirements.map((req, idx) => (
                          <li key={idx}>• {req}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                {joinError && (
                  <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
                    <p className="text-red-400 text-sm">{joinError}</p>
                  </div>
                )}
              </>
            )}
          </div>
          <DialogFooter>
            {!joinSuccess && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setIsJoinDialogOpen(false)}
                  className="border-white/10"
                  disabled={isJoining}
                >
                  Abbrechen
                </Button>
                <Button
                  onClick={handleJoinGiveaway}
                  disabled={isJoining}
                  className="bg-gradient-to-r from-pink-500 to-rose-500"
                >
                  {isJoining ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Wird bearbeitet...
                    </>
                  ) : (
                    <>
                      <Ticket className="w-4 h-4 mr-2" />
                      Teilnehmen
                    </>
                  )}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
