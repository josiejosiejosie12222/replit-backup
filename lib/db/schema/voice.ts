import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const voiceRecordings = sqliteTable("voice_recordings", {
  id: text("id").primaryKey(),
  channelId: text("channel_id").notNull(),
  channelName: text("channel_name").notNull(),
  userId: text("user_id").notNull(),
  username: text("username").notNull(),
  userAvatar: text("user_avatar"),
  transcript: text("transcript").notNull(),
  timestamp: text("timestamp").notNull(),
  duration: integer("duration"),
});

export const voiceChannels = sqliteTable("voice_channels", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  isRecording: integer("is_recording").default(0),
  activeSpeakers: integer("active_speakers").default(0),
  totalMembers: integer("total_members").default(0),
  lastActivity: text("last_activity"),
  recordingDuration: integer("recording_duration").default(0),
});
