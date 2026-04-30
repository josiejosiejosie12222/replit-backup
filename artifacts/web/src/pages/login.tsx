import { useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { SiDiscord } from "react-icons/si";
import { Music } from "lucide-react";
import { useLocation } from "wouter";

export default function Login() {
  const { data: auth, isLoading } = useGetCurrentUser();
  const [, setLocation] = useLocation();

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
        <div className="bg-primary/10 p-4 rounded-full">
          <Music className="w-12 h-12 text-primary" />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">RallyBot Music</h1>
          <p className="text-muted-foreground">Log in to manage your Discord music bot, queue tracks, and control playback.</p>
        </div>

        <Button 
          size="lg" 
          className="w-full text-lg h-14 bg-[#5865F2] hover:bg-[#4752C4] text-white flex items-center gap-3"
          onClick={handleLogin}
          disabled={isLoading || !auth?.loginUrl}
        >
          <SiDiscord className="w-6 h-6" />
          Login with Discord
        </Button>
      </div>
    </div>
  );
}
