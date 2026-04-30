import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const logsTable = pgTable("logs", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  guildId: text("guild_id"),
  guildName: text("guild_name"),
  userId: text("user_id"),
  username: text("username"),
  action: text("action").notNull(),
  detail: text("detail"),
});

export type LogRow = typeof logsTable.$inferSelect;
