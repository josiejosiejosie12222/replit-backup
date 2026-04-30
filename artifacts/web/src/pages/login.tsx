import { useEffect, useState } from "react";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { SiDiscord } from "react-icons/si";
import { ShieldAlert, MessageSquare } from "lucide-react";
import { useLocation } from "wouter";

export default function Login() {
  const { data: auth, isLoading } = useGetCurrentUser();
  const [, setLocation] = useLocation();
  const [showSecurityNotice, setShowSecurityNotice] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("security") === "1") {
      setShowSecurityNotice(true);
      params.delete("security");
      const newSearch = params.toString();
      const newUrl =
        window.location.pathname +
        (newSearch ? "?" + newSearch : "") +
        window.location.hash;
      window.history.replaceState({}, "", newUrl);
    }
  }, []);

  if (auth?.authenticated) {
    setLocation("/dashboard");
    return null;
  }

  const handleLogin = () => {
    if (auth?.loginUrl) {
      window.location.href = auth.loginUrl;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md flex flex-col items-center text-center space-y-8">
        {showSecurityNotice && (
          <Alert className="text-left border-yellow-500/40 bg-yellow-500/10">
            <ShieldAlert className="h-4 w-4 text-yellow-500" />
            <AlertTitle className="text-yellow-300">
              Aus Sicherheitsgründen abgemeldet
            </AlertTitle>
            <AlertDescription className="text-muted-foreground">
              Beim Neuladen der Seite wirst du automatisch abgemeldet. Bitte
              melde dich erneut an, um fortzufahren.
            </AlertDescription>
          </Alert>
        )}

        <div className="bg-primary/10 p-4 rounded-full">
          <MessageSquare className="w-12 h-12 text-primary" />
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Discord Web Interface
          </h1>
          <p className="text-muted-foreground">
            Melde dich an, um deinen Discord-Musikbot zu verwalten, Tracks in
            die Warteschlange zu legen und die Wiedergabe zu steuern.
          </p>
        </div>

        <Button
          size="lg"
          className="w-full text-lg h-14 bg-[#5865F2] hover:bg-[#4752C4] text-white flex items-center gap-3"
          onClick={handleLogin}
          disabled={isLoading || !auth?.loginUrl}
        >
          <SiDiscord className="w-6 h-6" />
          Mit Discord anmelden
        </Button>
      </div>
    </div>
  );
}
