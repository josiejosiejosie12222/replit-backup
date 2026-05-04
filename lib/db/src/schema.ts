import {
  pgTable,
  text,
  integer,
  timestamp,
  serial,
  boolean,
} from "drizzle-orm/pg-core";

// ─── Auth Tabellen ─────────────────────────────────────────────────────────

export const usersTable = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull(),
  email: text("email").unique(),
  password: text("password"),
  avatar: text("avatar"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const sessionsTable = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

// ─── Discord Bot Tabellen ─────────────────────────────────────────────────

export const logsTable = pgTable("logs", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id"),
  guildName: text("guild_name"),
  userId: text("user_id"),
  username: text("username"),
  action: text("action").notNull(),
  detail: text("detail"),
  timestamp: timestamp("timestamp", { mode: "date" }).notNull().defaultNow(),
});

export const playbackEventsTable = pgTable("playback_events", {
  id: serial("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  guildName: text("guild_name"),
  userId: text("user_id"),
  username: text("username"),
  trackTitle: text("track_title").notNull(),
  trackUrl: text("track_url").notNull(),
  trackThumbnail: text("track_thumbnail"),
  durationSec: integer("duration_sec").notNull(),
  timestamp: timestamp("timestamp", { mode: "date" }).notNull().defaultNow(),
});

export const playlistsTable = pgTable("playlists", {
  id: text("id").primaryKey(),
  guildId: text("guild_id").notNull(),
  name: text("name").notNull(),
  userId: text("user_id").notNull(),
  username: text("username").notNull(),
  tracks: text("tracks").notNull(), // JSON string array
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

// ─── Ticket System Tabellen ───────────────────────────────────────────────

export const ticketsTable = pgTable("tickets", {
  id: serial("id").primaryKey(),
  ticketId: text("ticket_id").unique().notNull(),
  guildId: text("guild_id").notNull(),
  channelId: text("channel_id").notNull(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  status: text("status").notNull().default("open"), // open, closed, claimed
  claimedBy: text("claimed_by"),
  claimedByName: text("claimed_by_name"),
  topic: text("topic"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { mode: "date" }),
});

export const ticketMessagesTable = pgTable("ticket_messages", {
  id: serial("id").primaryKey(),
  ticketId: text("ticket_id")
    .notNull()
    .references(() => ticketsTable.ticketId, { onDelete: "cascade" }),
  messageId: text("message_id").notNull(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  content: text("content"),
  attachment: text("attachment"),
  isStaff: boolean("is_staff").notNull().default(false),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});
