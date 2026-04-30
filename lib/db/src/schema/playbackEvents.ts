import {
  pgTable,
  serial,
  text,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";

export const playbackEventsTable = pgTable("playback_events", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  guildId: text("guild_id").notNull(),
  guildName: text("guild_name"),
  userId: text("user_id"),
  username: text("username"),
  trackTitle: text("track_title").notNull(),
  trackUrl: text("track_url").notNull(),
  trackThumbnail: text("track_thumbnail"),
  durationSec: integer("duration_sec").notNull().default(0),
});

export type PlaybackEvent = typeof playbackEventsTable.$inferSelect;
