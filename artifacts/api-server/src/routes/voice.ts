import { Router } from "express";
import { db } from "../db";
import { voiceRecordings, voiceChannels } from "../db/schema";
import { eq, desc, and } from "drizzle-orm";

const router = Router();

// Alle Voice-Transkriptionen abrufen
router.get("/api/voice/recordings", async (req, res) => {
  try {
    const { channelId, limit = 100 } = req.query;

    let query = db
      .select()
      .from(voiceRecordings)
      .orderBy(desc(voiceRecordings.timestamp));

    if (channelId && channelId !== "all") {
      query = query.where(eq(voiceRecordings.channelId, channelId as string));
    }

    query = query.limit(Number(limit));
    const recordings = await query;

    res.json(recordings);
  } catch (error) {
    console.error("Error fetching voice recordings:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Voice-Channel Status abrufen
router.get("/api/voice/channels", async (req, res) => {
  try {
    const channels = await db.select().from(voiceChannels);
    res.json(channels);
  } catch (error) {
    console.error("Error fetching voice channels:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Webhook für neue Transkriptionen vom Discord Bot
router.post("/api/webhooks/voice-transcript", async (req, res) => {
  try {
    const {
      channelId,
      channelName,
      userId,
      username,
      userAvatar,
      transcript,
      duration,
    } = req.body;

    // In Datenbank speichern
    const [recording] = await db
      .insert(voiceRecordings)
      .values({
        id: crypto.randomUUID(),
        channelId,
        channelName,
        userId,
        username,
        userAvatar: userAvatar || null,
        transcript,
        timestamp: new Date().toISOString(),
        duration: duration || null,
      })
      .returning();

    // Channel Status aktualisieren
    await db
      .insert(voiceChannels)
      .values({
        id: channelId,
        name: channelName,
        isRecording: true,
        lastActivity: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: voiceChannels.id,
        set: {
          lastActivity: new Date().toISOString(),
          isRecording: true,
        },
      });

    // SSE an alle verbundenen Clients senden
    if (global.ssiClients) {
      global.ssiClients.forEach((client) => {
        client.write(`data: ${JSON.stringify(recording)}\n\n`);
      });
    }

    res.json({ success: true, recording });
  } catch (error) {
    console.error("Error processing voice transcript:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Server-Sent Events für Live-Updates
router.get("/api/voice/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  if (!global.ssiClients) {
    global.ssiClients = new Set();
  }

  global.ssiClients.add(res);

  req.on("close", () => {
    global.ssiClients.delete(res);
  });
});

export default router;
