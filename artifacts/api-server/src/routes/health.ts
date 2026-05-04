import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";

const router: IRouter = Router();

// Haupt-Health-Check für API Server
router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

// Discord Backend Status
router.get("/discord/status", async (_req, res) => {
  try {
    const response = await fetch("https://discord.com/api/v10/gateway");
    const isOnline = response.ok;

    res.json({
      status: isOnline ? "online" : "degraded",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.json({ status: "degraded" });
  }
});

// System Metriken
router.get("/metrics", (_req, res) => {
  const cpuUsage = process.cpuUsage();
  const memoryUsage = process.memoryUsage();

  res.json({
    cpu: Math.round((cpuUsage.user + cpuUsage.system) / 1000000),
    memory: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100),
    uptime: process.uptime() / 3600,
  });
});

export default router;
