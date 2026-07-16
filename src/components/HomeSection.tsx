/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { SleepLog, CycleLog, AppInsight } from "../types";
import { 
  Sparkles, Bed, Droplets, ArrowRight, Star, Heart, 
  CheckCircle2, Award, Calendar, ChevronRight, Lock 
} from "lucide-react";
import { SleepAnalysisEngine } from "../services/SleepAnalysisEngine";
import { CycleAnalysisEngine } from "../services/CycleAnalysisEngine";
import { ReflectionGenerator } from "../services/ReflectionGenerator";
import { motion } from "motion/react";

interface HomeSectionProps {
  sleepLogs: SleepLog[];
  cycleLogs: CycleLog[];
  insights: AppInsight[];
  onNavigate: (tab: "sleep" | "cycle" | "insights" | "inspector") => void;
}

export const HomeSection: React.FC<HomeSectionProps> = ({
  sleepLogs,
  cycleLogs,
  insights,
  onNavigate,
}) => {
  const [loading, setLoading] = useState(true);

  // Simulate a highly polished, short loading skeleton state for gorgeous UX
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // Determine current local time greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return "Good Morning";
    if (hour >= 12 && hour < 17) return "Good Afternoon";
    if (hour >= 17 && hour < 22) return "Good Evening";
    return "Good Night";
  };

  const completedSleepLogs = sleepLogs.filter(log => log.startTime && log.endTime);
  const sleepAnalysis = SleepAnalysisEngine.analyze(completedSleepLogs);
  const cycleAnalysis = CycleAnalysisEngine.analyze(cycleLogs);
  const reflection = ReflectionGenerator.generate(completedSleepLogs, cycleLogs);

  // Get last night's sleep log (most recent, any state); display completed duration or pending status
  const lastSleep = sleepLogs.length > 0 ? sleepLogs[sleepLogs.length - 1] : null;

  const formatHrsMins = (start: string, end: string) => {
    const diffMs = new Date(end).getTime() - new Date(start).getTime();
    const hrs = diffMs / (1000 * 60 * 60);
    const h = Math.floor(hrs);
    const m = Math.round((hrs - h) * 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const getQualityStars = (quality: number) => {
    const filled = Math.round(quality);
    return "★".repeat(filled) + "☆".repeat(5 - filled);
  };

  // Determine active achievements based on logged data (only completed sessions count)
  const achievementsList = [
    {
      id: "first_week",
      icon: "🌙",
      title: "First Week Completed",
      desc: "Logged 7 nights of sleep",
      completed: completedSleepLogs.length >= 7,
    },
    {
      id: "streak_7",
      icon: "⭐",
      title: "7-Day Streak",
      desc: "Maintained a 7-day logging streak",
      completed: sleepAnalysis.streakDays >= 7,
    },
    {
      id: "three_cycles",
      icon: "🌸",
      title: "Three Cycles Logged",
      desc: "Nurtured tracking through 3 cycles",
      completed: cycleLogs.length >= 3,
    },
    {
      id: "consistent_bedtime",
      icon: "💤",
      title: "Consistent Bedtime",
      desc: "Bedtime varied by under 30 minutes",
      completed: completedSleepLogs.length >= 3 && sleepAnalysis.bedtimeStdDevMinutes <= 30,
    },
  ];

  // Calculate weekly logged nights (only completed sessions, out of 7)
  const weeklyLoggedCount = Math.min(7, completedSleepLogs.slice(-7).length);
  const weeklyPct = (weeklyLoggedCount / 7) * 100;

  // Determine upcoming cycle phase or next predicted date
  const hasCyclePrediction = cycleAnalysis.predictedNextStart !== null;

  // Skeleton Loading Cards
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-8 space-y-6">
            <div className="glass-panel p-8 rounded-3xl border border-white/5 animate-pulse space-y-4">
              <div className="h-8 bg-white/5 w-1/3 rounded-lg" />
              <div className="h-24 bg-white/5 w-3/4 rounded-lg" />
            </div>
            <div className="glass-panel p-6 rounded-2xl border border-white/5 animate-pulse space-y-3">
              <div className="h-4 bg-white/5 w-1/4 rounded" />
              <div className="h-16 bg-white/5 w-full rounded-lg" />
            </div>
          </div>
          <div className="md:col-span-4 space-y-6">
            <div className="glass-panel p-6 rounded-2xl border border-white/5 animate-pulse space-y-4">
              <div className="h-6 bg-white/5 w-1/2 rounded" />
              <div className="h-12 bg-white/5 w-full rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Beautiful Empty State (If completely new with 0 records in both logs)
  const isEmptyState = sleepLogs.length === 0 && cycleLogs.length === 0;

  if (isEmptyState) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 15 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ duration: 0.5 }}
        className="glass-panel p-8 md:p-12 rounded-2xl border border-dashed border-moonlight-indigo/20 text-center max-w-2xl mx-auto space-y-6 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-radial-gradient from-moonlight-indigo/5 to-transparent pointer-events-none" />
        <div className="relative z-10 space-y-6">
          <div className="inline-flex p-4 bg-moonlight-indigo/15 rounded-full border border-moonlight-indigo/25 text-moonlight-indigo animate-pulse">
            <Sparkles className="w-8 h-8" />
          </div>
          
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
              Your wellness story begins here.
            </h2>
            <p className="text-sm text-gray-400 max-w-md mx-auto leading-relaxed">
              Lune is your private, safe, completely offline space to tune into your body. Add your first sleep log or cycle flow to unlock personalized wisdom.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
            <button
              onClick={() => onNavigate("sleep")}
              className="py-3 bg-moonlight-indigo/15 hover:bg-moonlight-indigo/25 text-white border border-moonlight-indigo/25 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-md min-h-[44px]"
            >
              <Bed className="w-4 h-4 text-moonlight-indigo" />
              Log Sleep Rest
            </button>
            <button
              onClick={() => onNavigate("cycle")}
              className="py-3 bg-pink-900/15 hover:bg-pink-900/25 text-white border border-pink-500/25 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-md min-h-[44px]"
            >
              <Droplets className="w-4 h-4 text-pink-400" />
              Log Cycle Flow
            </button>
          </div>

          <div className="pt-4 border-t border-white/5 flex items-center justify-center gap-3 text-[10px] font-mono text-moonlight-indigo/60">
            <span>🛡️ ZERO SERVER TRACKING</span>
            <span>•</span>
            <span>🔒 ALL DATA STORED ON DEVICE</span>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Prime Header Block */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        
        {/* Left Storytelling Greeting & Reflection Column */}
        <div className="md:col-span-8 glass-panel p-6 rounded-2xl border border-white/5 flex flex-col justify-between relative overflow-hidden group hover:border-white/10 transition-all duration-300 shadow-2xl">
          <div className="absolute -top-24 -left-24 w-80 h-80 bg-moonlight-indigo/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-moonlight-amethyst/5 rounded-full blur-[120px] pointer-events-none" />

          <div className="space-y-6 relative z-10">
            {/* Header / Greeting */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-mono tracking-widest text-moonlight-indigo uppercase">Personal Sanctuary</span>
                <h1 className="font-display text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                  🌙 {getGreeting()}
                </h1>
              </div>
              <span className="text-[10px] font-mono bg-moonlight-indigo/15 text-moonlight-indigo border border-moonlight-indigo/25 px-3 py-1 rounded-full flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-moonlight-indigo animate-pulse" />
                Naturally Aligned
              </span>
            </div>

            {/* You Slept Display Card */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center bg-white/5 border border-white/5 rounded-2xl p-6">
              <div className="space-y-1">
                <span className="text-xs font-mono text-moonlight-indigo uppercase tracking-wider block">You slept</span>
                {lastSleep ? (
                  lastSleep.endTime ? (
                    <div className="space-y-1.5">
                      <h2 className="text-3xl font-extrabold font-display text-white tracking-tight">
                        {formatHrsMins(lastSleep.startTime, lastSleep.endTime)}
                      </h2>
                      <div className="flex items-center gap-1.5 text-amber-400 text-lg">
                        {getQualityStars(lastSleep.quality || 0)}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <h2 className="text-sm font-bold text-moonlight-indigo font-display">
                        Bedtime recorded.
                      </h2>
                      <p className="text-xs text-gray-300 italic">
                        Waiting for wake-up.
                      </p>
                    </div>
                  )
                ) : (
                  <div className="space-y-1">
                    <p className="text-xs text-gray-400 italic">No rest recorded for yesterday</p>
                    <button 
                      onClick={() => onNavigate("sleep")}
                      className="text-xs text-moonlight-indigo hover:underline font-semibold flex items-center gap-0.5"
                    >
                      Log last night <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Weekly Rest Progress inside the Sleep summary block */}
              <div className="space-y-2 border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0 md:pl-6">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-mono text-gray-400 uppercase tracking-wider">Weekly Progress</span>
                  <span className="font-bold text-moonlight-indigo">{weeklyLoggedCount}/7 nights</span>
                </div>
                {/* Micro-Progress Bar */}
                <div className="h-2 w-full bg-slate-900/60 rounded-full overflow-hidden border border-white/5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${weeklyPct}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-moonlight-indigo to-moonlight-accent-hover"
                  />
                </div>
                <p className="text-[11px] text-gray-400 leading-normal">
                  {completedSleepLogs.length > 0 
                    ? `Bedtime consistency score is currently ${Math.max(50, Math.min(100, Math.round(100 - (sleepAnalysis.bedtimeStdDevMinutes - 15))))}%`
                    : "Establish stable bedtimes to track consistency."}
                </p>
              </div>
            </div>

            {/* Tonight's / Daily Reflection Card */}
            <div className="bg-moonlight-indigo/10 border border-moonlight-indigo/15 p-5 rounded-2xl space-y-2 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Heart className="w-12 h-12 text-moonlight-indigo" />
              </div>
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-mono text-moonlight-amethyst tracking-wider uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse text-moonlight-amethyst" />
                  Tonight's Reflection
                </h4>
                {reflection.badge && (
                  <span className="text-[9px] font-mono font-bold bg-moonlight-amethyst/20 text-purple-200 px-2 py-0.5 rounded-md">
                    {reflection.badge}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-300 leading-relaxed font-sans">
                {reflection.content}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between text-[10px] font-mono text-gray-500 pt-4 border-t border-white/5">
            <span>LUNE PRIVATE KEEPER</span>
            <span>SECURED LOCALLY ON-DEVICE</span>
          </div>
        </div>

        {/* Right Upcoming Cycle & Actions Column */}
        <div className="md:col-span-4 flex flex-col gap-6">
          
          {/* Upcoming Cycle Card */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col justify-between flex-1 relative overflow-hidden group hover:border-pink-500/10 transition-all shadow-xl">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-pink-500/5 rounded-full blur-2xl" />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono tracking-widest text-pink-400 uppercase">Upcoming Cycle</span>
                <Droplets className="w-4 h-4 text-pink-400" />
              </div>

              {hasCyclePrediction ? (
                <div className="space-y-2">
                  <span className="text-xs text-gray-400 font-mono block">Estimated Flow Start</span>
                  <h3 className="text-xl font-bold text-white font-display">
                    {new Date(cycleAnalysis.predictedNextStart!).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                    })}
                  </h3>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono bg-pink-500/10 text-pink-300 border border-pink-500/20 px-2 py-0.5 rounded-full">
                    <span>Average cycle: {cycleAnalysis.averageLengthDays.toFixed(0)} days</span>
                  </div>
                  <p className="text-[11px] text-gray-400 leading-normal pt-1">
                    PMS phase expected to start on {new Date(cycleAnalysis.predictedPMSStart!).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-white font-display">Rhythm Awaiting Data</h3>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Log at least 2 period entries to trigger Lune's dynamic cycle rhythm prediction engine.
                  </p>
                </div>
              )}
            </div>

            <button 
              onClick={() => onNavigate("cycle")}
              className="text-xs text-pink-400 hover:text-pink-300 font-semibold flex items-center gap-1 mt-4 group cursor-pointer min-h-[44px]"
            >
              Explore cycle logs
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Quick Actions Column */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 flex flex-col justify-between flex-1 relative overflow-hidden group hover:border-moonlight-indigo/10 transition-all shadow-xl">
            <div className="space-y-2">
              <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider">Quick Actions</h4>
              <p className="text-xs text-gray-400">Keep your offline journal perfectly updated</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                onClick={() => onNavigate("sleep")}
                className="py-3 bg-moonlight-indigo/10 hover:bg-moonlight-indigo/20 text-white border border-moonlight-indigo/20 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer min-h-[44px]"
              >
                <Bed className="w-4 h-4 text-moonlight-indigo" />
                Record Sleep
              </button>
              <button
                onClick={() => onNavigate("cycle")}
                className="py-3 bg-pink-950/40 hover:bg-pink-900/40 text-pink-200 border border-pink-500/20 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer min-h-[44px]"
              >
                <Droplets className="w-4 h-4 text-pink-400" />
                Record Flow
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements Section */}
      <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-lg space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-white/5">
          <div className="p-1.5 bg-moonlight-indigo/10 rounded-lg text-moonlight-indigo">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white">Your Achievements</h3>
            <p className="text-xs text-gray-400">Gentle milestones of physical self-care and journaling consistency</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-1">
          {achievementsList.map((ach) => (
            <div 
              key={ach.id} 
              className={`p-4 rounded-2xl border transition-all relative overflow-hidden flex items-center gap-3.5 min-h-[64px] ${
                ach.completed 
                  ? "bg-moonlight-indigo/10 border-moonlight-indigo/20 shadow-md" 
                  : "bg-white/[0.02] border-white/5 opacity-40 hover:opacity-50"
              }`}
            >
              <div className="text-2xl select-none">{ach.icon}</div>
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold text-white flex items-center gap-1">
                  {ach.title}
                  {!ach.completed && <Lock className="w-3 h-3 text-gray-500" />}
                </h4>
                <p className="text-[10px] text-gray-400">{ach.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
