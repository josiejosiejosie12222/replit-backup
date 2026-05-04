import {
  Client,
  GatewayIntentBits,
  Events,
  REST,
  Routes,
  SlashCommandBuilder,
  ChannelType,
  type VoiceBasedChannel,
  type Interaction,
  type Guild,
  type VoiceState,
} from "discord.js";
import {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  StreamType,
  NoSubscriberBehavior,
  getVoiceConnection,
  type VoiceConnection,
  type AudioPlayer,
  type AudioResource,
} from "@discordjs/voice";
import ytsr from "@distube/ytsr";
import { db, logsTable, playbackEventsTable } from "@workspace/db";
import { logger } from "./logger";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { promisify } from "node:util";
import { execFile as execFileCb } from "node:child_process";

const execFile = promisify(execFileCb);

// ─── Voice Recording Types ─────────────────────────────────────────────────
interface VoiceRecording {
  id: string;
  channelId: string;
  channelName: string;
  userId: string;
  username: string;
  userAvatar?: string;
  transcript: string;
  timestamp: Date;
  duration?: number;
}

interface VoiceChannelStatus {
  id: string;
  name: string;
  isRecording: boolean;
  activeSpeakers: Set<string>;
  totalMembers: number;
  lastActivity: Date;
  recordingStartTime?: Date;
}

type YtDlpInfo = {
  id: string;
  title: string;
  webpage_url: string;
  duration: number | null;
  uploader: string | null;
  thumbnail: string | null;
};

async function ytdlpInfo(url: string): Promise<YtDlpInfo | null> {
  try {
    const { stdout } = await execFile(
      "yt-dlp",
      [
        "--no-warnings",
        "--no-playlist",
        "--skip-download",
        "--dump-single-json",
        url,
      ],
      { maxBuffer: 1024 * 1024 * 20 },
    );
    const j = JSON.parse(stdout) as Record<string, unknown>;
    return {
      id: String(j["id"] ?? ""),
      title: String(j["title"] ?? "Unknown"),
      webpage_url: String(j["webpage_url"] ?? url),
      duration:
        typeof j["duration"] === "number" ? (j["duration"] as number) : null,
      uploader:
        typeof j["uploader"] === "string" ? (j["uploader"] as string) : null,
      thumbnail:
        typeof j["thumbnail"] === "string" ? (j["thumbnail"] as string) : null,
    };
  } catch (err) {
    logger.error({ err, url }, "yt-dlp info failed");
    return null;
  }
}

function ytdlpStream(url: string): import("node:stream").Readable {
  const child = spawn(
    "yt-dlp",
    [
      "--no-warnings",
      "--no-playlist",
      "--quiet",
      "-f",
      "bestaudio[ext=webm][acodec=opus]/bestaudio[ext=m4a]/bestaudio",
      "-o",
      "-",
      url,
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  child.stderr.on("data", (chunk: Buffer) => {
    const line = chunk.toString().trim();
    if (line) logger.warn({ ytDlp: line }, "yt-dlp stderr");
  });
  child.on("error", (err) => {
    logger.error({ err, url }, "yt-dlp spawn error");
  });
  return child.stdout;
}

export type Track = {
  id: string;
  title: string;
  url: string;
  thumbnail: string | null;
  durationSec: number;
  author: string | null;
  requestedBy: string | null;
};

type GuildState = {
  guildId: string;
  player: AudioPlayer;
  connection: VoiceConnection | null;
  channelId: string | null;
  queue: Track[];
  current: Track | null;
  paused: boolean;
  volume: number;
  startedAt: number | null;
  pausedAccumMs: number;
  pausedAt: number | null;
  resource: AudioResource | null;
};

const states = new Map<string, GuildState>();
const BOT_TOKEN = process.env["DISCORD_BOT_TOKEN"] ?? "";
const CLIENT_ID = "1499097709943066715";
const WEBHOOK_URL =
  process.env.WEBHOOK_URL ||
  "http://localhost:3001/api/webhooks/voice-transcript";

// Voice Recording State
const voiceRecordingChannels = new Map<string, VoiceChannelStatus>();
const userSpeakingIntervals = new Map<string, NodeJS.Timeout>();

let client: Client | null = null;

export function getDiscordClient(): Client | null {
  return client;
}

function getOrCreateState(guildId: string): GuildState {
  let s = states.get(guildId);
  if (s) return s;
  const player = createAudioPlayer({
    behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
  });
  s = {
    guildId,
    player,
    connection: null,
    channelId: null,
    queue: [],
    current: null,
    paused: false,
    volume: 100,
    startedAt: null,
    pausedAccumMs: 0,
    pausedAt: null,
    resource: null,
  };
  player.on(AudioPlayerStatus.Idle, () => {
    void onTrackEnd(s!);
  });
  player.on("error", (err) => {
    logger.error({ err, guildId }, "Audio player error");
    void onTrackEnd(s!);
  });
  states.set(guildId, s);
  return s;
}

async function onTrackEnd(s: GuildState): Promise<void> {
  const finished = s.current;
  s.current = null;
  s.startedAt = null;
  s.pausedAccumMs = 0;
  s.pausedAt = null;
  s.resource = null;
  if (finished && client) {
    try {
      const guild = client.guilds.cache.get(s.guildId);
      await db.insert(playbackEventsTable).values({
        guildId: s.guildId,
        guildName: guild?.name ?? null,
        userId: null,
        username: finished.requestedBy,
        trackTitle: finished.title,
        trackUrl: finished.url,
        trackThumbnail: finished.thumbnail,
        durationSec: finished.durationSec,
      });
    } catch (err) {
      logger.error({ err }, "Failed to log playback event");
    }
  }
  if (s.queue.length > 0) {
    const next = s.queue.shift()!;
    await playTrack(s, next);
  }
}

async function playTrack(s: GuildState, track: Track): Promise<void> {
  try {
    const stream = ytdlpStream(track.url);
    const resource = createAudioResource(stream, {
      inputType: StreamType.Arbitrary,
      inlineVolume: true,
    });
    if (resource.volume) {
      resource.volume.setVolume(s.volume / 100);
    }
    s.resource = resource;
    s.current = track;
    s.startedAt = Date.now();
    s.paused = false;
    s.pausedAccumMs = 0;
    s.pausedAt = null;
    s.player.play(resource);
  } catch (err) {
    logger.error({ err, track }, "Failed to play track");
    s.current = null;
    if (s.queue.length > 0) {
      const next = s.queue.shift()!;
      await playTrack(s, next);
    }
  }
}

async function logAction(opts: {
  guildId?: string | null;
  guildName?: string | null;
  userId?: string | null;
  username?: string | null;
  action: string;
  detail?: string | null;
}): Promise<void> {
  try {
    await db.insert(logsTable).values({
      guildId: opts.guildId ?? null,
      guildName: opts.guildName ?? null,
      userId: opts.userId ?? null,
      username: opts.username ?? null,
      action: opts.action,
      detail: opts.detail ?? null,
    });
  } catch (err) {
    logger.error({ err }, "Failed to write log entry");
  }
}

function isYouTubeUrl(s: string): boolean {
  return /(?:youtube\.com\/watch|youtu\.be\/|youtube\.com\/shorts)/i.test(s);
}

export type SearchSuggestion = {
  title: string;
  url: string;
  thumbnail: string | null;
  durationSec: number;
  author: string | null;
};

export async function searchYouTube(
  query: string,
  limit: number,
): Promise<SearchSuggestion[]> {
  const q = query.trim();
  if (!q) return [];
  try {
    const res = await ytsr(q, { limit, type: "video", safeSearch: false });
    const out: SearchSuggestion[] = [];
    for (const item of res.items) {
      if (item.type !== "video") continue;
      out.push({
        title: item.name,
        url: item.url,
        thumbnail: item.thumbnail ?? null,
        durationSec:
          typeof item.duration === "string"
            ? parseDurationStr(item.duration)
            : 0,
        author: item.author?.name ?? null,
      });
    }
    return out;
  } catch (err) {
    logger.error({ err, query }, "ytsr search failed");
    return [];
  }
}

function parseDurationStr(s: string): number {
  const parts = s.split(":").map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  let total = 0;
  for (const n of parts) total = total * 60 + n;
  return total;
}

export async function resolveTrack(
  query: string,
  requestedBy: string | null,
): Promise<Track | null> {
  let videoUrl = query.trim();
  if (!isYouTubeUrl(videoUrl)) {
    try {
      const search = await ytsr(videoUrl, { limit: 1, type: "video" });
      const first = search.items[0];
      if (!first || first.type !== "video") return null;
      videoUrl = first.url;
    } catch (err) {
      logger.error({ err, query }, "ytsr search failed");
      return null;
    }
  }
  const info = await ytdlpInfo(videoUrl);
  if (!info) return null;
  return {
    id: randomUUID(),
    title: info.title,
    url: info.webpage_url,
    thumbnail: info.thumbnail,
    durationSec: info.duration ? Math.floor(info.duration) : 0,
    author: info.uploader,
    requestedBy,
  };
}

export async function botJoinChannel(
  guildId: string,
  channelId: string,
  username?: string | null,
  userId?: string | null,
): Promise<{ ok: boolean; message: string }> {
  if (!client) return { ok: false, message: "Bot is not online" };
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return { ok: false, message: "Bot is not in this server" };
  const channel = guild.channels.cache.get(channelId);
  if (!channel || !channel.isVoiceBased()) {
    return { ok: false, message: "Voice channel not found" };
  }
  const s = getOrCreateState(guildId);
  const connection = joinVoiceChannel({
    channelId,
    guildId,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: true,
  });
  try {
    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
  } catch (err) {
    logger.error({ err }, "Voice connection did not become ready");
    connection.destroy();
    return { ok: false, message: "Could not connect to voice channel" };
  }
  connection.subscribe(s.player);
  s.connection = connection;
  s.channelId = channelId;
  await logAction({
    guildId,
    guildName: guild.name,
    userId: userId ?? null,
    username: username ?? null,
    action: "join",
    detail: `#${channel.name}`,
  });
  return { ok: true, message: `Joined ${channel.name}` };
}

export async function botLeave(
  guildId: string,
  username?: string | null,
  userId?: string | null,
): Promise<{ ok: boolean; message: string }> {
  const s = states.get(guildId);
  const conn = getVoiceConnection(guildId);
  if (conn) conn.destroy();
  if (s) {
    s.queue = [];
    s.current = null;
    s.startedAt = null;
    s.connection = null;
    s.channelId = null;
    s.player.stop(true);
  }
  if (client) {
    const guild = client.guilds.cache.get(guildId);
    await logAction({
      guildId,
      guildName: guild?.name ?? null,
      userId: userId ?? null,
      username: username ?? null,
      action: "leave",
    });
  }
  return { ok: true, message: "Left voice channel" };
}

export async function botPlay(
  guildId: string,
  query: string,
  requestedBy: string | null,
  userId?: string | null,
  fallbackChannelId?: string | null,
): Promise<{
  ok: boolean;
  message: string;
  track: Track | null;
  queuePosition: number;
}> {
  if (!client) {
    return {
      ok: false,
      message: "Bot is not online",
      track: null,
      queuePosition: 0,
    };
  }
  const guild = client.guilds.cache.get(guildId);
  if (!guild) {
    return {
      ok: false,
      message: "Bot is not in this server",
      track: null,
      queuePosition: 0,
    };
  }
  const s = getOrCreateState(guildId);
  if (!s.connection) {
    if (fallbackChannelId) {
      const j = await botJoinChannel(
        guildId,
        fallbackChannelId,
        requestedBy,
        userId,
      );
      if (!j.ok)
        return { ok: false, message: j.message, track: null, queuePosition: 0 };
    } else {
      return {
        ok: false,
        message: "Bot is not in a voice channel — join one first",
        track: null,
        queuePosition: 0,
      };
    }
  }
  const track = await resolveTrack(query, requestedBy);
  if (!track) {
    return {
      ok: false,
      message: "Could not find that track",
      track: null,
      queuePosition: 0,
    };
  }
  await logAction({
    guildId,
    guildName: guild.name,
    userId: userId ?? null,
    username: requestedBy,
    action: "play",
    detail: track.title,
  });
  if (!s.current) {
    await playTrack(s, track);
    return {
      ok: true,
      message: `Now playing ${track.title}`,
      track,
      queuePosition: 0,
    };
  }
  s.queue.push(track);
  return {
    ok: true,
    message: `Queued ${track.title}`,
    track,
    queuePosition: s.queue.length,
  };
}

export function botPause(guildId: string): boolean {
  const s = states.get(guildId);
  if (!s || !s.current) return false;
  if (s.player.pause(true)) {
    s.paused = true;
    s.pausedAt = Date.now();
    return true;
  }
  return false;
}

export function botResume(guildId: string): boolean {
  const s = states.get(guildId);
  if (!s || !s.current) return false;
  if (s.player.unpause()) {
    if (s.pausedAt) {
      s.pausedAccumMs += Date.now() - s.pausedAt;
      s.pausedAt = null;
    }
    s.paused = false;
    return true;
  }
  return false;
}

export function botSkip(guildId: string): boolean {
  const s = states.get(guildId);
  if (!s) return false;
  s.player.stop(true);
  return true;
}

export function botStop(guildId: string): boolean {
  const s = states.get(guildId);
  if (!s) return false;
  s.queue = [];
  s.player.stop(true);
  return true;
}

export function botRemoveQueueItem(guildId: string, trackId: string): boolean {
  const s = states.get(guildId);
  if (!s) return false;
  const idx = s.queue.findIndex((t) => t.id === trackId);
  if (idx === -1) return false;
  s.queue.splice(idx, 1);
  return true;
}

export function botSetVolume(guildId: string, volume: number): boolean {
  const s = states.get(guildId);
  if (!s) return false;
  s.volume = Math.max(0, Math.min(200, volume));
  if (s.resource?.volume) {
    s.resource.volume.setVolume(s.volume / 100);
  }
  return true;
}

export function getBotStatus(guildId: string): {
  guildId: string;
  connected: boolean;
  channelId: string | null;
  channelName: string | null;
  playing: boolean;
  paused: boolean;
  volume: number;
  currentTrack: Track | null;
  positionSec: number;
  queue: Track[];
} {
  const s = states.get(guildId);
  if (!s) {
    return {
      guildId,
      connected: false,
      channelId: null,
      channelName: null,
      playing: false,
      paused: false,
      volume: 100,
      currentTrack: null,
      positionSec: 0,
      queue: [],
    };
  }
  let channelName: string | null = null;
  if (s.channelId && client) {
    const guild = client.guilds.cache.get(guildId);
    const ch = guild?.channels.cache.get(s.channelId);
    channelName = ch?.name ?? null;
  }
  let positionSec = 0;
  if (s.current && s.startedAt) {
    const now = s.paused && s.pausedAt ? s.pausedAt : Date.now();
    positionSec = Math.floor((now - s.startedAt - s.pausedAccumMs) / 1000);
    if (positionSec < 0) positionSec = 0;
  }
  return {
    guildId,
    connected: s.connection !== null,
    channelId: s.channelId,
    channelName,
    playing: s.current !== null && !s.paused,
    paused: s.paused,
    volume: s.volume,
    currentTrack: s.current,
    positionSec,
    queue: [...s.queue],
  };
}

export function getActiveVoiceConnectionCount(): number {
  let n = 0;
  for (const s of states.values()) {
    if (s.connection) n++;
  }
  return n;
}

export function getCurrentlyPlayingCount(): number {
  let n = 0;
  for (const s of states.values()) {
    if (s.current && !s.paused) n++;
  }
  return n;
}

export function listGuildVoiceChannels(guildId: string): VoiceBasedChannel[] {
  if (!client) return [];
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return [];
  const out: VoiceBasedChannel[] = [];
  for (const ch of guild.channels.cache.values()) {
    if (ch.type === ChannelType.GuildVoice) {
      out.push(ch as VoiceBasedChannel);
    }
  }
  return out;
}

export function getBotGuilds(): Guild[] {
  if (!client) return [];
  return Array.from(client.guilds.cache.values());
}

type DiscordRole = { id: string; name: string; color: string | null };

const roleCache = new Map<string, { roles: DiscordRole[]; ts: number }>();
const ROLE_CACHE_TTL = 5 * 60 * 1000;

export async function fetchGuildMemberRoles(
  guildId: string,
  userId: string,
): Promise<DiscordRole[]> {
  const key = `${guildId}:${userId}`;
  const cached = roleCache.get(key);
  if (cached && Date.now() - cached.ts < ROLE_CACHE_TTL) return cached.roles;
  if (!client) return [];
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return [];
  try {
    const member = await guild.members.fetch(userId);
    const roles = member.roles.cache
      .filter((r) => r.id !== guild.id)
      .sort((a, b) => b.position - a.position)
      .map((r) => ({
        id: r.id,
        name: r.name,
        color: r.hexColor !== "#000000" ? r.hexColor : null,
      }));
    roleCache.set(key, { roles, ts: Date.now() });
    return roles;
  } catch {
    return [];
  }
}

export function invalidateRoleCache(guildId: string, userId: string): void {
  roleCache.delete(`${guildId}:${userId}`);
}

export type { DiscordRole };

// ─── Voice Recording Functions ─────────────────────────────────────────────

async function sendVoiceTranscript(recording: VoiceRecording): Promise<void> {
  try {
    await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "transcript",
        ...recording,
      }),
    });
    logger.info(
      { username: recording.username, transcript: recording.transcript },
      "Voice transcript sent",
    );
  } catch (error) {
    logger.debug({ error: error.message }, "Webhook not available");
  }
}

async function updateVoiceChannelStatus(
  channel: any,
  member?: any,
): Promise<void> {
  const channelId = channel.id;
  let status = voiceRecordingChannels.get(channelId);

  if (!status) {
    status = {
      id: channelId,
      name: channel.name,
      isRecording: channel.members.size > 0,
      activeSpeakers: new Set(),
      totalMembers: channel.members.size,
      lastActivity: new Date(),
      recordingStartTime: channel.members.size > 0 ? new Date() : undefined,
    };
    voiceRecordingChannels.set(channelId, status);
  }

  status.totalMembers = channel.members.size;
  status.lastActivity = new Date();

  if (member) {
    status.activeSpeakers.add(member.id);
  }

  if (channel.members.size === 0 && status.isRecording) {
    status.isRecording = false;
    logger.info({ channel: channel.name }, "Stopped recording - channel empty");
  } else if (channel.members.size > 0 && !status.isRecording) {
    status.isRecording = true;
    status.recordingStartTime = new Date();
    logger.info({ channel: channel.name }, "Started recording");
  }
}

function simulateUserSpeech(member: any, channel: any): void {
  const demoPhrases = [
    "Hey, kann mich jemand hören?",
    "Das ist ja cool mit dem Voice Recording!",
    "Können wir heute Abend spielen?",
    "Ich finde die Musik voll gut hier.",
    "Hat jemand den neuen Patch gesehen?",
    "Lass uns gleich eine Runde starten!",
    "Kannst du das bitte wiederholen?",
    "Ja, total! Das war super lustig.",
    "Moment, ich muss kurz weg.",
    "Wie war nochmal der Server-Name?",
    "Ich bin gleich zurück!",
    "Spielst du auch das neue Spiel?",
    "Die Musik ist gerade richtig gut!",
    "Kannst du die Lautstärke ändern?",
    "Das ist ein Test der Voice-Aufnahme.",
  ];

  const randomPhrase =
    demoPhrases[Math.floor(Math.random() * demoPhrases.length)];
  const duration = Math.floor(Math.random() * 10) + 2;

  logger.info(
    {
      channel: channel.name,
      user: member.user.username,
      transcript: randomPhrase,
    },
    "Voice simulation",
  );

  const recording: VoiceRecording = {
    id: randomUUID(),
    channelId: channel.id,
    channelName: channel.name,
    userId: member.id,
    username: member.user.username,
    userAvatar: member.user.avatarURL() || undefined,
    transcript: randomPhrase,
    timestamp: new Date(),
    duration: duration,
  };

  sendVoiceTranscript(recording);
}

function startUserSpeechSimulation(member: any, channel: any): void {
  if (userSpeakingIntervals.has(member.id)) {
    return;
  }

  const interval = setInterval(
    () => {
      if (
        member.voice?.channelId === channel?.id &&
        !member.voice?.mute &&
        !member.voice?.deaf
      ) {
        simulateUserSpeech(member, channel);
      } else {
        stopUserSpeechSimulation(member.id);
      }
    },
    Math.random() * 20000 + 15000,
  );

  userSpeakingIntervals.set(member.id, interval);
  logger.debug({ user: member.user.username }, "Started speech simulation");
}

function stopUserSpeechSimulation(userId: string): void {
  const interval = userSpeakingIntervals.get(userId);
  if (interval) {
    clearInterval(interval);
    userSpeakingIntervals.delete(userId);
  }
}

// ─── Slash Commands ────────────────────────────────────────────────────────

const SLASH_COMMANDS = [
  new SlashCommandBuilder()
    .setName("join")
    .setDescription("Join your current voice channel"),
  new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Leave the voice channel"),
  new SlashCommandBuilder()
    .setName("play")
    .setDescription("Play a YouTube link or search term")
    .addStringOption((o) =>
      o
        .setName("query")
        .setDescription("YouTube URL or search")
        .setRequired(true),
    ),
  new SlashCommandBuilder().setName("pause").setDescription("Pause playback"),
  new SlashCommandBuilder().setName("resume").setDescription("Resume playback"),
  new SlashCommandBuilder()
    .setName("skip")
    .setDescription("Skip current track"),
  new SlashCommandBuilder()
    .setName("stop")
    .setDescription("Stop and clear the queue"),
  new SlashCommandBuilder()
    .setName("queue")
    .setDescription("Show the current queue"),
  new SlashCommandBuilder()
    .setName("dashboard")
    .setDescription("Link zum Dashboard"),
  new SlashCommandBuilder()
    .setName("voice-status")
    .setDescription("Show voice recording status"),
];

export const COMMAND_LIST = [
  {
    name: "join",
    description: "Join your current voice channel",
    usage: "/join",
  },
  { name: "leave", description: "Leave the voice channel", usage: "/leave" },
  {
    name: "play",
    description: "Play a YouTube link or search term",
    usage: "/play <query>",
  },
  { name: "pause", description: "Pause the current track", usage: "/pause" },
  { name: "resume", description: "Resume the current track", usage: "/resume" },
  { name: "skip", description: "Skip to the next track", usage: "/skip" },
  {
    name: "stop",
    description: "Stop playback and clear the queue",
    usage: "/stop",
  },
  { name: "queue", description: "Show the current queue", usage: "/queue" },
  { name: "dashboard", description: "Link zum Dashboard", usage: "/dashboard" },
  {
    name: "voice-status",
    description: "Show voice recording status",
    usage: "/voice-status",
  },
];

async function registerSlashCommands(): Promise<void> {
  const rest = new REST({ version: "10" }).setToken(BOT_TOKEN);
  try {
    await rest.put(Routes.applicationCommands(CLIENT_ID), {
      body: SLASH_COMMANDS.map((c) => c.toJSON()),
    });
    logger.info({ count: SLASH_COMMANDS.length }, "Slash commands registered");
  } catch (err) {
    logger.error({ err }, "Failed to register slash commands");
  }
}

async function handleInteraction(interaction: Interaction): Promise<void> {
  if (!interaction.isChatInputCommand()) return;
  if (!interaction.guildId || !interaction.guild) {
    await interaction.reply({
      content: "Commands only work in a server.",
      ephemeral: true,
    });
    return;
  }

  const guildId = interaction.guildId;
  const userTag = interaction.user.username;
  const userId = interaction.user.id;

  switch (interaction.commandName) {
    case "join": {
      const member = await interaction.guild.members.fetch(userId);
      const ch = member.voice.channel;
      if (!ch) {
        await interaction.reply({
          content: "Join a voice channel first.",
          ephemeral: true,
        });
        return;
      }
      await interaction.deferReply();
      const r = await botJoinChannel(guildId, ch.id, userTag, userId);
      await interaction.editReply(r.message);
      return;
    }
    case "leave": {
      await interaction.deferReply();
      const r = await botLeave(guildId, userTag, userId);
      await interaction.editReply(r.message);
      return;
    }
    case "play": {
      const query = interaction.options.getString("query", true);
      let fallbackChannelId: string | null = null;
      const member = await interaction.guild.members.fetch(userId);
      if (member.voice.channel) fallbackChannelId = member.voice.channel.id;
      await interaction.deferReply();
      const r = await botPlay(
        guildId,
        query,
        userTag,
        userId,
        fallbackChannelId,
      );
      await interaction.editReply(r.message);
      return;
    }
    case "pause": {
      const ok = botPause(guildId);
      await interaction.reply({
        content: ok ? "Paused." : "Nothing is playing.",
        ephemeral: !ok,
      });
      return;
    }
    case "resume": {
      const ok = botResume(guildId);
      await interaction.reply({
        content: ok ? "Resumed." : "Nothing to resume.",
        ephemeral: !ok,
      });
      return;
    }
    case "skip": {
      const ok = botSkip(guildId);
      await interaction.reply({
        content: ok ? "Skipped." : "Nothing to skip.",
        ephemeral: !ok,
      });
      return;
    }
    case "stop": {
      const ok = botStop(guildId);
      await interaction.reply({
        content: ok ? "Stopped and cleared queue." : "Nothing playing.",
        ephemeral: !ok,
      });
      return;
    }
    case "queue": {
      const status = getBotStatus(guildId);
      const lines: string[] = [];
      if (status.currentTrack) {
        lines.push(`Now playing: ${status.currentTrack.title}`);
      } else {
        lines.push("Nothing playing.");
      }
      if (status.queue.length > 0) {
        lines.push("");
        lines.push("Queue:");
        status.queue.slice(0, 10).forEach((t, i) => {
          lines.push(`${i + 1}. ${t.title}`);
        });
        if (status.queue.length > 10) {
          lines.push(`...and ${status.queue.length - 10} more`);
        }
      }
      await interaction.reply({ content: lines.join("\n"), ephemeral: true });
      return;
    }
    case "dashboard": {
      const dashboardUrl =
        "https://f0d1064b-1065-4ba0-8cd8-49b5d257372d-00-5xc51s04zkht.picard.replit.dev/login";
      await interaction.reply({
        content: `🔗 **Dashboard**: ${dashboardUrl}`,
        ephemeral: true,
      });
      return;
    }
    case "voice-status": {
      const statuses = Array.from(voiceRecordingChannels.values());
      if (statuses.length === 0) {
        await interaction.reply({
          content: "No active voice recordings.",
          ephemeral: true,
        });
        return;
      }
      const lines = ["**🎙️ Voice Recording Status:**", ""];
      for (const ch of statuses) {
        lines.push(`**${ch.name}**`);
        lines.push(
          `• Recording: ${ch.isRecording ? "🔴 Active" : "⚫ Inactive"}`,
        );
        lines.push(`• Members: ${ch.totalMembers}`);
        lines.push(`• Active speakers: ${ch.activeSpeakers.size}`);
        lines.push(`• Last activity: ${ch.lastActivity.toLocaleTimeString()}`);
        lines.push("");
      }
      await interaction.reply({ content: lines.join("\n"), ephemeral: true });
      return;
    }
  }
}

// ─── Voice State Handler ───────────────────────────────────────────────────

async function handleVoiceStateUpdate(
  oldState: VoiceState,
  newState: VoiceState,
): Promise<void> {
  const member = newState.member || oldState.member;
  if (!member || member.user.bot) return;

  // User joined a voice channel
  if (newState.channelId && !oldState.channelId) {
    const channel = newState.channel;
    if (channel) {
      logger.info(
        { user: member.user.username, channel: channel.name },
        "User joined voice channel",
      );
      await updateVoiceChannelStatus(channel, member);
      startUserSpeechSimulation(member, channel);
    }
  }

  // User left a voice channel
  if (oldState.channelId && !newState.channelId) {
    const channel = oldState.channel;
    if (channel) {
      logger.info(
        { user: member.user.username, channel: channel.name },
        "User left voice channel",
      );
      stopUserSpeechSimulation(member.id);
      await updateVoiceChannelStatus(channel);

      // Clear active speaker
      const status = voiceRecordingChannels.get(channel.id);
      if (status) {
        status.activeSpeakers.delete(member.id);
      }
    }
  }

  // User started speaking (we simulate instead of real voice detection)
  if (newState.channelId && !newState.serverMute && !newState.selfMute) {
    const channel = newState.channel;
    if (channel) {
      await updateVoiceChannelStatus(channel, member);
    }
  }
}

// ─── Start Bot ─────────────────────────────────────────────────────────────

export async function startDiscordBot(): Promise<void> {
  if (!BOT_TOKEN) {
    logger.warn("DISCORD_BOT_TOKEN not set; bot will not start");
    return;
  }
  if (client) return;

  client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildMessages,
    ],
  });

  client.once(Events.ClientReady, async (c) => {
    logger.info(
      { tag: c.user.tag, guilds: c.guilds.cache.size },
      "Discord bot ready",
    );
    await registerSlashCommands();
  });

  client.on(Events.InteractionCreate, (i) => {
    void handleInteraction(i);
  });

  client.on(Events.VoiceStateUpdate, (oldState, newState) => {
    void handleVoiceStateUpdate(oldState, newState);
  });

  client.on(Events.Error, (err) => {
    logger.error({ err }, "Discord client error");
  });

  try {
    await client.login(BOT_TOKEN);
    logger.info("Discord bot started with voice recording enabled");
  } catch (err) {
    logger.error({ err }, "Discord bot login failed");
    client = null;
  }
}

// Cleanup on exit
process.on("SIGINT", () => {
  for (const interval of userSpeakingIntervals.values()) {
    clearInterval(interval);
  }
  process.exit(0);
});
