import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function createTable() {
  try {
    console.log("📦 Creating playlists table...");

    // Tabelle erstellen
    await pool.query(`
      CREATE TABLE IF NOT EXISTS playlists (
        id TEXT PRIMARY KEY,
        guild_id TEXT NOT NULL,
        name TEXT NOT NULL,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        tracks TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `);
    console.log('✅ Table "playlists" created');

    // Index für guild_id (für schnellere Queries nach Server)
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_playlists_guild_id ON playlists (guild_id)
    `);
    console.log('✅ Index "idx_playlists_guild_id" created');

    // Index für guild_id und name (für schnelleres Suchen nach Playlist-Namen)
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_playlists_guild_name ON playlists (guild_id, name)
    `);
    console.log('✅ Index "idx_playlists_guild_name" created');

    console.log("🎉 All done! Playlists table is ready.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error creating table:", error);
    process.exit(1);
  }
}

createTable();
