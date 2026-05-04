import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, useState } from "react";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout";
import { RoleProvider } from "@/hooks/use-role";
import { getGetCurrentUserQueryKey } from "@workspace/api-client-react";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Player from "@/pages/player";
import Commands from "@/pages/commands";
import MyRoles from "@/pages/my-roles";
import Logs from "@/pages/logs";
import Settings from "@/pages/settings";
import Tickets from "@/pages/tickets";
import LastSongs from "@/pages/last-songs";
import Giveaway from "@/pages/giveaway";
import Status from "@/pages/status";
// NEU: Voice Seiten importieren
import VoiceRecordings from "@/pages/voice-recordings";
import VoiceChannels from "@/pages/voice-channels";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/dashboard">
        <AppLayout>
          <Dashboard />
        </AppLayout>
      </Route>
      <Route path="/last-songs">
        <AppLayout>
          <LastSongs />
        </AppLayout>
      </Route>
      <Route path="/giveaway">
        <AppLayout>
          <Giveaway />
        </AppLayout>
      </Route>
      <Route path="/player">
        <AppLayout>
          <Player />
        </AppLayout>
      </Route>
      <Route path="/commands">
        <AppLayout>
          <Commands />
        </AppLayout>
      </Route>
      <Route path="/my-roles">
        <AppLayout>
          <MyRoles />
        </AppLayout>
      </Route>
      <Route path="/status">
        <AppLayout>
          <Status />
        </AppLayout>
      </Route>
      <Route path="/logs">
        <AppLayout>
          <Logs />
        </AppLayout>
      </Route>
      <Route path="/tickets">
        <AppLayout>
          <Tickets />
        </AppLayout>
      </Route>
      {/* NEUE VOICE ROUTEN */}
      <Route path="/voice-recordings">
        <AppLayout>
          <VoiceRecordings />
        </AppLayout>
      </Route>
      <Route path="/voice-channels">
        <AppLayout>
          <VoiceChannels />
        </AppLayout>
      </Route>
      <Route path="/settings">
        <AppLayout>
          <Settings />
        </AppLayout>
      </Route>
      <Route path="/">
        <AppLayout>
          <Dashboard />
        </AppLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function buildAppPath(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return base + path;
}

function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("dark");

    const style = document.createElement("style");
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,100..900;1,100..900&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&display=swap');

      @keyframes rgbPulse {
        0% { opacity: 0.1; transform: scale(1); }
        50% { opacity: 0.3; transform: scale(1.05); }
        100% { opacity: 0.1; transform: scale(1); }
      }

      @keyframes rgbBorder {
        0% { border-color: rgba(139, 92, 246, 0.3); box-shadow: 0 0 10px rgba(139, 92, 246, 0.2); }
        25% { border-color: rgba(6, 182, 212, 0.3); box-shadow: 0 0 20px rgba(6, 182, 212, 0.3); }
        50% { border-color: rgba(245, 158, 11, 0.3); box-shadow: 0 0 30px rgba(245, 158, 11, 0.4); }
        75% { border-color: rgba(16, 185, 129, 0.3); box-shadow: 0 0 20px rgba(16, 185, 129, 0.3); }
        100% { border-color: rgba(139, 92, 246, 0.3); box-shadow: 0 0 10px rgba(139, 92, 246, 0.2); }
      }

      @keyframes textRgb {
        0% { text-shadow: 0 0 10px rgba(139, 92, 246, 0.5); }
        25% { text-shadow: 0 0 20px rgba(6, 182, 212, 0.5), 0 0 10px rgba(139, 92, 246, 0.3); }
        50% { text-shadow: 0 0 30px rgba(245, 158, 11, 0.5), 0 0 15px rgba(139, 92, 246, 0.3); }
        75% { text-shadow: 0 0 20px rgba(16, 185, 129, 0.5), 0 0 10px rgba(139, 92, 246, 0.3); }
        100% { text-shadow: 0 0 10px rgba(139, 92, 246, 0.5); }
      }

      @keyframes rgbSpin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }

      @keyframes gradientShift {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }

      .animate-rgb-border {
        animation: rgbBorder 4s ease infinite;
      }

      .animate-rgb-text {
        animation: textRgb 3s ease infinite;
      }

      .animate-gradient-shift {
        background-size: 200% auto;
        animation: gradientShift 3s linear infinite;
      }

      body {
        font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        letter-spacing: -0.01em;
      }

      .font-mono {
        font-family: 'JetBrains Mono', 'Fira Code', monospace;
      }

      .tabular-nums {
        font-feature-settings: 'tnum';
      }

      ::-webkit-scrollbar {
        width: 6px;
        height: 6px;
      }

      ::-webkit-scrollbar-track {
        background: rgba(255, 255, 255, 0.05);
        border-radius: 3px;
      }

      ::-webkit-scrollbar-thumb {
        background: linear-gradient(135deg, #8b5cf6, #06b6d4);
        border-radius: 3px;
      }

      ::-webkit-scrollbar-thumb:hover {
        background: linear-gradient(135deg, #a78bfa, #22d3ee);
      }

      ::selection {
        background: rgba(139, 92, 246, 0.3);
        color: white;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const url = new URL(window.location.href);
      const isFreshLogin = url.searchParams.get("fresh_login") === "1";

      if (isFreshLogin) {
        url.searchParams.delete("fresh_login");
        const newPath = url.pathname + url.search + url.hash;
        window.history.replaceState({}, "", newPath);
        if (!cancelled) setReady(true);
        return;
      }

      let meData: { authenticated?: boolean } | null = null;
      try {
        const meRes = await fetch("/api/auth/me", { credentials: "include" });
        if (meRes.ok) {
          meData = await meRes.json();
          // Prefill QueryClient cache so AppLayout doesn't re-fetch
          queryClient.setQueryData(getGetCurrentUserQueryKey(), meData);
        }
      } catch {
        // ignore
      }

      if (meData?.authenticated) {
        try {
          await fetch("/api/auth/logout", {
            method: "POST",
            credentials: "include",
          });
        } catch {
          // ignore
        }
        window.location.replace(buildAppPath("/login?security=1"));
        return;
      }

      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/20 rounded-full blur-[120px] animate-pulse delay-1000" />
          <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-pink-600/20 rounded-full blur-[120px] animate-pulse delay-2000" />
          <div className="absolute inset-0 bg-grid-white/[0.02]" />
        </div>

        <div className="relative z-10 flex flex-col items-center gap-6">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500 via-cyan-500 to-emerald-500 blur-2xl opacity-60 animate-pulse" />
            <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 via-cyan-500 to-emerald-500 flex items-center justify-center shadow-2xl animate-rgb-border">
              <div className="absolute inset-1 rounded-full bg-slate-950 flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-white animate-rgb-text"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    strokeDasharray="31.4 31.4"
                    strokeLinecap="round"
                  >
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 12 12"
                      to="360 12 12"
                      dur="1.5s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <path d="M12 8v4l3 3" />
                </svg>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-center">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent animate-gradient-shift font-serif tracking-tight">
              Discord Web Interface
            </h2>
            <p className="text-slate-400 font-light tracking-wide flex items-center gap-2 justify-center">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Wird geladen...
              <span className="inline-flex gap-1">
                <span
                  className="w-1 h-1 rounded-full bg-purple-400 animate-bounce"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="w-1 h-1 rounded-full bg-cyan-400 animate-bounce"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="w-1 h-1 rounded-full bg-emerald-400 animate-bounce"
                  style={{ animationDelay: "300ms" }}
                />
              </span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <RoleProvider>
            <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
              <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-0 -left-80 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[140px] animate-pulse" />
                <div className="absolute top-1/3 -right-80 w-[600px] h-[600px] bg-cyan-600/20 rounded-full blur-[140px] animate-pulse delay-700" />
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-pink-600/15 rounded-full blur-[140px] animate-pulse delay-1400" />
                <div className="absolute top-1/2 left-1/3 w-[400px] h-[400px] bg-amber-600/10 rounded-full blur-[100px] animate-pulse delay-2100" />
                <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] bg-emerald-600/10 rounded-full blur-[100px] animate-pulse delay-2800" />
                <div className="absolute inset-0 bg-[linear-gradient(rgba(139,92,246,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(139,92,246,0.02)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-transparent pointer-events-none" />
              </div>

              <div className="fixed bottom-6 right-6 z-50 flex gap-2">
                <div className="px-3 py-1.5 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 text-xs text-slate-400 font-mono">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-2" />
                  System Online
                </div>
                <div className="px-3 py-1.5 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 text-xs font-mono">
                  <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                    RGB Mode
                  </span>
                </div>
              </div>

              <div className="relative z-10">
                <Router />
              </div>
            </div>
          </RoleProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
