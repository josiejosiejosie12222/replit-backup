import { Router, type IRouter } from "express";
import { type AuthedRequest } from "../lib/auth";
import {
  botJoinChannel,
  botLeave,
  botPause,
  botPlay,
  botRemoveQueueItem,
  botResume,
  botSetVolume,
  botSkip,
  botStop,
  getBotStatus,
  searchYouTube,
  COMMAND_LIST,
} from "../lib/discordBot";

const router: IRouter = Router();

function requireAuth(req: AuthedRequest): { ok: true; username: string; userId: string } | { ok: false } {
  if (!req.sessionUser) return { ok: false };
  return { ok: true, username: req.sessionUser.username, userId: req.sessionUser.id };
}

router.get("/bot/status/:guildId", (req: AuthedRequest, res): void => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const guildId = Array.isArray(req.params["guildId"])
    ? req.params["guildId"][0]
    : req.params["guildId"];
  if (!guildId) {
    res.status(400).json({ error: "Invalid guild" });
    return;
  }
  res.json(getBotStatus(guildId));
});

router.post("/bot/join", async (req: AuthedRequest, res): Promise<void> => {
  const auth = requireAuth(req);
  if (!auth.ok) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId, channelId } = req.body ?? {};
  if (typeof guildId !== "string" || typeof channelId !== "string") {
    res.status(400).json({ error: "guildId and channelId required" });
    return;
  }
  const r = await botJoinChannel(guildId, channelId, auth.username, auth.userId);
  if (!r.ok) {
    res.status(400).json({ ok: false, error: r.message });
    return;
  }
  res.json({ ok: true });
});

router.post("/bot/leave", async (req: AuthedRequest, res): Promise<void> => {
  const auth = requireAuth(req);
  if (!auth.ok) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId } = req.body ?? {};
  if (typeof guildId !== "string") {
    res.status(400).json({ error: "guildId required" });
    return;
  }
  await botLeave(guildId, auth.username, auth.userId);
  res.json({ ok: true });
});

router.post("/bot/play", async (req: AuthedRequest, res): Promise<void> => {
  const auth = requireAuth(req);
  if (!auth.ok) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId, query, channelId } = req.body ?? {};
  if (typeof guildId !== "string" || typeof query !== "string" || query.trim() === "") {
    res.status(400).json({ error: "guildId and query required" });
    return;
  }
  const r = await botPlay(
    guildId,
    query,
    auth.username,
    auth.userId,
    typeof channelId === "string" ? channelId : null,
  );
  res.json({
    ok: r.ok,
    track: r.track,
    queuePosition: r.queuePosition,
    message: r.message,
  });
});

router.post("/bot/pause", (req: AuthedRequest, res): void => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId } = req.body ?? {};
  if (typeof guildId !== "string") {
    res.status(400).json({ error: "guildId required" });
    return;
  }
  res.json({ ok: botPause(guildId) });
});

router.post("/bot/resume", (req: AuthedRequest, res): void => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId } = req.body ?? {};
  if (typeof guildId !== "string") {
    res.status(400).json({ error: "guildId required" });
    return;
  }
  res.json({ ok: botResume(guildId) });
});

router.post("/bot/skip", (req: AuthedRequest, res): void => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId } = req.body ?? {};
  if (typeof guildId !== "string") {
    res.status(400).json({ error: "guildId required" });
    return;
  }
  res.json({ ok: botSkip(guildId) });
});

router.post("/bot/stop", (req: AuthedRequest, res): void => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId } = req.body ?? {};
  if (typeof guildId !== "string") {
    res.status(400).json({ error: "guildId required" });
    return;
  }
  res.json({ ok: botStop(guildId) });
});

router.post("/bot/queue/remove", (req: AuthedRequest, res): void => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId, trackId } = req.body ?? {};
  if (typeof guildId !== "string" || typeof trackId !== "string") {
    res.status(400).json({ error: "guildId and trackId required" });
    return;
  }
  res.json({ ok: botRemoveQueueItem(guildId, trackId) });
});

router.post("/bot/volume", (req: AuthedRequest, res): void => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { guildId, volume } = req.body ?? {};
  if (typeof guildId !== "string" || typeof volume !== "number") {
    res.status(400).json({ error: "guildId and volume required" });
    return;
  }
  res.json({ ok: botSetVolume(guildId, volume) });
});

router.get("/bot/search", async (req: AuthedRequest, res): Promise<void> => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const q = typeof req.query["q"] === "string" ? req.query["q"] : "";
  if (!q.trim()) {
    res.json({ results: [] });
    return;
  }
  const limitRaw = req.query["limit"];
  const limit = Math.min(
    15,
    Math.max(1, parseInt(typeof limitRaw === "string" ? limitRaw : "8", 10) || 8),
  );
  const results = await searchYouTube(q, limit);
  res.json({ results });
});

router.get("/commands", (_req, res): void => {
  res.json({ commands: COMMAND_LIST });
});

export default router;
