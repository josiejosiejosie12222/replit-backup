import { Router, type IRouter } from "express";
import {
  fetchUserGuilds,
  guildIconUrl,
  type AuthedRequest,
} from "../lib/auth";
import {
  getBotGuilds,
  listGuildVoiceChannels,
} from "../lib/discordBot";

const router: IRouter = Router();

router.get("/guilds", async (req: AuthedRequest, res): Promise<void> => {
  if (!req.sessionUser) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  try {
    const userGuilds = await fetchUserGuilds(req.sessionUser.accessToken);
    const botGuildIds = new Set(getBotGuilds().map((g) => g.id));
    const guilds = userGuilds
      .filter((g) => botGuildIds.has(g.id))
      .map((g) => ({
        id: g.id,
        name: g.name,
        iconUrl: guildIconUrl(g.id, g.icon),
        botPresent: true,
      }));
    res.json({ guilds });
  } catch (err) {
    req.log.error({ err }, "Failed to list guilds");
    res.status(500).json({ error: "Failed to list guilds" });
  }
});

router.get("/guilds/:guildId/channels", async (req: AuthedRequest, res): Promise<void> => {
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
  const channels = listGuildVoiceChannels(guildId).map((c) => ({
    id: c.id,
    name: c.name,
    memberCount: c.members.size,
  }));
  res.json({ channels });
});

export default router;
