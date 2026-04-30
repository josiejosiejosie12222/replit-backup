import { Router, type IRouter } from "express";
import { sql, desc } from "drizzle-orm";
import { db, playbackEventsTable, logsTable } from "@workspace/db";
import {
  getActiveVoiceConnectionCount,
  getBotGuilds,
  getCurrentlyPlayingCount,
} from "../lib/discordBot";
import { type AuthedRequest } from "../lib/auth";

const router: IRouter = Router();

function requireAuth(req: AuthedRequest, res: import("express").Response): boolean {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return false;
  }
  return true;
}

router.get("/stats/summary", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const [agg] = await db
    .select({
      total: sql<number>`COUNT(*)::int`,
      seconds: sql<number>`COALESCE(SUM(${playbackEventsTable.durationSec}), 0)::bigint`,
    })
    .from(playbackEventsTable);
  const totalSongsPlayed = agg?.total ?? 0;
  const totalSeconds = Number(agg?.seconds ?? 0);
  res.json({
    totalGuilds: getBotGuilds().length,
    activeVoiceConnections: getActiveVoiceConnectionCount(),
    totalSongsPlayed,
    totalListeningHours: Math.round((totalSeconds / 3600) * 10) / 10,
    currentlyPlaying: getCurrentlyPlayingCount(),
  });
});

router.get("/stats/playback-history", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const daysRaw = req.query["days"];
  const days = Math.min(
    90,
    Math.max(1, parseInt(typeof daysRaw === "string" ? daysRaw : "7", 10) || 7),
  );
  const rows = await db.execute(sql`
    WITH series AS (
      SELECT generate_series(
        (CURRENT_DATE - (${days - 1} || ' days')::interval)::date,
        CURRENT_DATE,
        '1 day'::interval
      )::date AS day
    )
    SELECT to_char(s.day, 'YYYY-MM-DD') AS date,
           COALESCE(COUNT(p.id), 0)::int AS count
    FROM series s
    LEFT JOIN ${playbackEventsTable} p
      ON DATE(p.created_at) = s.day
    GROUP BY s.day
    ORDER BY s.day ASC
  `);
  const points = (rows.rows as Array<{ date: string; count: number }>).map((r) => ({
    date: r.date,
    count: Number(r.count),
  }));
  res.json({ points });
});

router.get("/stats/top-tracks", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const limitRaw = req.query["limit"];
  const limit = Math.min(
    50,
    Math.max(1, parseInt(typeof limitRaw === "string" ? limitRaw : "10", 10) || 10),
  );
  const rows = await db
    .select({
      title: playbackEventsTable.trackTitle,
      url: playbackEventsTable.trackUrl,
      thumbnail: playbackEventsTable.trackThumbnail,
      playCount: sql<number>`COUNT(*)::int`,
    })
    .from(playbackEventsTable)
    .groupBy(
      playbackEventsTable.trackTitle,
      playbackEventsTable.trackUrl,
      playbackEventsTable.trackThumbnail,
    )
    .orderBy(desc(sql`COUNT(*)`))
    .limit(limit);
  res.json({
    tracks: rows.map((r) => ({
      title: r.title,
      url: r.url,
      thumbnail: r.thumbnail,
      playCount: Number(r.playCount),
    })),
  });
});

router.get("/stats/top-guilds", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const rows = await db
    .select({
      guildId: playbackEventsTable.guildId,
      guildName: playbackEventsTable.guildName,
      playCount: sql<number>`COUNT(*)::int`,
    })
    .from(playbackEventsTable)
    .groupBy(playbackEventsTable.guildId, playbackEventsTable.guildName)
    .orderBy(desc(sql`COUNT(*)`))
    .limit(10);
  res.json({
    guilds: rows.map((r) => ({
      guildId: r.guildId,
      guildName: r.guildName ?? "Unknown",
      playCount: Number(r.playCount),
    })),
  });
});

router.get("/logs", async (req: AuthedRequest, res): Promise<void> => {
  if (!requireAuth(req, res)) return;
  const limitRaw = req.query["limit"];
  const limit = Math.min(
    200,
    Math.max(1, parseInt(typeof limitRaw === "string" ? limitRaw : "50", 10) || 50),
  );
  const rows = await db
    .select()
    .from(logsTable)
    .orderBy(desc(logsTable.createdAt))
    .limit(limit);
  res.json({
    entries: rows.map((r) => ({
      id: r.id,
      createdAt: r.createdAt.toISOString(),
      guildId: r.guildId,
      guildName: r.guildName,
      userId: r.userId,
      username: r.username,
      action: r.action,
      detail: r.detail,
    })),
  });
});

export default router;
