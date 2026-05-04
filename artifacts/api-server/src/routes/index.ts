import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import guildsRouter from "./guilds";
import botRouter from "./bot";
import statsRouter from "./stats";
import ticketsRouter from "./tickets";
import { getUserRolesAndTier } from "../lib/roles";
import { type AuthedRequest } from "../lib/auth";

const router: IRouter = Router();

async function roleMiddleware(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authed = req as AuthedRequest;
  if (authed.sessionUser) {
    try {
      const { tier } = await getUserRolesAndTier(authed.sessionUser.id);
      authed.userRole = tier;
    } catch {
      authed.userRole = "member";
    }
  }
  next();
}

router.use(healthRouter);
router.use(authRouter);
router.use(guildsRouter);
router.use(botRouter);
router.use(statsRouter);
router.use(roleMiddleware);
router.use(ticketsRouter);

export default router;
