import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, ticketsTable, ticketMessagesTable } from "@workspace/db";
import { type AuthedRequest } from "../lib/auth";

const router: IRouter = Router();

type Role = "owner" | "dev" | "mod" | "member";

function getRole(req: AuthedRequest): Role {
  return (req as AuthedRequest & { userRole?: Role }).userRole ?? "member";
}

function canManage(role: Role): boolean {
  return role === "owner" || role === "dev" || role === "mod";
}

function canDelete(role: Role): boolean {
  return role === "owner" || role === "dev";
}

function requireAuth(req: AuthedRequest, res: import("express").Response): boolean {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Nicht authentifiziert" });
    return false;
  }
  return true;
}

router.get("/tickets", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const role = getRole(req);
  const rows = await db
    .select()
    .from(ticketsTable)
    .orderBy(desc(ticketsTable.createdAt));
  const tickets = role === "member"
    ? rows.filter((t) => t.createdByUserId === req.sessionUser!.id)
    : rows;
  res.json({ tickets });
});

router.post("/tickets", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const { guildId, title, description } = req.body ?? {};
  if (typeof title !== "string" || !title.trim()) {
    res.status(400).json({ error: "Titel erforderlich" });
    return;
  }
  if (typeof description !== "string" || !description.trim()) {
    res.status(400).json({ error: "Beschreibung erforderlich" });
    return;
  }
  const effectiveGuildId = typeof guildId === "string" ? guildId : "global";
  const [ticket] = await db
    .insert(ticketsTable)
    .values({
      guildId: effectiveGuildId,
      title: title.trim(),
      description: description.trim(),
      status: "open",
      createdByUserId: req.sessionUser!.id,
      createdByUsername: req.sessionUser!.username,
    })
    .returning();
  await db.insert(ticketMessagesTable).values({
    ticketId: ticket!.id,
    userId: req.sessionUser!.id,
    username: req.sessionUser!.username,
    content: description.trim(),
  });
  res.status(201).json({ ticket });
});

router.get("/tickets/:id", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const id = parseInt(String(req.params["id"] ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Ungültige ID" }); return; }
  const [ticket] = await db.select().from(ticketsTable).where(eq(ticketsTable.id, id));
  if (!ticket) { res.status(404).json({ error: "Ticket nicht gefunden" }); return; }
  const role = getRole(req);
  if (role === "member" && ticket.createdByUserId !== req.sessionUser!.id) {
    res.status(403).json({ error: "Kein Zugriff" }); return;
  }
  const messages = await db
    .select()
    .from(ticketMessagesTable)
    .where(eq(ticketMessagesTable.ticketId, id))
    .orderBy(ticketMessagesTable.createdAt);
  res.json({ ticket, messages });
});

router.post("/tickets/:id/messages", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const id = parseInt(String(req.params["id"] ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Ungültige ID" }); return; }
  const [ticket] = await db.select().from(ticketsTable).where(eq(ticketsTable.id, id));
  if (!ticket) { res.status(404).json({ error: "Ticket nicht gefunden" }); return; }
  if (ticket.status === "closed") { res.status(400).json({ error: "Ticket ist geschlossen" }); return; }
  const role = getRole(req);
  if (role === "member" && ticket.createdByUserId !== req.sessionUser!.id) {
    res.status(403).json({ error: "Kein Zugriff" }); return;
  }
  const { content } = req.body ?? {};
  if (typeof content !== "string" || !content.trim()) {
    res.status(400).json({ error: "Nachricht erforderlich" }); return;
  }
  const [msg] = await db.insert(ticketMessagesTable).values({
    ticketId: id,
    userId: req.sessionUser!.id,
    username: req.sessionUser!.username,
    content: content.trim(),
  }).returning();
  await db.update(ticketsTable).set({ updatedAt: new Date() }).where(eq(ticketsTable.id, id));
  res.status(201).json({ message: msg });
});

router.post("/tickets/:id/claim", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const role = getRole(req);
  if (!canManage(role)) { res.status(403).json({ error: "Keine Berechtigung" }); return; }
  const id = parseInt(String(req.params["id"] ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Ungültige ID" }); return; }
  const [ticket] = await db.select().from(ticketsTable).where(eq(ticketsTable.id, id));
  if (!ticket) { res.status(404).json({ error: "Ticket nicht gefunden" }); return; }
  await db.update(ticketsTable).set({
    status: "claimed",
    claimedByUserId: req.sessionUser!.id,
    claimedByUsername: req.sessionUser!.username,
    updatedAt: new Date(),
  }).where(eq(ticketsTable.id, id));
  res.json({ ok: true });
});

router.post("/tickets/:id/close", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const role = getRole(req);
  if (!canManage(role)) { res.status(403).json({ error: "Keine Berechtigung" }); return; }
  const id = parseInt(String(req.params["id"] ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Ungültige ID" }); return; }
  const { reason } = req.body ?? {};
  await db.update(ticketsTable).set({
    status: "closed",
    closedReason: typeof reason === "string" ? reason.trim() : null,
    closedAt: new Date(),
    updatedAt: new Date(),
  }).where(eq(ticketsTable.id, id));
  res.json({ ok: true });
});

router.post("/tickets/:id/reopen", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const role = getRole(req);
  if (!canManage(role)) { res.status(403).json({ error: "Keine Berechtigung" }); return; }
  const id = parseInt(String(req.params["id"] ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Ungültige ID" }); return; }
  await db.update(ticketsTable).set({
    status: "open",
    closedReason: null,
    closedAt: null,
    claimedByUserId: null,
    claimedByUsername: null,
    updatedAt: new Date(),
  }).where(eq(ticketsTable.id, id));
  res.json({ ok: true });
});

router.delete("/tickets/:id", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const role = getRole(req);
  if (!canDelete(role)) { res.status(403).json({ error: "Keine Berechtigung" }); return; }
  const id = parseInt(String(req.params["id"] ?? ""), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Ungültige ID" }); return; }
  await db.delete(ticketMessagesTable).where(eq(ticketMessagesTable.ticketId, id));
  await db.delete(ticketsTable).where(eq(ticketsTable.id, id));
  res.json({ ok: true });
});

export default router;
