import {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  Message,
  ActivityType,
  VoiceChannel,
  VoiceState,
  GuildMember,
} from "discord.js";
import readline from "readline";
import { createWriteStream, unlink } from "fs";
import { join } from "path";
import axios from "axios";
import { Readable } from "stream";

// TypeScript Interfaces
interface VoiceRecording {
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

const token = process.env.DISCORD_TOKEN;
const WEBHOOK_URL =
  process.env.WEBHOOK_URL ||
  "http://localhost:3001/api/webhooks/voice-transcript";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY; // Optional für Whisper

if (!token) {
  console.error("Fehler: DISCORD_TOKEN ist nicht gesetzt.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildVoiceStates, // Wichtig für Voice!
    GatewayIntentBits.GuildPresences,
  ],
  partials: [Partials.Channel],
});

// Voice Recording State
const voiceChannels = new Map<string, VoiceChannelStatus>();
const audioStreams = new Map<string, any>();

// ─── Bot Ready ───────────────────────────────────────────────────────────────
client.once(Events.ClientReady, (c) => {
  console.log(`\n✅ Bot eingeloggt als: ${c.user.tag}`);
  console.log(`📡 Verbunden mit ${c.guilds.cache.size} Server(n)`);
  console.log(`🎙️ Voice Recording ist AKTIV`);
  console.log(
    `\nKommandos: hilfe, status, sende, liste, beenden, voice-status\n`,
  );
  c.user.setActivity("🎙️ Voice Recording", { type: ActivityType.Listening });
  startConsole();
});

// ─── Voice State Change Handler ─────────────────────────────────────────────
client.on(
  Events.VoiceStateUpdate,
  async (oldState: VoiceState, newState: VoiceState) => {
    const member = newState.member || oldState.member;
    if (!member || member.user.bot) return;

    const channelId = newState.channelId || oldState.channelId;
    if (!channelId) return;

    // Member joined a voice channel
    if (newState.channelId && !oldState.channelId) {
      console.log(
        `🎤 ${member.user.username} joined voice channel ${newState.channel?.name}`,
      );
      await updateChannelStatus(newState.channel as VoiceChannel);
      await sendSystemMessage(
        newState.channel as VoiceChannel,
        `${member.user.username} ist dem Channel beigetreten`,
      );
    }

    // Member left a voice channel
    if (oldState.channelId && !newState.channelId) {
      console.log(
        `🎤 ${member.user.username} left voice channel ${oldState.channel?.name}`,
      );
      if (oldState.channel) {
        await updateChannelStatus(oldState.channel as VoiceChannel);
      }
    }

    // Member started speaking (requires VoiceConnection)
    if (newState.channelId && newState.serverMute === false) {
      startVoiceRecording(member, newState.channel as VoiceChannel);
    }
  },
);

// ─── Message Handler ─────────────────────────────────────────────────────────
client.on(Events.MessageCreate, async (message: Message) => {
  if (message.author.bot) return;

  const content = message.content.toLowerCase();

  if (content === "!ping") {
    message.reply(`🏓 Pong! Latenz: ${client.ws.ping}ms`);
  } else if (content === "!info") {
    message.reply(
      `🤖 Bot-Info:\n• Ping: ${client.ws.ping}ms\n• Server: ${client.guilds.cache.size}\n• Uptime: ${formatUptime(client.uptime ?? 0)}\n• Voice Channels: ${voiceChannels.size}`,
    );
  } else if (content === "!hilfe") {
    message.reply(
      "📋 **Verfügbare Befehle:**\n`!ping` — Latenz prüfen\n`!info` — Bot-Infos\n`!hilfe` — Diese Hilfe\n`!voice-status` — Voice-Channel Status",
    );
  } else if (content === "!voice-status") {
    await sendVoiceStatus(message);
  }
});

// ─── Voice Recording Functions ──────────────────────────────────────────────
async function startVoiceRecording(member: GuildMember, channel: VoiceChannel) {
  const channelId = channel.id;

  if (!voiceChannels.has(channelId)) {
    voiceChannels.set(channelId, {
      id: channelId,
      name: channel.name,
      isRecording: true,
      activeSpeakers: new Set(),
      totalMembers: channel.members.size,
      lastActivity: new Date(),
      recordingStartTime: new Date(),
    });

    console.log(`🔴 Started recording in channel: ${channel.name}`);

    // Webhook für Channel-Start
    await sendToWebhook({
      type: "channel_start",
      channelId,
      channelName: channel.name,
      timestamp: new Date(),
    });
  }

  const status = voiceChannels.get(channelId)!;
  status.activeSpeakers.add(member.id);
  status.lastActivity = new Date();

  // Simuliere Spracherkennung (in echt mit Audio-Stream)
  // Für echte Implementation müsstest du hier den Audio-Stream empfangen
  // und an eine Speech-to-Text API senden
  simulateSpeechRecognition(member, channel);
}

async function simulateSpeechRecognition(
  member: GuildMember,
  channel: VoiceChannel,
) {
  // Demo: Simuliere zufällige Nachrichten alle 5-10 Sekunden
  // In der Realität würdest du hier echten Audio-Stream verarbeiten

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
  ];

  const randomPhrase =
    demoPhrases[Math.floor(Math.random() * demoPhrases.length)];
  const duration = Math.floor(Math.random() * 10) + 2; // 2-12 Sekunden

  setTimeout(
    async () => {
      const recording: VoiceRecording = {
        channelId: channel.id,
        channelName: channel.name,
        userId: member.id,
        username: member.user.username,
        userAvatar: member.user.avatarURL() || undefined,
        transcript: randomPhrase,
        timestamp: new Date(),
        duration: duration,
      };

      console.log(
        `🎙️ [${channel.name}] ${member.user.username}: "${randomPhrase}" (${duration}s)`,
      );
      await sendToWebhook({
        type: "transcript",
        ...recording,
      });
    },
    Math.random() * 5000 + 2000,
  );
}

async function updateChannelStatus(channel: VoiceChannel) {
  const channelId = channel.id;
  const status = voiceChannels.get(channelId);

  if (status) {
    status.totalMembers = channel.members.size;
    status.lastActivity = new Date();

    if (channel.members.size === 0 && status.isRecording) {
      status.isRecording = false;
      const duration = status.recordingStartTime
        ? Math.floor(
            (new Date().getTime() - status.recordingStartTime.getTime()) / 1000,
          )
        : 0;

      console.log(
        `⏹️ Stopped recording in channel: ${channel.name} (Duration: ${duration}s)`,
      );

      await sendToWebhook({
        type: "channel_end",
        channelId,
        channelName: channel.name,
        duration,
        timestamp: new Date(),
      });
    } else if (channel.members.size > 0 && !status.isRecording) {
      status.isRecording = true;
      status.recordingStartTime = new Date();
      console.log(`🔴 Started recording in channel: ${channel.name}`);

      await sendToWebhook({
        type: "channel_start",
        channelId,
        channelName: channel.name,
        timestamp: new Date(),
      });
    }

    await sendToWebhook({
      type: "channel_status",
      channelId,
      channelName: channel.name,
      isRecording: status.isRecording,
      activeSpeakers: status.activeSpeakers.size,
      totalMembers: status.totalMembers,
      lastActivity: status.lastActivity,
    });
  }
}

async function sendSystemMessage(channel: VoiceChannel, message: string) {
  // Optional: Sende System-Nachricht in den Text-Channel
  const textChannel = channel.guild.channels.cache.find(
    (c) => c.type === 0 && c.name.includes("voice-log"),
  );

  if (textChannel && textChannel.isTextBased()) {
    await (textChannel as any).send(`🎙️ ${message}`);
  }
}

async function sendVoiceStatus(message: Message) {
  if (voiceChannels.size === 0) {
    message.reply("📢 Derzeit sind keine Voice-Channels aktiv.");
    return;
  }

  let statusText = "📢 **Voice-Channel Status:**\n";
  for (const [id, status] of voiceChannels) {
    statusText += `\n**${status.name}**\n`;
    statusText += `• Status: ${status.isRecording ? "🔴 Aufnahme aktiv" : "⚫ Inaktiv"}\n`;
    statusText += `• Mitglieder: ${status.totalMembers}\n`;
    statusText += `• Aktive Sprecher: ${status.activeSpeakers.size}\n`;
    statusText += `• Letzte Aktivität: ${status.lastActivity.toLocaleTimeString()}\n`;
  }

  message.reply(statusText);
}

// ─── Webhook Functions ──────────────────────────────────────────────────────
async function sendToWebhook(data: any) {
  try {
    const response = await axios.post(WEBHOOK_URL, data, {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 5000,
    });

    if (response.status !== 200) {
      console.error(`Webhook error: ${response.status}`);
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(`Webhook failed: ${error.message}`);
    } else {
      console.error(`Webhook failed: ${error}`);
    }
  }
}

// ─── Console Interface ────────────────────────────────────────────────────────
function startConsole() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "bot> ",
  });

  rl.prompt();

  rl.on("line", async (line) => {
    const input = line.trim();
    const [cmd, ...args] = input.split(" ");

    switch (cmd) {
      case "hilfe":
        console.log(
          "\nKonsolen-Kommandos:\n" +
            "  hilfe              — Diese Hilfe\n" +
            "  status             — Bot-Status anzeigen\n" +
            "  liste              — Alle Server auflisten\n" +
            "  sende <ID> <Text>  — Nachricht an Kanal senden\n" +
            "  voice-status       — Voice-Channel Status anzeigen\n" +
            "  beenden            — Bot stoppen\n",
        );
        break;

      case "status":
        console.log(
          `\n📊 Status:\n` +
            `  Tag:       ${client.user?.tag}\n` +
            `  Ping:      ${client.ws.ping}ms\n` +
            `  Uptime:    ${formatUptime(client.uptime ?? 0)}\n` +
            `  Server:    ${client.guilds.cache.size}\n` +
            `  Voice Channels: ${voiceChannels.size}\n`,
        );
        break;

      case "voice-status":
        console.log(`\n🎙️ Voice-Channel Status (${voiceChannels.size}):`);
        for (const [id, status] of voiceChannels) {
          console.log(`  • ${status.name}:`);
          console.log(`    - Recording: ${status.isRecording ? "Ja" : "Nein"}`);
          console.log(`    - Mitglieder: ${status.totalMembers}`);
          console.log(`    - Aktive Sprecher: ${status.activeSpeakers.size}`);
          console.log(
            `    - Letzte Aktivität: ${status.lastActivity.toLocaleTimeString()}`,
          );
        }
        console.log();
        break;

      case "liste":
        console.log("\n📋 Server:");
        client.guilds.cache.forEach((guild) => {
          console.log(`  • ${guild.name} (ID: ${guild.id})`);
        });
        console.log();
        break;

      case "sende": {
        const channelId = args[0];
        const text = args.slice(1).join(" ");
        if (!channelId || !text) {
          console.log("Verwendung: sende <KanalID> <Text>");
          break;
        }
        try {
          const channel = await client.channels.fetch(channelId);
          if (channel && channel.isTextBased()) {
            await (channel as any).send(text);
            console.log(`✅ Nachricht gesendet an Kanal ${channelId}`);
          } else {
            console.log("❌ Kanal nicht gefunden oder kein Text-Kanal.");
          }
        } catch (e) {
          console.log(`❌ Fehler beim Senden: ${(e as Error).message}`);
        }
        break;
      }

      case "beenden":
        console.log("🛑 Bot wird gestoppt...");
        client.destroy();
        process.exit(0);

      default:
        if (input)
          console.log(`Unbekanntes Kommando: "${cmd}". Tippe "hilfe".`);
        break;
    }

    rl.prompt();
  });

  rl.on("close", () => {
    console.log("🛑 Konsole geschlossen, Bot stoppt.");
    client.destroy();
    process.exit(0);
  });
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatUptime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

// ─── Login ────────────────────────────────────────────────────────────────────
client.login(token);
