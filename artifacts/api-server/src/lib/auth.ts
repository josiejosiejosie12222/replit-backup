import { type Request, type Response, type NextFunction } from "express";
import fetch from "node-fetch";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, usersTable, sessionsTable } from "@workspace/db";
import { logger } from "./logger";

const CLIENT_ID = "1499097709943066715";
const CLIENT_SECRET = process.env["DISCORD_CLIENT_SECRET"] ?? "";
const SCOPES = ["identify", "guilds"];
const SESSION_COOKIE = "rallybot_sid";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

export type SessionUser = {
  id: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  accessToken: string;
};

export interface AuthedRequest extends Request {
  sessionUser?: SessionUser;
  sessionId?: string;
}

function getRedirectUri(req: Request): string {
  const proto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0] ?? req.protocol;
  const host = (req.headers["x-forwarded-host"] as string) ?? req.get("host");
  return `${proto}://${host}/api/auth/discord/callback`;
}

export function buildLoginUrl(req: Request): string {
  const redirectUri = getRedirectUri(req);
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    scope: SCOPES.join(" "),
    redirect_uri: redirectUri,
    prompt: "none",
  });
  return `https://discord.com/api/oauth2/authorize?${params.toString()}`;
}

type TokenResponse = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  scope: string;
};

type DiscordMe = {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
};

export async function exchangeCode(
  code: string,
  redirectUri: string,
): Promise<TokenResponse> {
  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });
  const res = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Discord token exchange failed: ${res.status} ${text}`);
  }
  return (await res.json()) as TokenResponse;
}

export async function fetchDiscordMe(accessToken: string): Promise<DiscordMe> {
  const res = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Discord users/@me failed: ${res.status} ${text}`);
  }
  return (await res.json()) as DiscordMe;
}

export async function fetchUserGuilds(
  accessToken: string,
): Promise<Array<{ id: string; name: string; icon: string | null }>> {
  const res = await fetch("https://discord.com/api/users/@me/guilds", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Discord guilds failed: ${res.status} ${text}`);
  }
  return (await res.json()) as Array<{
    id: string;
    name: string;
    icon: string | null;
  }>;
}

export async function createSession(userId: string): Promise<string> {
  const id = randomBytes(32).toString("hex");
  await db.insert(sessionsTable).values({
    id,
    userId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  return id;
}

export async function destroySession(sessionId: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.id, sessionId));
}

export function setSessionCookie(res: Response, sessionId: string): void {
  res.cookie(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS,
    path: "/",
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { path: "/" });
}

export async function loadSessionMiddleware(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sid = (req as Request & { cookies?: Record<string, string> }).cookies?.[
      SESSION_COOKIE
    ];
    if (!sid) {
      next();
      return;
    }
    const [session] = await db
      .select()
      .from(sessionsTable)
      .where(eq(sessionsTable.id, sid));
    if (!session || session.expiresAt < new Date()) {
      next();
      return;
    }
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, session.userId));
    if (!user) {
      next();
      return;
    }
    req.sessionId = session.id;
    req.sessionUser = {
      id: user.id,
      username: user.username,
      globalName: user.globalName,
      avatar: user.avatar,
      accessToken: user.accessToken,
    };
    next();
  } catch (err) {
    logger.error({ err }, "Session middleware error");
    next();
  }
}

export async function upsertUserFromDiscord(
  me: DiscordMe,
  tokens: TokenResponse,
): Promise<void> {
  const tokenExpiresAt = new Date(Date.now() + tokens.expires_in * 1000);
  await db
    .insert(usersTable)
    .values({
      id: me.id,
      username: me.username,
      globalName: me.global_name,
      avatar: me.avatar,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenExpiresAt,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: usersTable.id,
      set: {
        username: me.username,
        globalName: me.global_name,
        avatar: me.avatar,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiresAt,
        updatedAt: new Date(),
      },
    });
}

export function avatarUrl(userId: string, avatarHash: string | null): string | null {
  if (!avatarHash) return null;
  const ext = avatarHash.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${ext}`;
}

export function guildIconUrl(
  guildId: string,
  iconHash: string | null,
): string | null {
  if (!iconHash) return null;
  return `https://cdn.discordapp.com/icons/${guildId}/${iconHash}.png`;
}

export { CLIENT_ID, SESSION_COOKIE };
