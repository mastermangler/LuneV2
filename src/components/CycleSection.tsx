/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { CycleLog } from "../types";
import { Droplets, Trash2, Plus, Smile, MessageSquare, Sparkles, Check } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface CycleSectionProps {
  logs: CycleLog[];
  onAddLog: (log: Omit<CycleLog, "id">) => void;
  onDeleteLog: (id: string) => void;
}

const AVAILABLE_SYMPTOMS = [
  "🌸 Cramps",
  "🍃 Bloating",
  "⚡ Fatigue",
  "☁️ Mood Swings",
  "❄️ Backache",
  "💤 Insomnia",
  "🌙 Tender Breasts",
  "🕯️ Mind Fog",
];

export const CycleSection: React.FC<CycleSectionProps> = ({
  logs,
  onAddLog,
  onDeleteLog,
}) => {
  // Form State
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [isOngoing, setIsOngoing] = useState(true);
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [flow, setFlow] = useState("Medium");
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [painLevel, setPainLevel] = useState(3);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const handleSymptomToggle = (symptom: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((s) => s !== symptom) : [...prev, symptom]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!isOngoing && endDate < startDate) {
      setError("The end date must occur after or equal to the start date.");
      return;
    }

    onAddLog({
      startDate,
      endDate: isOngoing ? null : endDate,
      flow,
      symptoms: selectedSymptoms,
      painLevel,
      notes,
    });

    // Reset Form
    setSelectedSymptoms([]);
    setNotes("");
    setError("");
  };

  const formatCycleDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const calculateDuration = (start: string, end: string | null) => {
    const s = new Date(start);
    const e = end ? new Date(end) : new Date();
    const diffMs = e.getTime() - s.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + (end ? 1 : 0);
    return days === 1 ? "1 day flow" : `${days} days flow`;
  };

  const getFlowDurationDays = (start: string, end: string | null) => {
    const s = new Date(start);
    const e = end ? new Date(end) : new Date();
    const diffMs = e.getTime() - s.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + (end ? 1 : 0);
  };

  // Pain indicator mapper (1: highly comfortable, 5: intense cramps)
  const painEmojis = [
    { value: 1, label: "🌟", desc: "No Cramps" },
    { value: 2, label: "🙂", desc: "Comfy" },
    { value: 3, label: "😕", desc: "Sensitive" },
    { value: 4, label: "😣", desc: "Aching" },
    { value: 5, label: "😫", desc: "Severe" },
  ];

  // Visual Rhythm Flow Chart
  const lastFiveCycles = logs.slice(-5);
  const maxFlowDays = lastFiveCycles.reduce((max, log) => {
    const d = getFlowDurationDays(log.startDate, log.endDate);
    return d > max ? d : max;
  }, 7);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Logger Form - Conversational Revamp */}
      <div className="lg:col-span-5 glass-panel p-6 rounded-2xl border border-white/5 shadow-xl space-y-6">
        <div className="flex items-center gap-2 pb-2 border-b border-white/5">
          <div className="p-2 bg-pink-500/10 rounded-lg text-pink-400">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white">Cycle Reflection</h3>
            <p className="text-xs text-gray-400">Note your body's rhythm</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Start Date */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">
              When did your cycle flow start?
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500/50 transition-all"
              required
            />
          </div>

          {/* Ongoing flow toggle button group */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">
              Is this flow currently active?
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsOngoing(true)}
                className={`py-3 text-xs rounded-xl border font-medium transition-all cursor-pointer min-h-[44px] ${
                  isOngoing
                    ? "bg-pink-950/40 border-pink-500 text-white shadow-md shadow-pink-500/10"
                    : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10"
                }`}
              >
                Yes, ongoing
              </button>
              <button
                type="button"
                onClick={() => setIsOngoing(false)}
                className={`py-3 text-xs rounded-xl border font-medium transition-all cursor-pointer min-h-[44px] ${
                  !isOngoing
                    ? "bg-pink-950/40 border-pink-500 text-white shadow-md shadow-pink-500/10"
                    : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10"
                }`}
              >
                No, it has completed
              </button>
            </div>
          </div>

          {/* End Date if completed */}
          {!isOngoing && (
            <div className="space-y-2 animate-fade-in">
              <label className="block text-xs font-semibold text-gray-300">
                When did the flow finish?
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500/50 transition-all"
                required
              />
            </div>
          )}

          {/* Flow volume conversation */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">
              How heavy is the cycle flow?
            </label>
            <div className="grid grid-cols-4 gap-2">
              {["Spotting", "Light", "Medium", "Heavy"].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setFlow(level)}
                  className={`py-3 text-xs rounded-xl border transition-all font-medium cursor-pointer min-h-[44px] ${
                    flow === level
                      ? "bg-pink-950/40 border-pink-500 text-white shadow-md"
                      : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10 hover:text-white"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Comfort levels mapped to emojis */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300">
              How comfortable does your body feel?
            </label>
            <div className="grid grid-cols-5 gap-2">
              {painEmojis.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setPainLevel(item.value)}
                  className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all group cursor-pointer min-h-[44px] ${
                    painLevel === item.value
                      ? "bg-pink-950/40 border-pink-500 text-white shadow-md shadow-pink-500/10"
                      : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10 hover:text-white"
                  }`}
                >
                  <span className="text-xl group-hover:scale-115 transition-transform">{item.label}</span>
                  <span className="text-[9px] font-mono opacity-80">{item.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Symptoms List selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1">
              <Smile className="w-3.5 h-3.5 text-pink-400" />
              Do you feel any of these signs?
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_SYMPTOMS.map((symptom) => {
                const isSelected = selectedSymptoms.includes(symptom);
                return (
                  <button
                    key={symptom}
                    type="button"
                    onClick={() => handleSymptomToggle(symptom)}
                    className={`px-4 py-2.5 text-xs rounded-full border transition-all cursor-pointer flex items-center gap-1 min-h-[44px] ${
                      isSelected
                        ? "bg-pink-500/15 border-pink-500/50 text-pink-200 font-medium"
                        : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-pink-400" />}
                    {symptom}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes conversation */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-300 flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-pink-400" />
              Comfort notes & reflection
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Sipped warm ginger tea, rested with a comforting heating pad, slept deep..."
              className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-pink-500/50 transition-all resize-none h-20"
            />
          </div>

          {error && (
            <div className="text-red-400 text-xs font-mono bg-red-950/20 border border-red-900/30 px-3 py-2 rounded-xl">
              {error}
            </div>
          )}

          <button
            id="btn-submit-cycle"
            type="submit"
            className="w-full py-2.5 bg-gradient-to-r from-pink-600 to-pink-500 hover:from-pink-500 hover:to-pink-400 text-white font-semibold text-xs rounded-xl shadow-lg shadow-pink-500/15 active:scale-[0.99] transition-all cursor-pointer"
          >
            Save Cycle Entry
          </button>
        </form>
      </div>

      {/* Feed & History Timeline */}
      <div className="lg:col-span-7 space-y-6">
        {/* Simple & Elegant Weekly Cycle Chart */}
        {logs.length > 0 && (
          <div className="glass-panel p-5 rounded-2xl border border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-white">Flow Duration History</h4>
                <p className="text-[11px] text-gray-400">Total days active per period flow</p>
              </div>
              <span className="text-[10px] font-mono text-pink-300 bg-pink-950/40 border border-pink-800/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-pink-400 animate-pulse" />
                Naturally Tracked
              </span>
            </div>

            {/* Visual Bar Chart */}
            <div className="h-28 flex items-end justify-between gap-2 pt-4 border-b border-white/5 pb-2">
              {lastFiveCycles.map((log, idx) => {
                const durationDays = getFlowDurationDays(log.startDate, log.endDate);
                const pct = (durationDays / maxFlowDays) * 100;
                return (
                  <div key={log.id || idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group/bar relative">
                    {/* Tooltip on Hover */}
                    <div className="absolute bottom-full mb-1.5 bg-slate-950/95 border border-pink-500/30 text-white text-[10px] rounded-lg px-2 py-1 pointer-events-none opacity-0 group-hover/bar:opacity-100 transition-all font-mono z-20 whitespace-nowrap shadow-xl">
                      {durationDays} days • Flow: {log.flow}
                    </div>

                    {/* Simple, visually beautiful bar */}
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(10, pct)}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="w-full rounded-t-lg bg-gradient-to-t from-pink-600/30 to-pink-500/90 group-hover/bar:from-pink-500/40 group-hover/bar:to-pink-400 transition-all duration-500"
                    />

                    {/* Date subtitle */}
                    <span className="text-[9px] font-mono text-gray-500">
                      {formatCycleDate(log.startDate)}
                    </span>
                  </div>
                );
              })}
            </div>
            
            {/* Legend row */}
            <div className="flex items-center gap-4 text-[10px] font-mono text-gray-400 pt-1">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-pink-500 rounded" /> Duration (days)
              </span>
              <span>•</span>
              <span>Hover over bars to see logs</span>
            </div>
          </div>
        )}

        <div className="flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4 px-1">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Your Cycle Journal</h3>
              <p className="text-xs text-gray-400">A timeline of your body's natural rhythms</p>
            </div>
            <span className="text-[10px] font-mono text-pink-300 bg-pink-950/40 border border-pink-800/40 px-2.5 py-0.5 rounded-full">
              {logs.length} periods logged
            </span>
          </div>

          {logs.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex-1 glass-panel rounded-2xl flex flex-col items-center justify-center p-8 text-center border border-dashed border-white/10 min-h-[300px]"
            >
              <div className="p-4 bg-pink-950/40 border border-pink-500/20 rounded-full text-pink-400 mb-4 animate-pulse">
                <Droplets className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-semibold text-white">Your wellness story begins here.</h4>
              <p className="text-xs text-gray-400 max-w-xs mt-2 leading-relaxed">
                Create a cycle entry on the left. Lune will begin discovering gentle rhythms unique to your body.
              </p>
            </motion.div>
          ) : (
            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              <AnimatePresence initial={false}>
                {logs
                  .slice()
                  .reverse()
                  .map((log, idx) => {
                    const durationText = calculateDuration(log.startDate, log.endDate);
                    const comfortRating = 6 - log.painLevel;
                    const ratingStars = Array.from({ length: 5 }, (_, i) => i < comfortRating);
                    
                    return (
                      <motion.div
                        key={log.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.25, delay: Math.min(0.15, idx * 0.03) }}
                        className="glass-panel p-5 rounded-2xl border border-white/5 flex items-start justify-between gap-4 group hover:border-pink-500/20 hover:bg-white/[0.01] transition-all relative"
                      >
                        <div className="space-y-3 flex-1">
                          {/* Header card info */}
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                              🩸 {formatCycleDate(log.startDate)}
                            </span>
                            <span className="text-sm font-bold text-pink-300 font-display">
                              {durationText}
                            </span>
                          </div>

                          {/* Conversational metrics box */}
                          <div className="grid grid-cols-2 gap-4 text-xs bg-white/5 p-2.5 rounded-xl border border-white/5">
                            <div className="space-y-0.5">
                              <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wider block">Flow Intensity</span>
                              <span className="text-xs font-medium text-white">{log.flow}</span>
                            </div>
                            <div className="space-y-0.5">
                              <span className="text-[9px] font-mono text-gray-400 uppercase tracking-wider block">Body Comfort</span>
                              <div className="flex items-center gap-0.5 text-pink-400">
                                {ratingStars.map((filled, i) => (
                                  <span key={i} className="text-xs select-none">
                                    {filled ? "★" : "☆"}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Symptoms selection tags */}
                          {log.symptoms.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {log.symptoms.map((symp) => (
                                <span
                                  key={symp}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900 border border-white/5 text-gray-300"
                                >
                                  {symp}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Notes flow */}
                          {log.notes && (
                            <p className="text-xs text-gray-300 italic font-sans leading-relaxed pt-1 pl-2 border-l border-pink-500/20">
                              "{log.notes}"
                            </p>
                          )}
                        </div>

                        {/* Delete Action button */}
                        <button
                          onClick={() => onDeleteLog(log.id)}
                          className="p-1.5 rounded-lg hover:bg-red-950/40 text-gray-500 hover:text-red-400 border border-transparent hover:border-red-900/40 md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 opacity-80 transition-all cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Active tag badge pulsing */}
                        {!log.endDate && (
                          <span className="absolute top-3 right-12 text-[8px] font-mono bg-pink-950/60 text-pink-400 border border-pink-500/30 px-1.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse font-semibold">
                            <span className="w-1 h-1 bg-pink-500 rounded-full" />
                            ACTIVE
                          </span>
                        )}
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
