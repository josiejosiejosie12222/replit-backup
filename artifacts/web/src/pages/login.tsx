import { useEffect, useState, useRef } from "react";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SiDiscord } from "react-icons/si";
import {
  ShieldAlert,
  MessageSquare,
  Sparkles,
  Zap,
  Shield,
  Crown,
  Star,
  Gem,
  Fingerprint,
  Music,
  Key,
  AlertCircle,
  CheckCircle,
  Loader2,
  LogIn,
} from "lucide-react";
import { useLocation } from "wouter";

// Helper-Funktionen für benutzerspezifische 2FA
const getTwoFAStorageKeys = (userId: string) => ({
  enabled: `2fa_enabled_${userId}`,
  secret: `2fa_secret_${userId}`,
});

export default function Login() {
  const { data: auth, isLoading, refetch } = useGetCurrentUser();
  const [, setLocation] = useLocation();
  const [showSecurityNotice, setShowSecurityNotice] = useState(false);
  const [activeRGB, setActiveRGB] = useState(0);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // 2FA State
  const [is2FADialogOpen, setIs2FADialogOpen] = useState(false);
  const [twoFACode, setTwoFACode] = useState("");
  const [twoFAError, setTwoFAError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isChecking2FA, setIsChecking2FA] = useState(true);

  // Advanced RGB cycling with multiple speeds
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveRGB((prev) => (prev + 1) % 360);
    }, 30);
    return () => clearInterval(interval);
  }, []);

  // Mouse tracking for interactive RGB effects
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMousePosition({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Prüfe ob 2FA für einen Benutzer aktiviert ist
  const is2FAEnabledForUser = (userId: string) => {
    const keys = getTwoFAStorageKeys(userId);
    return localStorage.getItem(keys.enabled) === "true";
  };

  // Prüfe 2FA-Status nach Discord-Login
  useEffect(() => {
    const check2FAStatus = async () => {
      setIsChecking2FA(true);

      if (auth?.authenticated && auth?.user?.id) {
        const userId = auth.user.id;
        const sessionVerified = sessionStorage.getItem(
          `2fa_verified_${userId}`,
        );

        if (is2FAEnabledForUser(userId)) {
          // 2FA ist aktiviert
          if (sessionVerified === "true") {
            // Bereits verifiziert in dieser Session -> Zugriff erlauben
            setLocation("/dashboard");
          } else {
            // Noch nicht verifiziert -> 2FA Dialog anzeigen
            setIs2FADialogOpen(true);
          }
        } else {
          // Keine 2FA aktiviert -> Direkter Zugriff
          setLocation("/dashboard");
        }
      }

      setIsChecking2FA(false);
    };

    check2FAStatus();
  }, [auth, setLocation]);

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

  const handleLogin = () => {
    if (auth?.loginUrl) {
      window.location.href = auth.loginUrl;
    }
  };

  const handleVerify2FA = async () => {
    if (!auth?.user?.id) {
      setTwoFAError("Benutzer nicht gefunden");
      return;
    }

    if (!twoFACode) {
      setTwoFAError("Bitte gib deinen 2FA-Code ein");
      return;
    }

    if (twoFACode.length !== 4 || !/^\d+$/.test(twoFACode)) {
      setTwoFAError("Bitte gib einen gültigen 4-stelligen Zahlencode ein");
      return;
    }

    const keys = getTwoFAStorageKeys(auth.user.id);
    const savedSecret = localStorage.getItem(keys.secret);

    if (twoFACode !== savedSecret) {
      setTwoFAError("Der eingegebene Code ist falsch");
      return;
    }

    setIsVerifying(true);
    setTwoFAError("");

    setTimeout(() => {
      setIsVerifying(false);
      setIs2FADialogOpen(false);
      setTwoFACode("");

      // 2FA-Status in Session speichern (für diese Browser-Session)
      sessionStorage.setItem(`2fa_verified_${auth.user.id}`, "true");

      // Zugriff auf Dashboard erlauben
      setLocation("/dashboard");
    }, 1000);
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (e) {
      console.error("Logout error:", e);
    }

    if (auth?.user?.id) {
      sessionStorage.removeItem(`2fa_verified_${auth.user.id}`);
    }

    window.location.reload();
  };

  // Wenn keine 2FA-Prüfung läuft und nicht authentifiziert, zeige Login-Formular
  if (!isChecking2FA && !auth?.authenticated) {
    // Zeige Login-Seite
  }

  const rgbGradient = `linear-gradient(135deg, hsl(${activeRGB}, 100%, 60%), hsl(${(activeRGB + 60) % 360}, 100%, 60%), hsl(${(activeRGB + 120) % 360}, 100%, 60%))`;
  const rgbGlow = `0 0 40px hsl(${activeRGB}, 100%, 50%), 0 0 80px hsl(${(activeRGB + 60) % 360}, 100%, 50%), 0 0 120px hsl(${(activeRGB + 120) % 360}, 100%, 50%)`;

  // Während der Prüfung Ladebildschirm anzeigen
  if (isChecking2FA) {
    return (
      <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/20 rounded-full blur-[120px] animate-pulse delay-1000" />
        </div>
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 blur-2xl opacity-60 animate-pulse" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            </div>
          </div>
          <p className="text-slate-400 font-light animate-pulse">
            Wird überprüft...
          </p>
        </div>
      </div>
    );
  }

  // Login-Seite für nicht authentifizierte Benutzer
  if (!auth?.authenticated) {
    return (
      <div
        ref={containerRef}
        className="relative min-h-screen overflow-hidden"
        style={{
          background: `radial-gradient(ellipse at ${mousePosition.x}% ${mousePosition.y}%, 
            hsl(${activeRGB}, 80%, 15%), 
            hsl(${(activeRGB + 120) % 360}, 80%, 8%), 
            #020617)`,
        }}
      >
        {/* Animated RGB Particle System */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full animate-float"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                width: `${Math.random() * 4 + 1}px`,
                height: `${Math.random() * 4 + 1}px`,
                background: `hsl(${(activeRGB + i * 72) % 360}, 100%, 60%)`,
                animationDelay: `${Math.random() * 5}s`,
                animationDuration: `${Math.random() * 10 + 5}s`,
                opacity: Math.random() * 0.5 + 0.2,
                filter: `blur(${Math.random() * 2}px)`,
              }}
            />
          ))}
        </div>

        {/* RGB Ambient Orbs with 3D effect */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="absolute top-1/4 left-1/4 w-[800px] h-[800px] rounded-full animate-pulse-slow"
            style={{
              background: `radial-gradient(circle, hsl(${activeRGB}, 70%, 30%) 0%, transparent 70%)`,
              filter: "blur(100px)",
              transform: `translate(${mousePosition.x * 0.02}%, ${mousePosition.y * 0.02}%)`,
            }}
          />
          <div
            className="absolute bottom-1/4 right-1/4 w-[800px] h-[800px] rounded-full animate-pulse-slow delay-1000"
            style={{
              background: `radial-gradient(circle, hsl(${(activeRGB + 120) % 360}, 70%, 30%) 0%, transparent 70%)`,
              filter: "blur(100px)",
              transform: `translate(${-mousePosition.x * 0.02}%, ${-mousePosition.y * 0.02}%)`,
            }}
          />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full"
            style={{
              background: `radial-gradient(circle, hsl(${(activeRGB + 240) % 360}, 70%, 20%) 0%, transparent 70%)`,
              filter: "blur(80px)",
            }}
          />
        </div>

        {/* Advanced Grid Overlay */}
        <div className="absolute inset-0 pointer-events-none">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `
                linear-gradient(hsl(${activeRGB}, 80%, 20%) 1px, transparent 1px),
                linear-gradient(90deg, hsl(${activeRGB}, 80%, 20%) 1px, transparent 1px)
              `,
              backgroundSize: "60px 60px",
              opacity: 0.05,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `
                radial-gradient(circle at 1px 1px, hsl(${activeRGB}, 100%, 60%) 1px, transparent 1px)
              `,
              backgroundSize: "40px 40px",
              opacity: 0.1,
            }}
          />
        </div>

        {/* Main Content */}
        <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-lg flex flex-col items-center text-center space-y-10">
            {/* Security Notice with RGB */}
            {showSecurityNotice && (
              <Alert className="text-left border-yellow-500/40 bg-yellow-500/10 backdrop-blur-xl animate-slide-down">
                <ShieldAlert className="h-5 w-5 text-yellow-500" />
                <AlertTitle className="text-yellow-300 font-bold tracking-tight">
                  Aus Sicherheitsgründen abgemeldet
                </AlertTitle>
                <AlertDescription className="text-slate-300 font-light">
                  Bitte melde dich erneut an, um fortzufahren.
                </AlertDescription>
              </Alert>
            )}

            {/* Premium Logo with 3D RGB Effect */}
            <div className="relative group cursor-pointer">
              <div
                className="absolute inset-0 rounded-full blur-3xl animate-pulse-slow"
                style={{ background: rgbGradient, opacity: 0.4 }}
              />
              <div
                className="absolute -inset-3 rounded-full blur-2xl animate-pulse-slow delay-500"
                style={{ background: rgbGradient, opacity: 0.3 }}
              />
              <div
                className="absolute -inset-6 rounded-full blur-xl animate-pulse-slow delay-1000"
                style={{ background: rgbGradient, opacity: 0.2 }}
              />

              <div
                className="absolute -inset-4 rounded-full animate-spin-slow"
                style={{
                  border: `2px solid ${rgbGradient}`,
                  borderTopColor: "transparent",
                  borderRightColor: "transparent",
                }}
              />

              <div className="relative p-6 rounded-3xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 backdrop-blur-2xl border border-white/20 shadow-2xl overflow-hidden group-hover:scale-110 transition-all duration-700">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-cyan-500/20 animate-gradient-shift" />
                <MessageSquare
                  className="relative w-16 h-16 text-white"
                  style={{ textShadow: rgbGlow }}
                />
              </div>

              <div className="absolute -top-2 -right-2 p-1.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 shadow-lg">
                <Crown className="w-3 h-3 text-white" />
              </div>
            </div>

            {/* Premium Title */}
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3">
                <Star className="w-5 h-5 text-amber-400 animate-pulse" />
                <h1 className="text-6xl font-black tracking-tighter bg-gradient-to-r from-purple-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent font-serif animate-gradient-shift">
                  Discord Web Interface
                </h1>
                <Gem className="w-5 h-5 text-cyan-400 animate-pulse delay-500" />
              </div>

              {/* Premium Status Badges */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 hover:border-purple-500/50 transition-all duration-300">
                  <div className="relative">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <div className="absolute inset-0 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  </div>
                  <span className="text-sm text-slate-300 font-mono">
                    24/7 Active
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 hover:border-cyan-500/50 transition-all duration-300">
                  <Fingerprint className="w-3 h-3 text-cyan-400" />
                  <span className="text-sm text-slate-300 font-mono">
                    Secure OAuth2
                  </span>
                </div>

                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 hover:border-purple-500/50 transition-all duration-300">
                  <Sparkles className="w-3 h-3 text-purple-400 animate-pulse" />
                  <span className="text-sm bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent font-bold">
                    RGB Premium
                  </span>
                </div>
              </div>

              {/* Description with Glow */}
              <p className="text-slate-300 font-light leading-relaxed max-w-md mx-auto backdrop-blur-sm bg-white/5 rounded-2xl p-6 border border-white/10">
                Melde dich an um Zugriff auf die Website zu bekommen!
              </p>
            </div>

            {/* Premium Discord Login Button */}
            <div className="w-full max-w-md space-y-6">
              <Button
                size="lg"
                className="relative group w-full text-lg py-7 bg-gradient-to-r from-[#5865F2] to-[#4752C4] hover:from-[#4752C4] hover:to-[#3c45a5] text-white flex items-center justify-center gap-4 overflow-hidden transition-all duration-500 hover:scale-[1.02] rounded-2xl shadow-2xl"
                onClick={handleLogin}
                disabled={isLoading || !auth?.loginUrl}
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/50 via-cyan-500/50 to-emerald-500/50 animate-gradient-shift" />
                  <div
                    className="absolute inset-0"
                    style={{ boxShadow: `inset 0 0 50px ${rgbGlow}` }}
                  />
                </div>

                <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,hsla(0,0%,100%,0.2),transparent)]" />
                </div>

                <div className="relative z-10 flex items-center gap-3">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-white/20 blur-md group-hover:blur-lg transition-all duration-500" />
                    <SiDiscord className="relative w-7 h-7" />
                  </div>
                  <span className="font-bold tracking-wide text-lg">
                    Mit Discord anmelden
                  </span>
                </div>

                <div className="relative z-10 opacity-0 group-hover:opacity-100 transition-all duration-500 transform group-hover:translate-x-1">
                  <LogIn className="w-5 h-5" />
                </div>
              </Button>

              {/* Premium Features Grid */}
              <div className="grid grid-cols-2 gap-3 pt-4">
                {[
                  { icon: Music, label: "High Quality Audio" },
                  { icon: Zap, label: "Low Latency" },
                  { icon: Crown, label: "Premium Features" },
                  { icon: Shield, label: "2FA Secure" },
                ].map((feature, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 hover:border-opacity-100 transition-all duration-300 group hover:scale-105"
                    style={{
                      borderColor: `hsl(${activeRGB + i * 90}, 100%, 60%)`,
                    }}
                  >
                    <feature.icon
                      className="w-4 h-4 text-transparent bg-gradient-to-r bg-clip-text"
                      style={{
                        backgroundImage: `linear-gradient(135deg, hsl(${activeRGB + i * 90}, 100%, 60%), hsl(${activeRGB + i * 90 + 60}, 100%, 60%))`,
                        backgroundClip: "text",
                      }}
                    />
                    <span className="text-xs text-slate-300 font-medium">
                      {feature.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* RGB Decorative Line */}
              <div className="relative py-2">
                <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full animate-ping"
                  style={{ backgroundColor: `hsl(${activeRGB}, 100%, 60%)` }}
                />
                <div
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: `hsl(${activeRGB}, 100%, 60%)` }}
                />
              </div>

              {/* Footer with RGB Glow */}
              <div className="flex items-center justify-center gap-4 text-xs">
                <span className="text-slate-500 font-light flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  End-to-End Encrypted
                </span>
                <span className="text-slate-600">•</span>
                <span className="text-slate-500 font-light flex items-center gap-1">
                  <Fingerprint className="w-3 h-3" />
                  GDPR Compliant
                </span>
                <span className="text-slate-600">•</span>
                <span
                  className="font-mono font-bold animate-pulse"
                  style={{ color: `hsl(${activeRGB}, 100%, 60%)` }}
                >
                  {new Date().getFullYear()}
                </span>
              </div>

              {/* Live RGB Indicator */}
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10">
                  <div
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={{ backgroundColor: `hsl(${activeRGB}, 100%, 60%)` }}
                  />
                  <div
                    className="w-2 h-2 rounded-full animate-pulse delay-150"
                    style={{
                      backgroundColor: `hsl(${(activeRGB + 120) % 360}, 100%, 60%)`,
                    }}
                  />
                  <div
                    className="w-2 h-2 rounded-full animate-pulse delay-300"
                    style={{
                      backgroundColor: `hsl(${(activeRGB + 240) % 360}, 100%, 60%)`,
                    }}
                  />
                  <span className="text-xs text-slate-400 font-mono ml-2">
                    RGB DYNAMIC MODE
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes float {
            0%, 100% { transform: translateY(0px) translateX(0px); }
            25% { transform: translateY(-20px) translateX(10px); }
            75% { transform: translateY(20px) translateX(-10px); }
          }

          @keyframes spin-slow {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }

          @keyframes slide-down {
            from {
              opacity: 0;
              transform: translateY(-20px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes pulse-slow {
            0%, 100% { opacity: 0.3; transform: scale(1); }
            50% { opacity: 0.6; transform: scale(1.05); }
          }

          .animate-float {
            animation: float 8s ease-in-out infinite;
          }

          .animate-spin-slow {
            animation: spin-slow 8s linear infinite;
          }

          .animate-slide-down {
            animation: slide-down 0.5s ease-out;
          }

          .animate-pulse-slow {
            animation: pulse-slow 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          }

          .delay-500 {
            animation-delay: 500ms;
          }

          .delay-1000 {
            animation-delay: 1000ms;
          }

          @keyframes gradient-shift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }

          .animate-gradient-shift {
            background-size: 200% auto;
            animation: gradient-shift 3s linear infinite;
          }
        `}</style>
      </div>
    );
  }

  // 2FA Verification Dialog - wird angezeigt wenn Benutzer authentifiziert ist aber 2FA benötigt wird
  return (
    <>
      <Dialog
        open={is2FADialogOpen}
        onOpenChange={(open) => {
          if (!open && !isVerifying) {
            handleLogout();
          }
        }}
      >
        <DialogContent className="bg-slate-900 border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-green-400 bg-clip-text text-transparent flex items-center gap-2">
              <Key className="w-6 h-6 text-emerald-400" />
              2FA erforderlich
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Dein Konto ist durch die Zwei-Faktor-Authentifizierung geschützt.
              Bitte gib deinen persönlichen 2FA-Code ein, um fortzufahren.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="2fa-login-code" className="text-slate-300">
                2FA-Code eingeben
              </Label>
              <Input
                id="2fa-login-code"
                type="text"
                maxLength={4}
                pattern="\d*"
                value={twoFACode}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "");
                  if (value.length <= 4) setTwoFACode(value);
                  setTwoFAError("");
                }}
                className="bg-white/5 border-white/10 text-white text-center text-2xl font-mono tracking-widest"
                placeholder="____"
                autoComplete="off"
                autoFocus
                onKeyPress={(e) => {
                  if (e.key === "Enter" && twoFACode.length === 4) {
                    handleVerify2FA();
                  }
                }}
              />
              <p className="text-xs text-slate-500">
                Gib den 4-stelligen Code ein, den du bei der 2FA-Aktivierung
                festgelegt hast
              </p>
            </div>

            {twoFAError && (
              <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-3">
                <p className="text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {twoFAError}
                </p>
              </div>
            )}

            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
              <p className="text-xs text-blue-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>
                  Wenn du deinen 2FA-Code verloren hast, kontaktiere bitte den
                  Administrator um dein Konto wiederherzustellen.
                </span>
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="border-white/10"
              disabled={isVerifying}
            >
              Abbrechen & Abmelden
            </Button>
            <Button
              onClick={handleVerify2FA}
              disabled={isVerifying || twoFACode.length !== 4}
              className="bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Wird verifiziert...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Verifizieren & Weiter
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ladebildschirm während der 2FA-Prüfung */}
      <div className="relative min-h-screen bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-600/20 rounded-full blur-[120px] animate-pulse delay-1000" />
        </div>
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500 to-cyan-500 blur-2xl opacity-60 animate-pulse" />
            <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-white animate-spin" />
            </div>
          </div>
          <p className="text-slate-400 font-light">
            Warte auf 2FA-Verifizierung...
          </p>
        </div>
      </div>
    </>
  );
}
