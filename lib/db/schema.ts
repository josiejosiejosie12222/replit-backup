// In artifacts/db/src/schema.ts

import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// ... bestehende Tabellen ...

export const settingsTable = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
});
