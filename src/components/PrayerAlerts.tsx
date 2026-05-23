import React, { useEffect, useState } from "react";
import { PrayerTime } from "../types";
import { Compass, Moon, Bell, BellRing, Sparkles, Check } from "lucide-react";

interface PrayerAlertsProps {
  prayerTimes: PrayerTime[];
  onPrayerPromptChecked: (prayerName: string) => void;
  onPrayerCompleted: (prayerName: string) => void;
  prayersCompletedToday: string[];
}

export default function PrayerAlerts({
  prayerTimes,
  onPrayerPromptChecked,
  onPrayerCompleted,
  prayersCompletedToday,
}: PrayerAlertsProps) {
  const [activeAlert, setActiveAlert] = useState<string | null>(null);

  useEffect(() => {
    const checkInterval = setInterval(() => {
      const now = new Date();
      const currentHours = now.getHours().toString().padStart(2, "0");
      const currentMinutes = now.getMinutes().toString().padStart(2, "0");
      const currentTimeString = `${currentHours}:${currentMinutes}`;

      prayerTimes.forEach((p) => {
        if (p.timeString === currentTimeString && !p.hasPrompted) {
          // Trigger alert!
          setActiveAlert(p.name);
          onPrayerPromptChecked(p.name);
          
          // Try to play a gentle notification audio chime natively using HTML5 Web Audio API
          try {
            const context = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = context.createOscillator();
            const gain = context.createGain();
            osc.connect(gain);
            gain.connect(context.destination);
            
            // Nice gentle double bell ping
            osc.frequency.setValueAtTime(587.33, context.currentTime); // D5
            osc.frequency.setValueAtTime(880.00, context.currentTime + 0.15); // A5
            gain.gain.setValueAtTime(0.08, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.6);
            
            osc.start();
            osc.stop(context.currentTime + 0.6);
          } catch (e) {
            console.log("Audio alert could not be played:", e);
          }
        }
      });
    }, 15000); // Check every 15 seconds

    return () => clearInterval(checkInterval);
  }, [prayerTimes, onPrayerPromptChecked]);

  const handleComplete = (name: string) => {
    onPrayerCompleted(name);
    setActiveAlert(null);
  };

  const handleDismiss = () => {
    setActiveAlert(null);
  };

  if (!activeAlert) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl max-w-md w-full p-8 shadow-2xl space-y-6 text-center animate-bounce-slow relative overflow-hidden">
        {/* Decorative lighting background */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500" />
        <div className="absolute top-2 right-2 flex justify-end">
          <button
            onClick={handleDismiss}
            className="text-slate-500 hover:text-slate-300 transition text-sm py-1 px-2.5 rounded-lg hover:bg-slate-800"
          >
            Dismiss
          </button>
        </div>

        <div className="mx-auto w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-400 border border-emerald-500/20">
          <BellRing className="w-8 h-8 animate-wiggle" />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] uppercase tracking-wider font-bold text-emerald-400 bg-emerald-500/10 py-1 px-3 rounded-full border border-emerald-500/10">
            Prayer Alert Active
          </span>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Time for {activeAlert} Prayer
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            "Prayer is a sanctuary of focus, peace, and meditation." Pause your current office work or learning block to perform {activeAlert} prayer.
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            onClick={() => handleComplete(activeAlert)}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/40 cursor-pointer"
          >
            <Check className="w-4 h-4 text-white" /> Mark as Prayed & Log
          </button>
          
          <button
            onClick={handleDismiss}
            className="w-full py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 text-xs transition"
          >
            I will pray later in the slot
          </button>
        </div>
      </div>
    </div>
  );
}
