import { Router, type IRouter } from "express";
import {
  buildLoginUrl,
  exchangeCode,
  fetchDiscordMe,
  upsertUserFromDiscord,
  createSession,
  setSessionCookie,
  destroySession,
  clearSessionCookie,
  avatarUrl,
  type AuthedRequest,
} from "../lib/auth";
import { getUserRolesAndTier } from "../lib/roles";

const router: IRouter = Router();

router.get("/auth/me", async (req: AuthedRequest, res): Promise<void> => {
  const loginUrl = buildLoginUrl(req);
  if (!req.sessionUser) {
    res.json({ authenticated: false, loginUrl });
    return;
  }
  const u = req.sessionUser;
  const { tier, discordRoles } = await getUserRolesAndTier(u.id);
  res.json({
    authenticated: true,
    loginUrl,
    user: {
      id: u.id,
      username: u.username,
      globalName: u.globalName,
      avatarUrl: avatarUrl(u.id, u.avatar),
    },
    role: tier,
    discordRoles,
  });
});

router.get("/auth/discord/login", (req, res): void => {
  res.redirect(buildLoginUrl(req));
});

router.get("/auth/discord/callback", async (req, res): Promise<void> => {
  const code = typeof req.query["code"] === "string" ? req.query["code"] : null;
  if (!code) {
    res.status(400).send("Missing code");
    return;
  }
  const proto =
    (req.headers["x-forwarded-proto"] as string)?.split(",")[0] ?? req.protocol;
  const host = (req.headers["x-forwarded-host"] as string) ?? req.get("host");
  const redirectUri = `${proto}://${host}/api/auth/discord/callback`;
  try {
    const tokens = await exchangeCode(code, redirectUri);
    const me = await fetchDiscordMe(tokens.access_token);
    await upsertUserFromDiscord(me, tokens);
    const sid = await createSession(me.id);
    setSessionCookie(res, sid);
    res.redirect("/?fresh_login=1");
  } catch (err) {
    req.log.error({ err }, "OAuth callback failed");
    res.status(500).send("Login failed. Check server logs.");
  }
});

router.post("/auth/logout", async (req: AuthedRequest, res): Promise<void> => {
  if (req.sessionId) {
    await destroySession(req.sessionId);
  }
  clearSessionCookie(res);
  res.status(204).end();
});

export default router;
