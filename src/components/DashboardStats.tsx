/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { SleepLog, CycleLog } from "../types";
import { 
  Bed, Star, Activity, Sparkles, Calendar, Droplets, 
  ChevronRight, Award, Zap, TrendingUp, HelpCircle 
} from "lucide-react";
import { 
  ResponsiveContainer, AreaChart, Area, LineChart, Line, 
  BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell,
  CartesianGrid 
} from "recharts";
import { SleepAnalysisEngine } from "../services/SleepAnalysisEngine";
import { CycleAnalysisEngine } from "../services/CycleAnalysisEngine";

interface DashboardStatsProps {
  sleepLogs: SleepLog[];
  cycleLogs: CycleLog[];
}

export const DashboardStats: React.FC<DashboardStatsProps> = ({
  sleepLogs,
  cycleLogs,
}) => {
  const [activeChartTab, setActiveChartTab] = useState<"duration" | "monthlyDuration" | "quality" | "bedtime" | "wake" | "cycleHistory" | "flow" | "symptoms" | "mood">("duration");

  const completedSleepLogs = sleepLogs.filter(log => log.startTime && log.endTime);
  const sleepAnalysis = SleepAnalysisEngine.analyze(completedSleepLogs);
  const cycleAnalysis = CycleAnalysisEngine.analyze(cycleLogs);

  // 1. Calculate Core Dashboard Metrics
  const totalNights = completedSleepLogs.length;
  const currentStreak = sleepAnalysis.streakDays;

  // Calculate Sleep Score (bounded between 20 and 100)
  const calculateSleepScore = () => {
    if (totalNights === 0) return 0;
    // Map quality (1-5) to 50pts, and duration (target 8 hrs) to 50pts
    const qualityScore = sleepAnalysis.averageQuality * 10; // up to 50
    const durationRatio = Math.min(1, sleepAnalysis.averageDurationHrs / 8.0);
    const durationScore = durationRatio * 50; // up to 50
    const debtPenalty = Math.min(15, sleepAnalysis.sleepDebtHrs * 1.5);
    return Math.max(20, Math.min(100, Math.round(qualityScore + durationScore - debtPenalty)));
  };
  const sleepScore = calculateSleepScore();

  // Weekly Progress: how many days logged in last 7 days
  const last7DaysCount = completedSleepLogs.slice(-7).length;
  const weeklyProgressPercent = Math.round((last7DaysCount / 7) * 100);

  // Monthly Progress: how many days logged in last 30 days
  const last30DaysCount = completedSleepLogs.slice(-30).length;
  const monthlyProgressPercent = Math.round((last30DaysCount / 30) * 100);

  // 2. Format Data for Recharts
  // A. Weekly Sleep Duration (Last 7 logs)
  const durationChartData = completedSleepLogs.slice(-7).map((log) => {
    const durHrs = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
    return {
      date: new Date(log.startTime).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      duration: parseFloat(durHrs.toFixed(1)),
      quality: log.quality,
    };
  });

  // A2. Monthly Sleep Duration (Last 30 logs)
  const monthlyDurationData = completedSleepLogs.slice(-30).map((log) => {
    const durHrs = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
    return {
      date: new Date(log.startTime).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      duration: parseFloat(durHrs.toFixed(1)),
    };
  });

  // B. Sleep Quality Trend (Last 10 logs)
  const qualityChartData = completedSleepLogs.slice(-10).map((log) => ({
    date: new Date(log.startTime).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    quality: log.quality || 0,
    energy: log.energyLevel || 0,
  }));

  // C. Bedtime Consistency (Last 10 logs)
  // Bedtime represented as minutes from 10 PM (-120 mins to midnight is 0, etc.)
  const bedtimeChartData = completedSleepLogs.slice(-10).map((log) => {
    const sDate = new Date(log.startTime);
    const mins = sDate.getHours() * 60 + sDate.getMinutes();
    const normalizedBedtimeMins = mins > 1000 ? mins - 1440 : mins; // normalize relative to midnight
    
    // Map to simple text display (e.g. 11:30 PM is -30, 12:15 AM is 15)
    const formatTimeStr = `${sDate.getHours().toString().padStart(2, "0")}:${sDate.getMinutes().toString().padStart(2, "0")}`;

    return {
      date: sDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      bedtimeVal: normalizedBedtimeMins,
      label: formatTimeStr,
    };
  });

  // D. Wake Consistency (Last 10 logs)
  const wakeChartData = completedSleepLogs.slice(-10).map((log) => {
    const eDate = new Date(log.endTime!);
    const mins = eDate.getHours() * 60 + eDate.getMinutes();
    const formatTimeStr = `${eDate.getHours().toString().padStart(2, "0")}:${eDate.getMinutes().toString().padStart(2, "0")}`;
    return {
      date: eDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      wakeVal: mins,
      label: formatTimeStr,
    };
  });

  // E. Cycle Length History
  // Compute cycle lengths chronologically
  const cycleHistoryData: { cycleIndex: string; lengthDays: number }[] = [];
  if (cycleLogs.length >= 2) {
    const sortedCycles = [...cycleLogs].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    for (let i = 1; i < sortedCycles.length; i++) {
      const prev = new Date(sortedCycles[i - 1].startDate);
      const curr = new Date(sortedCycles[i].startDate);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays >= 15 && diffDays <= 50) {
        cycleHistoryData.push({
          cycleIndex: `Cycle ${i}`,
          lengthDays: diffDays,
        });
      }
    }
  }

  // F. Flow Duration (Period duration in days)
  const flowDurationData = cycleLogs.slice(-5).map((log, idx) => {
    const s = new Date(log.startDate);
    const e = log.endDate ? new Date(log.endDate) : new Date();
    const diffDays = Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + (log.endDate ? 1 : 0);
    return {
      date: new Date(log.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      durationDays: diffDays,
    };
  });

  // G. Mood Trends
  const moodCounts: Record<string, number> = {};
  completedSleepLogs.forEach((log) => {
    if (log.mood) {
      moodCounts[log.mood] = (moodCounts[log.mood] || 0) + 1;
    }
  });
  const moodChartData = Object.entries(moodCounts).map(([mood, count]) => ({
    name: mood,
    value: count,
  }));

  // H. Symptom Frequency
  const symptomCounts: Record<string, number> = {};
  cycleLogs.forEach((log) => {
    if (log.symptoms && Array.isArray(log.symptoms)) {
      log.symptoms.forEach((symp) => {
        symptomCounts[symp] = (symptomCounts[symp] || 0) + 1;
      });
    }
  });
  const symptomChartData = Object.entries(symptomCounts)
    .map(([symptom, count]) => ({
      name: symptom,
      frequency: count,
    }))
    .sort((a, b) => b.frequency - a.frequency);

  const MOOD_COLORS = ["#6366f1", "#a855f7", "#ec4899", "#f59e0b", "#10b981"];

  // Render specific Recharts based on selected tab
  const renderChart = () => {
    // If no data is logged, show a unified, clean, aesthetic empty state message
    if (totalNights === 0) {
      return (
        <div className="h-64 flex flex-col items-center justify-center text-center space-y-3">
          <div className="p-3 bg-indigo-950/30 border border-indigo-500/10 rounded-full animate-pulse text-indigo-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <p className="text-sm text-indigo-200 font-medium">Your wellness story begins here.</p>
          <p className="text-xs text-gray-500 max-w-xs">
            Once you log a few nights of rest, Lune will display gorgeous interactive trends and correlation metrics.
          </p>
        </div>
      );
    }

    switch (activeChartTab) {
      case "duration":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={durationChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorDuration" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} domain={[0, "auto"]} />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ color: "#fff", fontSize: "11px" }}
              />
              <Area type="monotone" dataKey="duration" name="Sleep Hours" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorDuration)" />
            </AreaChart>
          </ResponsiveContainer>
        );
      case "monthlyDuration":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyDurationData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMonthlyDuration" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#64748b" fontSize={9} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} domain={[0, "auto"]} />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ color: "#fff", fontSize: "11px" }}
              />
              <Area type="monotone" dataKey="duration" name="Monthly Sleep Hours" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#colorMonthlyDuration)" />
            </AreaChart>
          </ResponsiveContainer>
        );
      case "quality":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={qualityChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} domain={[1, 5]} />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ fontSize: "11px" }}
              />
              <Line type="monotone" dataKey="quality" name="Quality Score" stroke="#a855f7" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="energy" name="Morning Energy" stroke="#e0f2fe" strokeWidth={1.5} strokeDasharray="3 3" dot={{ r: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        );
      case "bedtime":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={bedtimeChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBedtime" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} hide />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                formatter={(value: any, name: any, props: any) => [props.payload.label, "Bedtime"]}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ color: "#ec4899", fontSize: "11px" }}
              />
              <Area type="monotone" dataKey="bedtimeVal" name="Bedtime" stroke="#ec4899" strokeWidth={2} fillOpacity={1} fill="url(#colorBedtime)" />
            </AreaChart>
          </ResponsiveContainer>
        );
      case "wake":
        return (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={wakeChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} hide />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                formatter={(value: any, name: any, props: any) => [props.payload.label, "Wake Time"]}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ color: "#38bdf8", fontSize: "11px" }}
              />
              <Line type="monotone" dataKey="wakeVal" name="Wake Time" stroke="#38bdf8" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        );
      case "cycleHistory":
        if (cycleHistoryData.length === 0) {
          return (
            <div className="h-64 flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-xs text-pink-300 font-semibold font-mono uppercase">Rhythm Awaiting Data</p>
              <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
                Log at least two different menstrual cycle start dates so Lune can plot historical cycle lengths.
              </p>
            </div>
          );
        }
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cycleHistoryData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <XAxis dataKey="cycleIndex" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ color: "#ec4899", fontSize: "11px" }}
              />
              <Bar dataKey="lengthDays" name="Cycle Length (Days)" fill="#f43f5e" radius={[4, 4, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        );
      case "flow":
        if (flowDurationData.length === 0) {
          return (
            <div className="h-64 flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-xs text-pink-300 font-semibold font-mono uppercase">Flow Awaiting Data</p>
              <p className="text-xs text-gray-500 max-w-xs">Log a period entry to track flow durations.</p>
            </div>
          );
        }
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={flowDurationData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <XAxis dataKey="date" stroke="#64748b" fontSize={10} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ color: "#ec4899", fontSize: "11px" }}
              />
              <Bar dataKey="durationDays" name="Flow Days" fill="#db2777" radius={[4, 4, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        );
      case "symptoms":
        if (symptomChartData.length === 0) {
          return (
            <div className="h-64 flex flex-col items-center justify-center text-center space-y-2">
              <p className="text-xs text-pink-300 font-semibold font-mono uppercase">Symptoms Awaiting Data</p>
              <p className="text-xs text-gray-400 max-w-xs">Log cycle symptoms to map frequencies.</p>
            </div>
          );
        }
        return (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={symptomChartData} layout="vertical" margin={{ top: 10, right: 15, left: 15, bottom: 0 }}>
              <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} allowDecimals={false} />
              <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} tickLine={false} width={80} />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                labelClassName="text-gray-400 text-xs font-mono"
                itemStyle={{ color: "#ec4899", fontSize: "11px" }}
              />
              <Bar dataKey="frequency" name="Occurrence Count" fill="#ec4899" radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        );
      case "mood":
        if (moodChartData.length === 0) {
          return (
            <div className="h-64 flex flex-col items-center justify-center text-center">
              <p className="text-xs text-gray-500">Log waking moods to unlock distributions.</p>
            </div>
          );
        }
        return (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={moodChartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
                nameKey="name"
              >
                {moodChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={MOOD_COLORS[index % MOOD_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: "#0b0f19", borderColor: "rgba(255,255,255,0.05)", borderRadius: "12px" }}
                itemStyle={{ fontSize: "11px" }}
              />
            </PieChart>
          </ResponsiveContainer>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Core Visual Score / Streak Widget Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Visual Sleep Score Widget */}
        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden group hover:border-indigo-500/10 transition-all duration-300 flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-all" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono tracking-widest text-indigo-400 uppercase">Sleep Score</span>
            <div className="p-2 bg-indigo-950/40 rounded-xl border border-indigo-500/20 text-indigo-300">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
          </div>
          <div className="py-2 flex items-baseline gap-2">
            <h3 className="text-4xl font-extrabold font-display text-white tracking-tight">
              {sleepScore > 0 ? `${sleepScore}%` : "--"}
            </h3>
            <span className="text-xs font-semibold text-emerald-400 flex items-center gap-0.5">
              Optimal
            </span>
          </div>
          <div className="space-y-2 mt-2">
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 transition-all duration-500" 
                style={{ width: `${sleepScore}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              {sleepScore > 0 
                ? "Based on rest duration, quality, and circadian schedule regularity"
                : "Awaiting sleep journal logs"}
            </p>
          </div>
        </div>

        {/* Weekly Progress Widget */}
        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden group hover:border-purple-500/10 transition-all duration-300 flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl group-hover:bg-purple-500/10 transition-all" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono tracking-widest text-purple-400 uppercase">Weekly progress</span>
            <div className="p-2 bg-purple-950/40 rounded-xl border border-purple-500/20 text-purple-300">
              <Bed className="w-4 h-4" />
            </div>
          </div>
          <div className="py-2 flex items-baseline gap-2">
            <h3 className="text-4xl font-extrabold font-display text-white tracking-tight">
              {weeklyProgressPercent}%
            </h3>
            <span className="text-xs font-mono text-purple-300">
              ({last7DaysCount}/7 logs)
            </span>
          </div>
          <div className="space-y-2 mt-2">
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-purple-500 to-purple-400 transition-all duration-500" 
                style={{ width: `${weeklyProgressPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              {totalNights > 0 
                ? "Keeping a steady journal helps Lune understand physical rhythms"
                : "No logs registered this week"}
            </p>
          </div>
        </div>

        {/* Monthly Progress Widget */}
        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden group hover:border-pink-500/10 transition-all duration-300 flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-24 h-24 bg-pink-500/5 rounded-full blur-2xl group-hover:bg-pink-500/10 transition-all" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono tracking-widest text-pink-400 uppercase">Monthly progress</span>
            <div className="p-2 bg-pink-950/40 rounded-xl border border-pink-500/20 text-pink-300">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="py-2 flex items-baseline gap-2">
            <h3 className="text-4xl font-extrabold font-display text-white tracking-tight">
              {monthlyProgressPercent}%
            </h3>
            <span className="text-xs font-mono text-pink-300">
              ({last30DaysCount}/30 logs)
            </span>
          </div>
          <div className="space-y-2 mt-2">
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-pink-500 to-pink-400 transition-all duration-500" 
                style={{ width: `${monthlyProgressPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              Continuous 30-day monitoring improves prediction models drastically.
            </p>
          </div>
        </div>

        {/* Dynamic Streak Widget */}
        <div className="glass-panel p-5 rounded-2xl relative overflow-hidden group hover:border-amber-500/10 transition-all duration-300 flex flex-col justify-between">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-all" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono tracking-widest text-amber-400 uppercase">Streaks</span>
            <div className="p-2 bg-amber-950/40 rounded-xl border border-amber-500/20 text-amber-300">
              <Zap className="w-4 h-4 text-amber-400 fill-amber-400 animate-bounce" />
            </div>
          </div>
          <div className="py-2 flex items-baseline gap-2">
            <h3 className="text-4xl font-extrabold font-display text-white tracking-tight">
              {currentStreak}
            </h3>
            <span className="text-xs font-semibold text-amber-400">
              Day Streak
            </span>
          </div>
          <div className="space-y-2 mt-2">
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500" 
                style={{ width: `${Math.min(100, (currentStreak / 10) * 100)}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-400 leading-normal">
              {currentStreak > 0 
                ? "Your dedication to body journaling is remarkable!"
                : "Record sleep logs consecutive nights to start a streak."}
            </p>
          </div>
        </div>

      </div>

      {/* 2. Lunar Chart Studio (Unified, Interactive Recharts Deck) */}
      <div className="glass-panel p-6 rounded-3xl border border-white/5 relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-white/5">
          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              Lunar Chart Studio
            </h3>
            <p className="text-xs text-gray-400">
              Visualize your body's sleep and cycle history interactively
            </p>
          </div>

          {/* Inline mini-nav pills */}
          <div className="flex flex-col gap-2 w-full md:w-auto">
            <div className="flex flex-wrap gap-1 bg-slate-950/40 p-1 rounded-xl border border-white/5 max-w-full overflow-x-auto">
              <span className="text-[10px] font-mono font-bold uppercase text-gray-500 px-2 py-1.5 self-center">Sleep</span>
              <button
                onClick={() => setActiveChartTab("duration")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "duration" ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                🛌 Weekly
              </button>
              <button
                onClick={() => setActiveChartTab("monthlyDuration")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "monthlyDuration" ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                🗓️ Monthly
              </button>
              <button
                onClick={() => setActiveChartTab("quality")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "quality" ? "bg-purple-600 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                ⭐ Quality
              </button>
              <button
                onClick={() => setActiveChartTab("bedtime")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "bedtime" ? "bg-pink-600 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                💤 Bedtime
              </button>
              <button
                onClick={() => setActiveChartTab("wake")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "wake" ? "bg-sky-600 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                🌅 Wake
              </button>
            </div>
            <div className="flex flex-wrap gap-1 bg-slate-950/40 p-1 rounded-xl border border-white/5 max-w-full overflow-x-auto">
              <span className="text-[10px] font-mono font-bold uppercase text-gray-500 px-2 py-1.5 self-center">Cycle</span>
              <button
                onClick={() => setActiveChartTab("cycleHistory")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "cycleHistory" ? "bg-rose-600 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                🌸 Cycle Lengths
              </button>
              <button
                onClick={() => setActiveChartTab("flow")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "flow" ? "bg-pink-500 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                🩸 Flow Days
              </button>
              <button
                onClick={() => setActiveChartTab("symptoms")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "symptoms" ? "bg-red-500 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                🍃 Symptoms
              </button>
              <button
                onClick={() => setActiveChartTab("mood")}
                className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-lg tracking-wide transition-all cursor-pointer ${
                  activeChartTab === "mood" ? "bg-amber-600 text-white shadow" : "text-gray-400 hover:text-white"
                }`}
              >
                ✨ Moods
              </button>
            </div>
          </div>
        </div>

        {/* Primary Interactive Chart Container */}
        <div className="h-80 md:h-[400px] w-full pt-6 relative">
          {renderChart()}
        </div>
      </div>
    </div>
  );
};
