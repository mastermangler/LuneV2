/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Moon, RefreshCw, Trash2, Database, ShieldCheck } from "lucide-react";

interface HeaderProps {
  onSeed: () => void;
  onClear: () => void;
  logCount: { sleep: number; cycle: number };
}

export const Header: React.FC<HeaderProps> = ({ onSeed, onClear, logCount }) => {
  const [localTime, setLocalTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setLocalTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="glass-panel border-b border-white/10 px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 rounded-2xl mb-6 shadow-2xl">
      {/* Brand Logo & Title */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-br from-moonlight-indigo to-moonlight-amethyst text-white shadow-lg shadow-moonlight-indigo/25 relative overflow-hidden group">
          <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          <Moon className="w-6 h-6 text-white/90 animate-pulse" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">LUNE</h1>
            <span className="text-[10px] font-mono font-medium tracking-widest text-moonlight-indigo bg-moonlight-indigo/15 border border-moonlight-indigo/25 px-2 py-0.5 rounded-full">
              Moonlight
            </span>
          </div>
          <p className="text-xs text-gray-400 font-sans mt-0.5">
            The only app booboo needs :3
          </p>
        </div>
      </div>

      {/* Center Metadata Box (Architectural Honesty transformed into Warm Security) */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-gray-400 bg-black/30 px-4 py-2.5 rounded-xl border border-white/5">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-moonlight-indigo" />
          <span>100% Private & Local</span>
        </div>
        <span className="text-white/20">|</span>
        <div className="flex items-center gap-1.5">
          <Database className="w-3.5 h-3.5 text-moonlight-amethyst" />
          <span>
            Journaled: {logCount.sleep} nights, {logCount.cycle} flows
          </span>
        </div>
        <span className="text-white/20">|</span>
        <div className="text-white font-medium">{localTime || "00:00:00 AM"}</div>
      </div>
    </header>
  );
};
