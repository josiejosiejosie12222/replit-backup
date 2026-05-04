import { useEffect, useState } from "react";

interface VoiceRecording {
  id: string;
  channelId: string;
  channelName: string;
  userId: string;
  username: string;
  userAvatar?: string;
  transcript: string;
  timestamp: string;
  duration?: number;
}

export function useVoiceStream() {
  const [recordings, setRecordings] = useState<VoiceRecording[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const eventSource = new EventSource("/api/voice/stream");

    eventSource.onopen = () => {
      setIsConnected(true);
      console.log("SSE Connected");
    };

    eventSource.onmessage = (event) => {
      const newRecording = JSON.parse(event.data);
      setRecordings((prev) => [newRecording, ...prev].slice(0, 200));
    };

    eventSource.onerror = () => {
      setIsConnected(false);
      console.error("SSE Connection error");
    };

    return () => {
      eventSource.close();
    };
  }, []);

  return { recordings, isConnected };
}
