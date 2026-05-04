import {
  Shield,
  Wrench,
  Clock,
  AlertTriangle,
  Construction,
} from "lucide-react";
import { useEffect, useState } from "react";

export default function Wartungsarbeiten() {
  const [activeRGB, setActiveRGB] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveRGB((prev) => (prev + 1) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  const rgbGradient = `linear-gradient(135deg, hsl(${activeRGB}, 100%, 60%), hsl(${(activeRGB + 60) % 360}, 100%, 60%), hsl(${(activeRGB + 120) % 360}, 100%, 60%))`;

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950">
      {/* RGB Ambient Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-[120px] animate-pulse"
          style={{ background: `hsl(${activeRGB}, 70%, 30%)`, opacity: 0.3 }}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full blur-[120px] animate-pulse delay-700"
          style={{
            background: `hsl(${(activeRGB + 120) % 360}, 70%, 30%)`,
            opacity: 0.3,
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full blur-[100px] animate-pulse delay-1400"
          style={{
            background: `hsl(${(activeRGB + 240) % 360}, 70%, 20%)`,
            opacity: 0.2,
          }}
        />
      </div>

      {/* Grid Overlay */}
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
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-lg flex flex-col items-center text-center space-y-8">
          {/* Animated Construction Icon */}
          <div className="relative group">
            <div
              className="absolute inset-0 rounded-full blur-3xl animate-pulse"
              style={{ background: rgbGradient, opacity: 0.4 }}
            />
            <div className="relative p-8 rounded-3xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 backdrop-blur-2xl border border-white/20 shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-r from-amber-500/20 to-orange-500/20 animate-gradient-shift rounded-3xl" />
              <Construction className="relative w-20 h-20 text-amber-400 animate-bounce" />
            </div>
          </div>

          {/* Title */}
          <div className="space-y-4">
            <h1 className="text-5xl font-black tracking-tighter bg-gradient-to-r from-amber-400 via-orange-400 to-red-400 bg-clip-text text-transparent font-serif">
              Wartungsarbeiten
            </h1>
            <div className="flex items-center justify-center gap-3">
              <Wrench className="w-5 h-5 text-amber-400 animate-pulse" />
              <span className="text-slate-400 font-light">
                Wir sind gleich zurück
              </span>
              <Clock className="w-5 h-5 text-orange-400 animate-pulse delay-500" />
            </div>
          </div>

          {/* Message Card */}
          <div className="w-full backdrop-blur-xl bg-white/5 rounded-2xl border border-white/10 p-6 space-y-4">
            <div className="flex items-center gap-3 text-left">
              <Shield className="w-8 h-8 text-amber-400 flex-shrink-0" />
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Zugriff eingeschränkt
                </h2>
                <p className="text-sm text-slate-400 font-light">
                  Diese Seite ist nur für Server-Owner verfügbar.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-left">
              <AlertTriangle className="w-8 h-8 text-orange-400 flex-shrink-0" />
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Wartungsmodus aktiv
                </h2>
                <p className="text-sm text-slate-400 font-light">
                  Die Website wird derzeit gewartet. Bitte versuche es später
                  erneut.
                </p>
              </div>
            </div>
          </div>

          {/* Status Indicator */}
          <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white/5 backdrop-blur-sm border border-white/10">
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
            <span className="text-xs text-slate-400 font-mono">
              MAINTENANCE MODE • RGB ACTIVE
            </span>
          </div>

          {/* Progress Bar Animation */}
          <div className="w-full max-w-md">
            <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full animate-gradient-shift"
                style={{ background: rgbGradient, width: "60%" }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-2 font-mono">
              Wartungsarbeiten werden durchgeführt...
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes gradient-shift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient-shift {
          background-size: 200% auto;
          animation: gradient-shift 3s linear infinite;
        }
        .delay-700 { animation-delay: 700ms; }
        .delay-1400 { animation-delay: 1400ms; }
      `}</style>
    </div>
  );
}
