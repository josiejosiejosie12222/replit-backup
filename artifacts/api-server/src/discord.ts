import { Router } from "express";
import { getDiscordClient } from "../discordBot.js";
import { logger } from "../logger.js";

const router = Router();

// ============================================
// BENUTZERVERWALTUNG ROUTES
// ============================================

// GET /api/discord/users - Alle Benutzer vom Server holen
router.get("/users", async (req, res) => {
  try {
    logger.info("Fetching Discord users...");

    const client = getDiscordClient();
    if (!client) {
      return res.status(500).json({ error: "Discord bot not online" });
    }

    const guildId = process.env.DISCORD_GUILD_ID;
    if (!guildId) {
      return res.status(500).json({ error: "Discord guild ID not configured" });
    }

    const guild = await client.guilds.fetch(guildId);
    if (!guild) {
      return res.status(404).json({ error: "Guild not found" });
    }

    const members = await guild.members.fetch();

    const users = Array.from(members.values()).map((member) => ({
      id: member.id,
      username: member.user.username,
      globalName: member.user.globalName || null,
      avatarUrl: member.user.avatarURL(),
      roles: member.roles.cache
        .filter((role) => role.id !== guildId)
        .map((role) => ({
          id: role.id,
          name: role.name,
          color: role.hexColor || null,
          position: role.position,
          managed: role.managed,
        }))
        .sort((a, b) => b.position - a.position),
      joinedAt: member.joinedAt?.toISOString(),
    }));

    logger.info({ count: users.length }, "Users fetched successfully");
    return res.json(users);
  } catch (err: any) {
    logger.error({ err }, "Error fetching Discord users");
    return res
      .status(500)
      .json({ error: "Failed to fetch users", message: err.message });
  }
});

// GET /api/discord/users/:userId - Einzelnen Benutzer holen
router.get("/users/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const client = getDiscordClient();

    if (!client) {
      return res.status(500).json({ error: "Discord bot not online" });
    }

    const guildId = process.env.DISCORD_GUILD_ID;
    if (!guildId) {
      return res.status(500).json({ error: "Discord guild ID not configured" });
    }

    const guild = await client.guilds.fetch(guildId);
    const member = await guild.members.fetch(userId);

    if (!member) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = {
      id: member.id,
      username: member.user.username,
      globalName: member.user.globalName || null,
      avatarUrl: member.user.avatarURL(),
      roles: member.roles.cache
        .filter((role) => role.id !== guildId)
        .map((role) => ({
          id: role.id,
          name: role.name,
          color: role.hexColor || null,
          position: role.position,
          managed: role.managed,
        }))
        .sort((a, b) => b.position - a.position),
      joinedAt: member.joinedAt?.toISOString(),
    };

    return res.json(user);
  } catch (err: any) {
    logger.error(
      { err, userId: req.params.userId },
      "Error fetching Discord user",
    );
    return res.status(500).json({ error: "Failed to fetch user" });
  }
});

// GET /api/discord/roles - Alle verfügbaren Rollen holen
router.get("/roles", async (req, res) => {
  try {
    const client = getDiscordClient();
    if (!client) {
      return res.status(500).json({ error: "Discord bot not online" });
    }

    const guildId = process.env.DISCORD_GUILD_ID;
    if (!guildId) {
      return res.status(500).json({ error: "Discord guild ID not configured" });
    }

    const guild = await client.guilds.fetch(guildId);
    const roles = Array.from(guild.roles.cache.values())
      .filter((role) => role.id !== guildId)
      .map((role) => ({
        id: role.id,
        name: role.name,
        color: role.hexColor || null,
        position: role.position,
        managed: role.managed,
        mentionable: role.mentionable,
        hoist: role.hoist,
      }))
      .sort((a, b) => b.position - a.position);

    return res.json(roles);
  } catch (err: any) {
    logger.error({ err }, "Error fetching Discord roles");
    return res.status(500).json({ error: "Failed to fetch roles" });
  }
});

// PUT /api/discord/users/:userId/roles - Benutzerrollen aktualisieren
router.put("/users/:userId/roles", async (req, res) => {
  try {
    const { userId } = req.params;
    const { roleIds } = req.body;

    if (!roleIds || !Array.isArray(roleIds)) {
      return res.status(400).json({ error: "roleIds array is required" });
    }

    const client = getDiscordClient();
    if (!client) {
      return res.status(500).json({ error: "Discord bot not online" });
    }

    const guildId = process.env.DISCORD_GUILD_ID;
    if (!guildId) {
      return res.status(500).json({ error: "Discord guild ID not configured" });
    }

    const guild = await client.guilds.fetch(guildId);
    const member = await guild.members.fetch(userId);

    if (!member) {
      return res.status(404).json({ error: "User not found" });
    }

    const rolesToAdd = roleIds
      .map((roleId) => guild.roles.cache.get(roleId))
      .filter(Boolean);
    await member.roles.set(rolesToAdd);

    logger.info({ userId, roleIds }, "User roles updated successfully");

    return res.json({
      success: true,
      message: "Roles updated successfully",
      roles: rolesToAdd.map((role) => ({
        id: role.id,
        name: role.name,
        color: role.hexColor,
      })),
    });
  } catch (err: any) {
    logger.error(
      { err, userId: req.params.userId },
      "Error updating user roles",
    );
    return res.status(500).json({ error: "Failed to update user roles" });
  }
});

export default router;
