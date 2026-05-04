import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, useState } from "react";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Player from "@/pages/player";
import Commands from "@/pages/commands";
import Logs from "@/pages/logs";
import Settings from "@/pages/settings";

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
      <Route path="/logs">
        <AppLayout>
          <Logs />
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

      let wasAuthed = false;
      try {
        const meRes = await fetch("/api/auth/me", { credentials: "include" });
        if (meRes.ok) {
          const meData = (await meRes.json()) as { authenticated?: boolean };
          wasAuthed = !!meData.authenticated;
        }
      } catch {
        // ignore
      }

      if (wasAuthed) {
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
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        Wird geladen...
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
