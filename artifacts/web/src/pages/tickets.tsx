import { useState } from "react";
import {
  useListTickets,
  useCreateTicket,
  useGetTicket,
  usePostTicketMessage,
  useClaimTicket,
  useCloseTicket,
  useReopenTicket,
  useDeleteTicket,
  type Ticket,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListTicketsQueryKey,
  getGetTicketQueryKey,
} from "@workspace/api-client-react";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { useRole } from "@/hooks/use-role";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import {
  Ticket as TicketIcon,
  Plus,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  Trash2,
  ChevronLeft,
  Send,
  Shield,
  Lock,
  Unlock,
  Search,
  Filter,
  Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

type TicketStatus = "open" | "claimed" | "closed";
type FilterStatus = "all" | TicketStatus;

const STATUS_CONFIG: Record<
  TicketStatus,
  {
    label: string;
    color: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  open: {
    label: "Offen",
    color: "text-emerald-400 bg-emerald-500/20 border-emerald-500/30",
    icon: Clock,
  },
  claimed: {
    label: "Bearbeitung",
    color: "text-amber-400 bg-amber-500/20 border-amber-500/30",
    icon: Shield,
  },
  closed: {
    label: "Geschlossen",
    color: "text-slate-400 bg-white/5 border-white/10",
    icon: XCircle,
  },
};

function StatusBadge({ status }: { status: TicketStatus }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <Badge
      className={`flex items-center gap-1 text-xs font-semibold border px-2 py-0.5 ${cfg.color}`}
    >
      <Icon className="w-3 h-3" />
      {cfg.label}
    </Badge>
  );
}

function timeAgo(dateStr: string | Date): string {
  const date = new Date(dateStr);
  const now = Date.now();
  const diff = Math.floor((now - date.getTime()) / 1000);
  if (diff < 60) return "Gerade eben";
  if (diff < 3600) return `vor ${Math.floor(diff / 60)} Min.`;
  if (diff < 86400) return `vor ${Math.floor(diff / 3600)} Std.`;
  return `vor ${Math.floor(diff / 86400)} Tag(en)`;
}

// Funktion zum Senden einer Discord-Benachrichtigung
async function sendDiscordNotification(
  userId: string,
  ticketTitle: string,
  ticketId: number,
  reason: string | undefined,
): Promise<boolean> {
  try {
    const response = await fetch("/api/discord/send-ticket-notification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId,
        ticketId,
        ticketTitle,
        reason: reason || "Kein Grund angegeben",
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export default function Tickets() {
  const { data: auth } = useGetCurrentUser();
  const { role, canManage, canDelete } = useRole();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTicketId, setActiveTicketId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showClose, setShowClose] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [closeReason, setCloseReason] = useState("");
  const [msgContent, setMsgContent] = useState("");
  const [isNotifying, setIsNotifying] = useState(false);

  const { data: listData, isLoading: listLoading } = useListTickets();
  const { data: detailData, isLoading: detailLoading } = useGetTicket(
    activeTicketId ?? 0,
    {
      query: {
        queryKey: getGetTicketQueryKey(activeTicketId ?? 0),
        enabled: activeTicketId !== null,
      },
    },
  );

  const createMut = useCreateTicket();
  const msgMut = usePostTicketMessage();
  const claimMut = useClaimTicket();
  const closeMut = useCloseTicket();
  const reopenMut = useReopenTicket();
  const deleteMut = useDeleteTicket();

  function invalidateList() {
    queryClient.invalidateQueries({ queryKey: getListTicketsQueryKey() });
  }
  function invalidateDetail(id: number) {
    queryClient.invalidateQueries({ queryKey: getGetTicketQueryKey(id) });
  }

  async function handleCreate() {
    if (!newTitle.trim() || !newDesc.trim()) return;
    try {
      await createMut.mutateAsync({
        data: { title: newTitle.trim(), description: newDesc.trim() },
      });
      setNewTitle("");
      setNewDesc("");
      setShowCreate(false);
      invalidateList();
      toast({
        title: "Ticket erstellt",
        description: "Dein Ticket wurde erfolgreich erstellt.",
      });
    } catch {
      toast({
        title: "Fehler",
        description: "Ticket konnte nicht erstellt werden.",
        variant: "destructive",
      });
    }
  }

  async function handleSendMessage() {
    if (!msgContent.trim() || !activeTicketId) return;
    try {
      await msgMut.mutateAsync({
        id: activeTicketId,
        data: { content: msgContent.trim() },
      });
      setMsgContent("");
      invalidateDetail(activeTicketId);
    } catch {
      toast({
        title: "Fehler",
        description: "Nachricht konnte nicht gesendet werden.",
        variant: "destructive",
      });
    }
  }

  async function handleClaim(id: number) {
    try {
      await claimMut.mutateAsync({ id });
      invalidateList();
      invalidateDetail(id);
      toast({ title: "Ticket übernommen" });
    } catch {
      toast({ title: "Fehler", variant: "destructive" });
    }
  }

  async function handleClose(id: number) {
    setIsNotifying(true);
    try {
      // Erst das Ticket schließen
      await closeMut.mutateAsync({
        id,
        data: { reason: closeReason || undefined },
      });

      // Hole die Ticket-Details für die Benachrichtigung
      const ticketDetail = detailData?.ticket;
      const creatorId = ticketDetail?.createdByUserId;
      const ticketTitle = ticketDetail?.title || "Unbekanntes Ticket";

      // Discord-Benachrichtigung senden (wenn Creator existiert und nicht der Schließer ist)
      if (creatorId && creatorId !== auth?.user?.id) {
        const notified = await sendDiscordNotification(
          creatorId,
          ticketTitle,
          id,
          closeReason,
        );
        if (notified) {
          toast({
            title: "Ticket geschlossen",
            description: "Der Benutzer wurde über Discord benachrichtigt.",
          });
        } else {
          toast({
            title: "Ticket geschlossen",
            description:
              "Ticket geschlossen, aber Discord-Benachrichtigung fehlgeschlagen.",
            variant: "destructive",
          });
        }
      } else {
        toast({ title: "Ticket geschlossen" });
      }

      setCloseReason("");
      setShowClose(false);
      invalidateList();
      invalidateDetail(id);
    } catch {
      toast({
        title: "Fehler",
        description: "Ticket konnte nicht geschlossen werden.",
        variant: "destructive",
      });
    } finally {
      setIsNotifying(false);
    }
  }

  async function handleReopen(id: number) {
    try {
      await reopenMut.mutateAsync({ id });
      invalidateList();
      invalidateDetail(id);
      toast({ title: "Ticket wieder geöffnet" });
    } catch {
      toast({ title: "Fehler", variant: "destructive" });
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteMut.mutateAsync({ id });
      if (activeTicketId === id) setActiveTicketId(null);
      invalidateList();
      toast({ title: "Ticket gelöscht" });
    } catch {
      toast({ title: "Fehler", variant: "destructive" });
    }
  }

  const tickets = listData?.tickets ?? [];
  const filtered = tickets.filter((t) => {
    const statusMatch = filterStatus === "all" || t.status === filterStatus;
    const searchMatch =
      !searchQuery ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase());
    return statusMatch && searchMatch;
  });

  const openCount = tickets.filter((t) => t.status === "open").length;
  const claimedCount = tickets.filter((t) => t.status === "claimed").length;
  const closedCount = tickets.filter((t) => t.status === "closed").length;

  const activeTicket = detailData?.ticket;
  const activeMessages = detailData?.messages ?? [];

  if (activeTicketId !== null) {
    return (
      <div className="relative min-h-[calc(100vh-8rem)]">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-600/10 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/15 rounded-full blur-[120px] animate-pulse delay-700" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-6">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActiveTicketId(null)}
              className="text-slate-400 hover:text-white hover:bg-white/10"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Zurück
            </Button>
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <TicketIcon className="w-4 h-4" />
              <span className="font-mono">
                #T{activeTicketId.toString().padStart(4, "0")}
              </span>
            </div>
            {activeTicket && (
              <StatusBadge status={activeTicket.status as TicketStatus} />
            )}
          </div>

          {detailLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
            </div>
          ) : activeTicket ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 flex flex-col gap-4">
                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-amber-500 via-purple-500 to-cyan-500 animate-gradient-shift" />
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-xl">
                      {activeTicket.title}
                    </CardTitle>
                    <CardDescription className="text-slate-400 flex items-center gap-2">
                      <User className="w-3 h-3" />
                      Erstellt von {activeTicket.createdByUsername} ·{" "}
                      {timeAgo(activeTicket.createdAt)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-300 text-sm leading-relaxed bg-white/5 rounded-xl p-4 border border-white/10">
                      {activeTicket.description}
                    </p>
                    {activeTicket.claimedByUsername && (
                      <p className="text-xs text-amber-400 mt-3 flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        Bearbeitet von {activeTicket.claimedByUsername}
                      </p>
                    )}
                    {activeTicket.closedReason && (
                      <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        Schließungsgrund: {activeTicket.closedReason}
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative flex-1">
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-cyan-400" />
                      Nachrichten ({activeMessages.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-1 mb-4">
                      {activeMessages.length === 0 ? (
                        <p className="text-slate-500 text-sm text-center py-8">
                          Noch keine Nachrichten
                        </p>
                      ) : (
                        activeMessages.map((msg) => {
                          const isMe = msg.userId === auth?.user?.id;
                          return (
                            <div
                              key={msg.id}
                              className={cn(
                                "flex gap-3",
                                isMe && "flex-row-reverse",
                              )}
                            >
                              <Avatar className="w-8 h-8 flex-shrink-0">
                                <AvatarFallback
                                  className={cn(
                                    "text-xs font-bold",
                                    isMe
                                      ? "bg-gradient-to-br from-purple-500 to-cyan-500"
                                      : "bg-white/10",
                                  )}
                                >
                                  {msg.username.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div
                                className={cn(
                                  "flex flex-col max-w-[75%]",
                                  isMe && "items-end",
                                )}
                              >
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs text-slate-500 font-mono">
                                    {msg.username}
                                  </span>
                                  <span className="text-xs text-slate-600">
                                    {timeAgo(msg.createdAt)}
                                  </span>
                                </div>
                                <div
                                  className={cn(
                                    "px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                                    isMe
                                      ? "bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/30 text-white rounded-tr-sm"
                                      : "bg-white/10 text-slate-200 rounded-tl-sm",
                                  )}
                                >
                                  {msg.content}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {activeTicket.status !== "closed" && (
                      <div className="flex gap-2">
                        <Input
                          value={msgContent}
                          onChange={(e) => setMsgContent(e.target.value)}
                          placeholder="Nachricht schreiben..."
                          className="bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                        />
                        <Button
                          onClick={handleSendMessage}
                          disabled={!msgContent.trim() || msgMut.isPending}
                          className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-600 hover:to-cyan-600 text-white border-0"
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="flex flex-col gap-4">
                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-base">
                      Aktionen
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {canManage && activeTicket.status === "open" && (
                      <Button
                        onClick={() => handleClaim(activeTicketId)}
                        disabled={claimMut.isPending}
                        className="w-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30"
                        variant="outline"
                      >
                        <Shield className="w-4 h-4 mr-2" />
                        Übernehmen
                      </Button>
                    )}
                    {canManage && activeTicket.status !== "closed" && (
                      <Button
                        onClick={() => setShowClose(true)}
                        disabled={closeMut.isPending || isNotifying}
                        className="w-full bg-slate-500/20 hover:bg-slate-500/30 text-slate-300 border border-white/10"
                        variant="outline"
                      >
                        <Lock className="w-4 h-4 mr-2" />
                        {isNotifying ? "Benachrichtige..." : "Schließen"}
                      </Button>
                    )}
                    {canManage && activeTicket.status === "closed" && (
                      <Button
                        onClick={() => handleReopen(activeTicketId)}
                        disabled={reopenMut.isPending}
                        className="w-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30"
                        variant="outline"
                      >
                        <Unlock className="w-4 h-4 mr-2" />
                        Wieder öffnen
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        onClick={() => handleDelete(activeTicketId)}
                        disabled={deleteMut.isPending}
                        className="w-full bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30"
                        variant="outline"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Löschen
                      </Button>
                    )}
                    {!canManage &&
                      !canDelete &&
                      activeTicket.status === "closed" && (
                        <p className="text-xs text-slate-500 text-center py-2">
                          Ticket ist geschlossen
                        </p>
                      )}
                    {!canManage &&
                      !canDelete &&
                      activeTicket.status !== "closed" && (
                        <p className="text-xs text-slate-500 text-center py-2">
                          Schreibe eine Nachricht zur Kommunikation
                        </p>
                      )}
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-base flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-400" />
                      Benachrichtigung
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p className="text-slate-400 text-xs">
                      Beim Schließen des Tickets wird der Ersteller automatisch
                      über Discord benachrichtigt.
                    </p>
                    <div className="flex items-center gap-2 text-emerald-400/70 text-xs">
                      <CheckCircle2 className="w-3 h-3" />
                      Discord DM Benachrichtigung aktiv
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative">
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 animate-gradient-shift" />
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white text-base">
                      Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Status</span>
                      <StatusBadge
                        status={activeTicket.status as TicketStatus}
                      />
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Ersteller</span>
                      <span className="text-white font-mono text-xs">
                        {activeTicket.createdByUsername}
                      </span>
                    </div>
                    {activeTicket.claimedByUsername && (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400">Bearbeiter</span>
                        <span className="text-amber-400 font-mono text-xs">
                          {activeTicket.claimedByUsername}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Erstellt</span>
                      <span className="text-white text-xs">
                        {timeAgo(activeTicket.createdAt)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Nachrichten</span>
                      <span className="text-white">
                        {activeMessages.length}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          ) : null}
        </div>

        <Dialog open={showClose} onOpenChange={setShowClose}>
          <DialogContent className="bg-slate-900 border-white/10 text-white">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-400" />
                Ticket schließen
              </DialogTitle>
            </DialogHeader>
            <div className="py-2 space-y-4">
              <div>
                <label className="text-sm text-slate-400 mb-2 block">
                  Grund (optional)
                </label>
                <Textarea
                  value={closeReason}
                  onChange={(e) => setCloseReason(e.target.value)}
                  placeholder="Grund für die Schließung..."
                  className="bg-white/5 border-white/10 text-white placeholder:text-slate-500 resize-none"
                  rows={3}
                />
              </div>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                <div className="flex items-center gap-2 text-amber-400 text-sm">
                  <Bell className="w-4 h-4" />
                  <span className="font-medium">Benachrichtigung</span>
                </div>
                <p className="text-slate-400 text-xs mt-1">
                  Der Ersteller des Tickets wird automatisch per
                  Discord-Direktnachricht über die Schließung informiert.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="ghost"
                onClick={() => setShowClose(false)}
                className="text-slate-400 hover:text-white"
              >
                Abbrechen
              </Button>
              <Button
                onClick={() => activeTicketId && handleClose(activeTicketId)}
                disabled={isNotifying}
                className="bg-gradient-to-r from-amber-500 to-purple-500 hover:from-amber-600 hover:to-purple-600 text-white border-0"
              >
                {isNotifying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Benachrichtige...
                  </>
                ) : (
                  <>Schließen & Benachrichtigen</>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <style>{`
          @keyframes gradient-shift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          .animate-gradient-shift { background-size: 200% auto; animation: gradient-shift 3s linear infinite; }
        `}</style>
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-600/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/15 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500/20 to-purple-500/20">
                <TicketIcon className="w-6 h-6 text-amber-400" />
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent font-serif">
                Tickets
              </h1>
            </div>
            <p className="text-slate-400 font-light ml-11">
              {role === "member"
                ? "Erstelle und verwalte deine Support-Tickets"
                : "Alle Tickets auf einen Blick"}
            </p>
          </div>
          <Button
            onClick={() => setShowCreate(true)}
            className="bg-gradient-to-r from-amber-500 to-purple-500 hover:from-amber-600 hover:to-purple-600 text-white border-0 shadow-lg shadow-amber-500/20"
          >
            <Plus className="w-4 h-4 mr-2" />
            Neues Ticket
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            {
              label: "Offen",
              count: openCount,
              color: "text-emerald-400",
              bg: "bg-emerald-500/10 border-emerald-500/20",
              icon: Clock,
            },
            {
              label: "In Bearbeitung",
              count: claimedCount,
              color: "text-amber-400",
              bg: "bg-amber-500/10 border-amber-500/20",
              icon: Shield,
            },
            {
              label: "Geschlossen",
              count: closedCount,
              color: "text-slate-400",
              bg: "bg-white/5 border-white/10",
              icon: CheckCircle2,
            },
          ].map(({ label, count, color, bg, icon: Icon }) => (
            <Card
              key={label}
              className={`${bg} backdrop-blur-xl border shadow-xl overflow-hidden relative`}
            >
              <CardContent className="p-4 flex items-center gap-3">
                <Icon className={`w-8 h-8 ${color}`} />
                <div>
                  <p className={`text-2xl font-bold ${color}`}>{count}</p>
                  <p className="text-xs text-slate-400">{label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tickets durchsuchen..."
              className="pl-9 bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50"
            />
          </div>
          <div className="flex gap-1">
            {(["all", "open", "claimed", "closed"] as FilterStatus[]).map(
              (s) => (
                <Button
                  key={s}
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilterStatus(s)}
                  className={cn(
                    "text-xs",
                    filterStatus === s
                      ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                      : "text-slate-400 hover:text-white hover:bg-white/10",
                  )}
                >
                  <Filter className="w-3 h-3 mr-1" />
                  {s === "all" ? "Alle" : STATUS_CONFIG[s].label}
                </Button>
              ),
            )}
          </div>
        </div>

        {listLoading ? (
          <div className="flex items-center justify-center h-48">
            <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <Card className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl">
            <CardContent className="p-12 text-center">
              <TicketIcon className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg font-medium">
                Keine Tickets gefunden
              </p>
              <p className="text-slate-500 text-sm mt-1">
                {tickets.length === 0
                  ? "Erstelle dein erstes Ticket mit dem Button oben."
                  : "Passe den Filter an."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((ticket: Ticket) => (
              <Card
                key={ticket.id}
                className="bg-white/5 backdrop-blur-xl border-white/10 shadow-xl overflow-hidden relative hover:bg-white/8 hover:border-purple-500/20 transition-all duration-200 cursor-pointer group"
                onClick={() => setActiveTicketId(ticket.id)}
              >
                <div className="absolute top-0 left-0 bottom-0 w-[2px] bg-gradient-to-b from-amber-500/50 to-purple-500/50 opacity-0 group-hover:opacity-100 transition-opacity" />
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="mt-0.5 p-1.5 rounded-lg bg-white/5">
                        <TicketIcon className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs text-slate-500 font-mono">
                            #T{ticket.id.toString().padStart(4, "0")}
                          </span>
                          <StatusBadge status={ticket.status as TicketStatus} />
                          {ticket.claimedByUsername && (
                            <span className="text-xs text-amber-400/70 flex items-center gap-1">
                              <Shield className="w-3 h-3" />
                              {ticket.claimedByUsername}
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-white truncate group-hover:text-purple-300 transition-colors">
                          {ticket.title}
                        </h3>
                        <p className="text-sm text-slate-400 line-clamp-1 mt-0.5">
                          {ticket.description}
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-slate-500">
                        {timeAgo(ticket.createdAt)}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 flex items-center gap-1 justify-end">
                        <User className="w-3 h-3" />
                        {ticket.createdByUsername}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="bg-slate-900 border-white/10 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TicketIcon className="w-5 h-5 text-amber-400" />
              Neues Ticket erstellen
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Titel *
              </label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Kurze Beschreibung des Problems..."
                className="bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50"
                maxLength={100}
              />
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Beschreibung *
              </label>
              <Textarea
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Beschreibe dein Anliegen ausführlich..."
                className="bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus:border-purple-500/50 resize-none"
                rows={5}
                maxLength={2000}
              />
              <p className="text-xs text-slate-500 mt-1 text-right">
                {newDesc.length}/2000
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setShowCreate(false)}
              className="text-slate-400 hover:text-white"
            >
              Abbrechen
            </Button>
            <Button
              onClick={handleCreate}
              disabled={
                !newTitle.trim() || !newDesc.trim() || createMut.isPending
              }
              className="bg-gradient-to-r from-amber-500 to-purple-500 hover:from-amber-600 hover:to-purple-600 text-white border-0"
            >
              <Plus className="w-4 h-4 mr-2" />
              Ticket erstellen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <style>{`
        @keyframes gradient-shift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient-shift { background-size: 200% auto; animation: gradient-shift 3s linear infinite; }
      `}</style>
    </div>
  );
}
