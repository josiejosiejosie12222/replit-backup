// api-server/src/lib/roles.ts (Backend)
import {
  getBotGuilds,
  fetchGuildMemberRoles,
  type DiscordRole,
} from "./discordBot";

export type RoleTier = "owner" | "dev" | "mod" | "member";

export function computeRoleTier(roleNames: string[]): RoleTier {
  const lower = roleNames.map((n) => n.toLowerCase().trim());
  if (lower.some((n) => n === "owner" || n.includes("owner"))) return "owner";
  if (
    lower.some(
      (n) =>
        n === "dev" || n.includes("developer") || n.includes("development"),
    )
  )
    return "dev";
  if (lower.some((n) => n === "mod" || n === "moderator" || n.includes("mod ")))
    return "mod";
  return "member";
}

export async function getUserRolesAndTier(
  userId: string,
): Promise<{ tier: RoleTier; discordRoles: DiscordRole[] }> {
  const botGuilds = getBotGuilds();
  if (botGuilds.length === 0) return { tier: "member", discordRoles: [] };
  const allRoles: DiscordRole[] = [];
  for (const guild of botGuilds) {
    const roles = await fetchGuildMemberRoles(guild.id, userId);
    for (const r of roles) {
      if (!allRoles.some((x) => x.id === r.id)) allRoles.push(r);
    }
  }
  const tier = computeRoleTier(allRoles.map((r) => r.name));
  return { tier, discordRoles: allRoles };
}
