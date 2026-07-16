/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { SleepLog } from "../types";
import { Bed, Clock, Trash2, Plus, Smile, MessageSquare, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SleepSectionProps {
  logs: SleepLog[];
  onAddLog: (log: Omit<SleepLog, "id">) => void;
  onUpdateLog: (log: SleepLog) => void;
  onDeleteLog: (id: string) => void;
}

export const SleepSection: React.FC<SleepSectionProps> = ({
  logs,
  onAddLog,
  onUpdateLog,
  onDeleteLog,
}) => {
  // Find current active unfinished sleep log
  const unfinishedLog = logs.find((log) => log.startTime && !log.endTime);

  // Form tab selection
  const [activeForm, setActiveForm] = useState<"bedtime" | "wakeup">(
    unfinishedLog ? "wakeup" : "bedtime"
  );

  // Auto-switch tabs based on unfinished log presence
  useEffect(() => {
    if (unfinishedLog) {
      setActiveForm("wakeup");
    } else {
      setActiveForm("bedtime");
    }
  }, [!!unfinishedLog]);

  // Form states
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [startTime, setStartTime] = useState("22:00");
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [endTime, setEndTime] = useState("07:00");
  const [quality, setQuality] = useState(4);
  const [mood, setMood] = useState("Refreshed");
  const [energyLevel, setEnergyLevel] = useState(4);
  const [notes, setNotes] = useState("");
  const [wakeNotes, setWakeNotes] = useState("");
  const [error, setError] = useState("");

  const handleBedtimeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const startISO = `${startDate}T${startTime}:00`;
    const start = new Date(startISO);

    if (isNaN(start.getTime())) {
      setError("Please select a valid date and time.");
      return;
    }

    const now = new Date();
    if (start > now) {
      setError("Bedtime cannot occur in the future.");
      return;
    }

    if (unfinishedLog) {
      setError("An unfinished bedtime already exists. Please record your wake-up first.");
      return;
    }

    onAddLog({
      startTime: start.toISOString(),
      notes: notes.trim(),
    });

    setNotes("");
    setError("");
  };

  const handleWakeupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!unfinishedLog) {
      setError("No active bedtime session found. Please record a bedtime first.");
      return;
    }

    const endISO = `${endDate}T${endTime}:00`;
    const end = new Date(endISO);

    if (isNaN(end.getTime())) {
      setError("Please select a valid date and time.");
      return;
    }

    const now = new Date();
    if (end > now) {
      setError("Wake-up time cannot occur in the future.");
      return;
    }

    const start = new Date(unfinishedLog.startTime);
    if (end <= start) {
      setError("Wake-up time must occur after bedtime.");
      return;
    }

    const durationHrs = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (durationHrs > 24) {
      setError("A single sleep log cannot exceed 24 hours.");
      return;
    }

    const combinedNotes = unfinishedLog.notes && wakeNotes
      ? `${unfinishedLog.notes}\nMorning reflection: ${wakeNotes}`
      : (wakeNotes || unfinishedLog.notes || "");

    onUpdateLog({
      ...unfinishedLog,
      endTime: end.toISOString(),
      quality,
      mood,
      energyLevel,
      notes: combinedNotes.trim(),
    });

    setWakeNotes("");
    setError("");
  };

  const formatDateTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const calculateDuration = (startISO: string, endISO: string) => {
    const diffMs = new Date(endISO).getTime() - new Date(startISO).getTime();
    const hrs = diffMs / (1000 * 60 * 60);
    const h = Math.floor(hrs);
    const m = Math.round((hrs - h) * 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const getHrsFloat = (startISO: string, endISO: string) => {
    const diffMs = new Date(endISO).getTime() - new Date(startISO).getTime();
    return diffMs / (1000 * 60 * 60);
  };

  // Conversational Option Maps
  const sleepQualityEmojis = [
    { value: 1, label: "😴", description: "Restless" },
    { value: 2, label: "😕", description: "Tossed" },
    { value: 3, label: "🙂", description: "Fair" },
    { value: 4, label: "😊", description: "Good" },
    { value: 5, label: "😄", description: "Restful" },
  ];

  const energyLevelEmojis = [
    { value: 1, label: "😪", description: "Tired" },
    { value: 2, label: "😐", description: "Slow" },
    { value: 3, label: "🙂", description: "Neutral" },
    { value: 4, label: "💪", description: "Stable" },
    { value: 5, label: "⚡", description: "Vibrant" },
  ];

  const moodPills = [
    { value: "Refreshed", label: "✨ Refreshed" },
    { value: "Energetic", label: "🔥 Active" },
    { value: "Tired", label: "☁️ Cozy/Tired" },
    { value: "Groggy", label: "🐌 Gentle/Slow" },
    { value: "Restless", label: "🌪️ Restless" },
  ];

  // Prepare Last 7 Nights Chart Data (Only completed sleep sessions)
  const completedLogs = logs.filter((log) => log.startTime && log.endTime);
  const lastSevenLogs = completedLogs.slice(-7);
  const maxHrs = lastSevenLogs.reduce((max, log) => {
    const hrs = getHrsFloat(log.startTime, log.endTime!);
    return hrs > max ? hrs : max;
  }, 8);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Logger Forms - Redesigned Independently */}
      <div className="lg:col-span-5 glass-panel p-6 rounded-2xl border border-white/5 shadow-xl space-y-6">
        <div className="flex items-center gap-2 pb-2 border-b border-white/5">
          <div className="p-2 bg-moonlight-indigo/10 rounded-lg text-moonlight-indigo">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white">Sleep Reflection</h3>
            <p className="text-xs text-gray-400 font-sans">Track bedtime and waking cycles</p>
          </div>
        </div>

        {/* Separated Forms Navigation Header */}
        <div className="flex bg-slate-950/60 p-1 rounded-xl border border-white/5">
          <button
            id="tab-bedtime-form"
            type="button"
            onClick={() => setActiveForm("bedtime")}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer min-h-[36px] ${
              activeForm === "bedtime"
                ? "bg-moonlight-indigo text-white shadow-md shadow-moonlight-indigo/15"
                : "text-gray-400 hover:text-white"
            }`}
          >
            🌙 Record Bedtime
          </button>
          <button
            id="tab-wakeup-form"
            type="button"
            onClick={() => setActiveForm("wakeup")}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer min-h-[36px] ${
              activeForm === "wakeup"
                ? "bg-moonlight-amethyst text-white shadow-md shadow-moonlight-amethyst/15"
                : "text-gray-400 hover:text-white"
            }`}
          >
            🌅 Record Wake-up
          </button>
        </div>

        {activeForm === "bedtime" ? (
          <form onSubmit={handleBedtimeSubmit} className="space-y-6">
            {/* Bedtime input row */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300">
                When did you go to bed?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="bedtime-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-moonlight-indigo/50 transition-all"
                  required
                  disabled={!!unfinishedLog}
                />
                <input
                  id="bedtime-start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-moonlight-indigo/50 transition-all font-mono"
                  required
                  disabled={!!unfinishedLog}
                />
              </div>
            </div>

            {/* Bedtime Notes */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-moonlight-indigo" />
                Bedtime thoughts or comfort notes? (optional)
              </label>
              <textarea
                id="bedtime-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Took warm chamomile tea, finished reading chapter 3..."
                className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-moonlight-indigo/50 transition-all resize-none h-20"
                disabled={!!unfinishedLog}
              />
            </div>

            {unfinishedLog && (
              <div className="text-amber-400 text-xs font-sans bg-amber-950/20 border border-amber-900/30 px-3 py-2 rounded-xl">
                ⚠️ An unfinished bedtime is already active. Please log your wake-up time to complete your current rest cycle before saving another bedtime.
              </div>
            )}

            {error && (
              <div className="text-red-400 text-xs font-mono bg-red-950/20 border border-red-900/30 px-3 py-2 rounded-xl">
                {error}
              </div>
            )}

            <button
              id="btn-submit-bedtime"
              type="submit"
              disabled={!!unfinishedLog}
              className={`w-full py-2.5 font-semibold text-xs rounded-xl shadow-lg transition-all cursor-pointer ${
                unfinishedLog
                  ? "bg-slate-800 text-gray-500 cursor-not-allowed border border-white/5"
                  : "bg-gradient-to-r from-moonlight-indigo to-moonlight-accent-hover text-white shadow-moonlight-indigo/15 active:scale-[0.99]"
              }`}
            >
              Record Bedtime
            </button>
          </form>
        ) : (
          <form onSubmit={handleWakeupSubmit} className="space-y-6">
            {/* Wake up input row */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300">
                When did you wake up?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="wakeup-end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-moonlight-amethyst/50 transition-all"
                  required
                  disabled={!unfinishedLog}
                />
                <input
                  id="wakeup-end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-moonlight-amethyst/50 transition-all font-mono"
                  required
                  disabled={!unfinishedLog}
                />
              </div>
            </div>

            {/* Quality conversation */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300">
                How well did you sleep?
              </label>
              <div className="grid grid-cols-5 gap-2">
                {sleepQualityEmojis.map((item) => (
                  <button
                    id={`btn-quality-${item.value}`}
                    key={item.value}
                    type="button"
                    onClick={() => setQuality(item.value)}
                    disabled={!unfinishedLog}
                    className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all group cursor-pointer min-h-[44px] ${
                      !unfinishedLog
                        ? "bg-slate-900/10 border-white/5 text-gray-600 cursor-not-allowed"
                        : quality === item.value
                        ? "bg-moonlight-indigo/15 border-moonlight-indigo text-white shadow-md shadow-moonlight-indigo/15"
                        : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10 hover:text-white"
                    }`}
                  >
                    <span className="text-xl group-hover:scale-110 transition-transform">{item.label}</span>
                    <span className="text-[9px] font-mono opacity-80">{item.description}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Energy conversation */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300">
                How energetic do you feel?
              </label>
              <div className="grid grid-cols-5 gap-2">
                {energyLevelEmojis.map((item) => (
                  <button
                    id={`btn-energy-${item.value}`}
                    key={item.value}
                    type="button"
                    onClick={() => setEnergyLevel(item.value)}
                    disabled={!unfinishedLog}
                    className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all group cursor-pointer min-h-[44px] ${
                      !unfinishedLog
                        ? "bg-slate-900/10 border-white/5 text-gray-600 cursor-not-allowed"
                        : energyLevel === item.value
                        ? "bg-moonlight-amethyst/15 border-moonlight-amethyst text-white shadow-md shadow-moonlight-amethyst/15"
                        : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10 hover:text-white"
                    }`}
                  >
                    <span className="text-xl group-hover:scale-110 transition-transform">{item.label}</span>
                    <span className="text-[9px] font-mono opacity-80">{item.description}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Mood conversation */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1">
                <Smile className="w-3.5 h-3.5 text-moonlight-indigo" />
                What was your waking mood?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {moodPills.map((pill) => (
                  <button
                    id={`btn-mood-${pill.value}`}
                    key={pill.value}
                    type="button"
                    onClick={() => setMood(pill.value)}
                    disabled={!unfinishedLog}
                    className={`px-4 py-2.5 text-xs rounded-full border transition-all cursor-pointer min-h-[44px] ${
                      !unfinishedLog
                        ? "bg-slate-900/10 border-white/5 text-gray-600 cursor-not-allowed"
                        : mood === pill.value
                        ? "bg-moonlight-indigo/20 border-moonlight-indigo/50 text-white font-medium"
                        : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Wake Notes */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-moonlight-amethyst" />
                Morning reflection notes? (optional)
              </label>
              <textarea
                id="wakeup-notes"
                value={wakeNotes}
                onChange={(e) => setWakeNotes(e.target.value)}
                placeholder="e.g. Cozy room temperature, soft rain outside, woke up active..."
                className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-moonlight-amethyst/50 transition-all resize-none h-20"
                disabled={!unfinishedLog}
              />
            </div>

            {!unfinishedLog && (
              <div className="text-amber-400 text-xs font-sans bg-amber-950/20 border border-amber-800/30 px-3 py-2 rounded-xl">
                ⚠️ No unfinished bedtime session found. Please log a bedtime first before recording your wake-up.
              </div>
            )}

            {error && (
              <div className="text-red-400 text-xs font-mono bg-red-950/20 border border-red-900/30 px-3 py-2 rounded-xl">
                {error}
              </div>
            )}

            <button
              id="btn-submit-wakeup"
              type="submit"
              disabled={!unfinishedLog}
              className={`w-full py-2.5 font-semibold text-xs rounded-xl shadow-lg transition-all cursor-pointer ${
                !unfinishedLog
                  ? "bg-slate-800 text-gray-500 cursor-not-allowed border border-white/5"
                  : "bg-gradient-to-r from-moonlight-amethyst to-moonlight-amethyst/85 hover:opacity-95 text-white shadow-moonlight-amethyst/15 active:scale-[0.99]"
              }`}
            >
              Record Wake-up
            </button>
          </form>
        )}
      </div>

      {/* Feed & History List with Charts */}
      <div className="lg:col-span-7 space-y-6">
        {/* Simple & Elegant Weekly Sleep Chart */}
        {completedLogs.length > 0 && (
          <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-white">Weekly Rest Trends</h4>
                <p className="text-[11px] text-gray-400 font-sans">Sleep duration over your last 7 nights</p>
              </div>
              <span className="text-[10px] font-mono text-moonlight-indigo bg-moonlight-indigo/15 border border-moonlight-indigo/25 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-moonlight-indigo animate-pulse" />
                Naturally Calibrated
              </span>
            </div>

            {/* Visual Bar Chart */}
            <div className="h-28 flex items-end justify-between gap-2 pt-4 border-b border-white/5 pb-2">
              {lastSevenLogs.map((log, idx) => {
                const duration = getHrsFloat(log.startTime, log.endTime!);
                const pct = (duration / maxHrs) * 100;
                return (
                  <div key={log.id || idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group/bar relative">
                    {/* Tooltip on Hover */}
                    <div className="absolute bottom-full mb-1.5 bg-slate-950/95 border border-moonlight-indigo/35 text-white text-[10px] rounded-lg px-2 py-1 pointer-events-none opacity-0 group-hover/bar:opacity-100 transition-all font-mono z-20 whitespace-nowrap shadow-xl">
                      {duration.toFixed(1)} hrs • Quality: {log.quality}/5
                    </div>

                    {/* Simple, visually beautiful bar */}
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(10, pct)}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="w-full rounded-t-lg bg-gradient-to-t from-moonlight-indigo/20 to-moonlight-indigo group-hover/bar:from-moonlight-indigo/35 group-hover/bar:to-moonlight-accent-hover transition-all duration-500"
                    />

                    {/* Date subtitle */}
                    <span className="text-[9px] font-mono text-gray-500">
                      {formatDateTime(log.startTime)}
                    </span>
                  </div>
                );
              })}
            </div>
            
            {/* Legend or Star Quality row */}
            <div className="flex items-center gap-4 text-[10px] font-mono text-gray-400 pt-1">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-moonlight-indigo rounded" /> Duration (hrs)
              </span>
              <span>•</span>
              <span>Swipe or hover over bars to see logs</span>
            </div>
          </div>
        )}

        <div className="flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4 px-1">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Your Sleep Journal</h3>
              <p className="text-xs text-gray-400 font-sans">A timeline of your nights</p>
            </div>
            <span className="text-[10px] font-mono text-moonlight-indigo bg-moonlight-indigo/15 border border-moonlight-indigo/25 px-2.5 py-0.5 rounded-full">
              {logs.length} entries recorded
            </span>
          </div>

          {logs.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex-1 glass-panel rounded-2xl flex flex-col items-center justify-center p-8 text-center border border-dashed border-white/10 min-h-[300px]"
            >
              <div className="p-4 bg-moonlight-indigo/15 border border-moonlight-indigo/25 text-moonlight-indigo mb-4 animate-pulse">
                <Bed className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-semibold text-white">Your wellness story begins here.</h4>
              <p className="text-xs text-gray-400 max-w-xs mt-2 leading-relaxed font-sans">
                Log your first night of rest on the left. Lune will begin discovering gentle patterns unique to your body.
              </p>
            </motion.div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              <AnimatePresence initial={false}>
                {logs
                  .slice()
                  .reverse()
                  .map((log, idx) => {
                    const stars = Array.from({ length: 5 }, (_, i) => i < (log.quality || 0));
                    const energyStars = Array.from({ length: 5 }, (_, i) => i < (log.energyLevel || 0));
                    
                    return (
                      <motion.div
                        key={log.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.25, delay: Math.min(0.15, idx * 0.03) }}
                        className="glass-panel p-5 rounded-2xl border border-white/5 flex items-start justify-between gap-4 group hover:border-moonlight-indigo/20 hover:bg-white/[0.01] transition-all relative"
                      >
                        <div className="space-y-3 flex-1">
                          {/* Title and Date Header */}
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                              😴 {formatDateTime(log.startTime)}
                            </span>
                            {log.endTime ? (
                              <span className="text-sm font-bold text-moonlight-indigo font-display">
                                {calculateDuration(log.startTime, log.endTime)}
                              </span>
                            ) : (
                              <span className="text-xs font-mono text-amber-400 bg-amber-950/40 border border-amber-800/40 px-2 py-0.5 rounded-full">
                                Bedtime recorded. Waiting for wake-up.
                              </span>
                            )}
                          </div>

                          {log.endTime && (
                            <>
                              {/* Conversational Quality / Energy row */}
                              <div className="grid grid-cols-2 gap-4 text-xs bg-white/5 p-2.5 rounded-xl border border-white/5">
                                <div className="space-y-0.5">
                                  <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wider block">Sleep Quality</span>
                                  <div className="flex items-center gap-0.5 text-amber-400">
                                    {stars.map((filled, i) => (
                                      <span key={i} className="text-xs select-none">
                                        {filled ? "★" : "☆"}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wider block">Energy Level</span>
                                  <div className="flex items-center gap-0.5 text-purple-400">
                                    {energyStars.map((filled, i) => (
                                      <span key={i} className="text-xs select-none">
                                        {filled ? "★" : "☆"}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Mood text */}
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-mono bg-slate-900 border border-white/10 text-gray-300 px-2 py-0.5 rounded-full">
                                  Mood: {log.mood}
                                </span>
                              </div>
                            </>
                          )}

                          {/* Journal notes */}
                          {log.notes && (
                            <p className="text-xs text-gray-300 italic font-sans leading-relaxed pt-1 pl-2 border-l border-moonlight-indigo/25 whitespace-pre-line">
                              {log.notes}
                            </p>
                          )}
                        </div>

                        {/* Actions */}
                        <button
                          id={`btn-delete-${log.id}`}
                          onClick={() => onDeleteLog(log.id)}
                          className="p-1.5 rounded-lg hover:bg-red-950/40 text-gray-500 hover:text-red-400 border border-transparent hover:border-red-900/40 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 opacity-80 transition-all cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                          title="Delete log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    );
                  })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
