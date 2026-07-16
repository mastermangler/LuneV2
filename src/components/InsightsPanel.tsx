/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { AppInsight } from "../types";
import { Sparkles, Moon, Flower, TrendingUp, Lightbulb, RefreshCcw, Check, Star } from "lucide-react";

interface InsightsPanelProps {
  insights: AppInsight[];
  onMarkRead: (id: string) => void;
  onGenerate: () => void;
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({
  insights,
  onMarkRead,
  onGenerate,
}) => {
  const [habitIndex, setHabitIndex] = useState(0);

  // Sample tiny habits to rotate/display
  const tinyHabits = [
    "Try avoiding bright screens 30 minutes before bed tonight.",
    "Enjoy a warm cup of calming chamomile or peppermint tea before winding down.",
    "Practice 5 slow breathing loops (inhale for 4s, exhale for 6s) once you get under the covers.",
    "Set your bedroom temperature slightly cooler (around 67°F) to mimic natural twilight curves.",
    "Write down one simple thought on paper before bed to gently clear your mind.",
  ];

  useEffect(() => {
    // Select habit based on current day of the month so it's consistent for the day
    const day = new Date().getDate();
    setHabitIndex(day % tinyHabits.length);
  }, []);

  // Filter sleep & cycle insights from dynamic insights
  const sleepInsights = insights.filter((ins) => ins.category === "sleep");
  const cycleInsights = insights.filter((ins) => ins.category === "cycle" || ins.category === "correlation");

  // Determine standard sleep card values
  const getSleepInsightCard = () => {
    if (sleepInsights.length > 0) {
      const ins = sleepInsights[0];
      return {
        title: ins.title,
        content: ins.content,
        isDynamic: true,
        id: ins.id,
      };
    }
    return {
      title: "Sleep Timing Harmony",
      content: "Your rest thrives on consistent wind-down habits. Going to bed and waking up within a similar 30-minute window trains your nervous system to release natural melatonin and slide into deep delta-stage rest with ease.",
      isDynamic: false,
      id: "default_sleep",
    };
  };

  // Determine standard cycle card values
  const getCycleInsightCard = () => {
    if (cycleInsights.length > 0) {
      const ins = cycleInsights[0];
      return {
        title: ins.title,
        content: ins.content,
        isDynamic: true,
        id: ins.id,
      };
    }
    return {
      title: "Flow and Intention",
      content: "Your natural cycles carry unique physical rhythms. Tuning into these phases helps you know when to push forward and when to rest. During menstrual flow, prioritizing physical comfort, slow belly breathing, and light stretching works wonders.",
      isDynamic: false,
      id: "default_cycle",
    };
  };

  const sleepCard = getSleepInsightCard();
  const cycleCard = getCycleInsightCard();

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
        <div>
          <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />
            Moonlight Wisdom
          </h3>
          <p className="text-xs text-gray-400 font-sans">Observations & daily guidelines</p>
        </div>

        <button
          onClick={onGenerate}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-gray-300 border border-white/10 rounded-xl text-xs font-semibold hover:border-indigo-500/30 transition-all cursor-pointer"
        >
          <RefreshCcw className="w-3.5 h-3.5" />
          Refresh Wisdom
        </button>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* LEFT COLUMN: Sleep Insight & Cycle Insight */}
        <div className="space-y-6">
          
          {/* 🌙 Sleep Insight Card */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[220px] hover:border-indigo-500/10 transition-all">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
                    <Moon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono font-semibold text-indigo-300 uppercase tracking-wider">Sleep Insight</span>
                </div>
                {sleepCard.isDynamic && (
                  <span className="text-[9px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full uppercase">
                    Dynamic Note
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-white font-display tracking-tight">{sleepCard.title}</h4>
                <p className="text-xs text-gray-300 leading-relaxed font-sans">{sleepCard.content}</p>
              </div>
            </div>

            {sleepCard.isDynamic && (
              <div className="pt-4 mt-2 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => onMarkRead(sleepCard.id)}
                  className="flex items-center gap-1.5 text-[10px] font-mono text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-indigo-400" />
                  Dismiss Note
                </button>
              </div>
            )}
          </div>

          {/* 🌸 Cycle Insight Card */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[220px] hover:border-pink-500/10 transition-all">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-pink-500/10 rounded-lg text-pink-400">
                    <Flower className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono font-semibold text-pink-300 uppercase tracking-wider">Cycle Insight</span>
                </div>
                {cycleCard.isDynamic && (
                  <span className="text-[9px] font-mono font-bold bg-pink-500/10 text-pink-400 border border-pink-500/20 px-2 py-0.5 rounded-full uppercase">
                    Body Connection
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-white font-display tracking-tight">{cycleCard.title}</h4>
                <p className="text-xs text-gray-300 leading-relaxed font-sans">{cycleCard.content}</p>
              </div>
            </div>

            {cycleCard.isDynamic && (
              <div className="pt-4 mt-2 border-t border-white/5 flex justify-end">
                <button
                  onClick={() => onMarkRead(cycleCard.id)}
                  className="flex items-center gap-1.5 text-[10px] font-mono text-pink-400 hover:text-pink-300 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 text-pink-400" />
                  Dismiss Note
                </button>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: Weekly Progress & Tiny Habits */}
        <div className="space-y-6">
          
          {/* ⭐ Weekly Progress Card */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[220px] hover:border-amber-500/10 transition-all">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className="text-xs font-mono font-semibold text-amber-300 uppercase tracking-wider">Weekly Progress</span>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between text-xs text-gray-300">
                  <span>Bedtime Consistency</span>
                  <span className="font-bold text-white">92% Excellent</span>
                </div>
                {/* Custom animated-looking progress bar */}
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-indigo-500 to-amber-400 rounded-full w-[92%]" />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-gray-500 uppercase">Sleep Quality</span>
                    <span className="text-sm font-bold text-white flex items-center gap-1 font-display">
                      4.2 / 5
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-gray-500 uppercase">Weekly Goal</span>
                    <span className="text-sm font-bold text-emerald-400 flex items-center gap-1 font-display">
                      100% Target
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-[10px] font-mono text-gray-500 pt-3 border-t border-white/5 flex items-center justify-between">
              <span>ACTIVE STREAK</span>
              <span>4 DAYS ALIGNED</span>
            </div>
          </div>

          {/* 💡 Tiny Habit Card */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[220px] hover:border-purple-500/10 transition-all">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <span className="text-xs font-mono font-semibold text-purple-300 uppercase tracking-wider">Tiny Habit</span>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-base font-display font-medium text-white leading-relaxed">
                  "{tinyHabits[habitIndex]}"
                </p>
                <p className="text-xs text-gray-400 leading-relaxed font-sans">
                  Small, gentle routines done consistently over time create deep, profound shifts in your body's daily restoration energy.
                </p>
              </div>
            </div>

            <div className="text-[10px] font-mono text-gray-500 pt-3 border-t border-white/5 flex items-center justify-between">
              <span>HABIT OF THE DAY</span>
              <span>SIMPLE & MINIMAL</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
