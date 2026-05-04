import {
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const ticketsTable = pgTable("tickets", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("open"),
  createdByUserId: text("created_by_user_id").notNull(),
  createdByUsername: text("created_by_username").notNull(),
  claimedByUserId: text("claimed_by_user_id"),
  claimedByUsername: text("claimed_by_username"),
  closedReason: text("closed_reason"),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type TicketRow = typeof ticketsTable.$inferSelect;
