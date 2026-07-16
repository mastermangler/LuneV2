/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Settings, 
  Sun, 
  Moon, 
  Laptop, 
  Palette, 
  Download, 
  Upload, 
  Trash2, 
  ShieldCheck, 
  Info, 
  Bell, 
  BellRing, 
  Check, 
  AlertCircle, 
  Volume2
} from "lucide-react";
import { motion } from "motion/react";
import { StorageManager } from "../data/StorageManager";

interface SettingsSectionProps {
  onClearDatabase: () => void;
  onImportDatabase: (sleeps: any[], cycles: any[]) => void;
  sleepLogsCount: number;
  cycleLogsCount: number;
  isInstallable: boolean;
  onInstall: () => void;
}

export interface UserSettings {
  theme: "light" | "dark" | "system";
  accentColor: "indigo" | "pink" | "purple" | "emerald" | "amber";
  notificationsEnabled: boolean;
  reminders: {
    windDown: boolean;
    windDownTime: string;
    logSleep: boolean;
    logSleepTime: string;
    predictedCycle: boolean;
    logFlow: boolean;
  };
}

const DEFAULT_SETTINGS: UserSettings = {
  theme: "dark",
  accentColor: "indigo",
  notificationsEnabled: false,
  reminders: {
    windDown: true,
    windDownTime: "21:30",
    logSleep: true,
    logSleepTime: "08:00",
    predictedCycle: true,
    logFlow: true,
  }
};

export function SettingsSection({
  onClearDatabase,
  onImportDatabase,
  sleepLogsCount,
  cycleLogsCount,
  isInstallable,
  onInstall,
}: SettingsSectionProps) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<boolean>(false);
  const [showNotificationToast, setShowNotificationToast] = useState<boolean>(false);
  const [notificationToastText, setNotificationToastText] = useState<string>("");
  const [notificationToastTitle, setNotificationToastTitle] = useState<string>("");

  const isStandalone = typeof window !== "undefined" && (
    window.matchMedia("(display-mode: standalone)").matches || 
    (window.navigator as any).standalone === true
  );

  // Load settings on mount
  useEffect(() => {
    const saved = localStorage.getItem("lune_user_settings");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      } catch (e) {
        // Fallback to default
      }
    }
  }, []);

  // Save and apply settings
  const updateSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
    localStorage.setItem("lune_user_settings", JSON.stringify(newSettings));
    applyThemeAndAccent(newSettings);
  };

  const applyThemeAndAccent = (s: UserSettings) => {
    const root = document.documentElement;
    
    // Theme application
    let activeTheme = s.theme;
    if (activeTheme === "system") {
      const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      activeTheme = isDark ? "dark" : "light";
    }

    if (activeTheme === "light") {
      root.classList.add("theme-light");
    } else {
      root.classList.remove("theme-light");
    }

    // Accent application
    root.classList.remove("accent-indigo", "accent-pink", "accent-purple", "accent-emerald", "accent-amber");
    root.classList.add(`accent-${s.accentColor}`);
    
    // Dynamically override variables on documentElement style for Tailwind integration
    const accentColors = {
      indigo: { primary: "#4f46e5", hover: "#6366f1", glow: "rgba(79, 70, 229, 0.2)" },
      pink: { primary: "#db2777", hover: "#ec4899", glow: "rgba(219, 39, 119, 0.2)" },
      purple: { primary: "#9333ea", hover: "#a855f7", glow: "rgba(147, 51, 234, 0.2)" },
      emerald: { primary: "#059669", hover: "#10b981", glow: "rgba(5, 150, 105, 0.2)" },
      amber: { primary: "#d97706", hover: "#f59e0b", glow: "rgba(217, 119, 6, 0.2)" },
    };

    const colors = accentColors[s.accentColor] || accentColors.indigo;
    root.style.setProperty("--color-moonlight-indigo", colors.primary);
    root.style.setProperty("--color-moonlight-accent", colors.primary);
    root.style.setProperty("--color-moonlight-accent-hover", colors.hover);
  };

  // Run on settings load
  useEffect(() => {
    applyThemeAndAccent(settings);
  }, [settings]);

  // Export database
  const handleExportJSON = () => {
    const backup = {
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      sleepLogs: StorageManager.getSleepLogs(),
      cycleLogs: StorageManager.getCycleLogs(),
      insights: StorageManager.getInsights(),
      settings: settings,
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `lune_backup_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import database
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setImportSuccess(false);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const data = JSON.parse(text);

        // Validation
        if (!data || (!Array.isArray(data.sleepLogs) && !Array.isArray(data.cycleLogs))) {
          throw new Error("Invalid backup format: Must contain sleep logs or cycle logs arrays.");
        }

        const sleeps = Array.isArray(data.sleepLogs) ? data.sleepLogs : [];
        const cycles = Array.isArray(data.cycleLogs) ? data.cycleLogs : [];

        // Save through callback
        onImportDatabase(sleeps, cycles);
        
        if (data.settings) {
          updateSettings({ ...settings, ...data.settings });
        }

        setImportSuccess(true);
        setTimeout(() => setImportSuccess(false), 4000);
      } catch (err: any) {
        setImportError(err.message || "Could not parse JSON backup file.");
      }
    };
    reader.readAsText(file);
  };

  // Request notification permissions or toggle
  const handleNotificationToggle = async () => {
    const nextVal = !settings.notificationsEnabled;
    
    if (nextVal && "Notification" in window) {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        updateSettings({
          ...settings,
          notificationsEnabled: true
        });
        showLocalDemoToast(
          "Notifications Enabled",
          "You will now receive gentle Lune reminders right on your device."
        );
      } else {
        updateSettings({
          ...settings,
          notificationsEnabled: false
        });
        alert("Lune requires notification permission to trigger alerts. Please update your browser settings.");
      }
    } else {
      updateSettings({
        ...settings,
        notificationsEnabled: nextVal
      });
    }
  };

  // Show beautiful local demo toast
  const showLocalDemoToast = (title: string, text: string) => {
    setNotificationToastTitle(title);
    setNotificationToastText(text);
    setShowNotificationToast(true);

    // If native notifications are granted, trigger native one too!
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, {
          body: text,
          icon: "/icon-192.png"
        });
      } catch (e) {
        // Fallback for strict iframe permissions
      }
    }

    setTimeout(() => {
      setShowNotificationToast(false);
    }, 5000);
  };

  // Simulate notification trigger
  const handleSimulateReminder = (type: "windDown" | "logSleep" | "predictedCycle" | "logFlow") => {
    const remindersText = {
      windDown: {
        title: "🌙 Time to Wind Down",
        text: "Your sleep window is approaching. Close screens, breathe gently, and let Lune guide you to rest."
      },
      logSleep: {
        title: "😴 Good Morning, Lune",
        text: "How did you rest last night? Log your sleep quality and energy to discover beautiful patterns."
      },
      predictedCycle: {
        title: "🩸 Predicted Cycle Phase",
        text: "Your next prediction window is approaching. Remember to tune into your body's comfort today."
      },
      logFlow: {
        title: "🌸 Daily Rhythm Entry",
        text: "Take 10 seconds to record today's flow and symptoms to keep your Lune stats accurate."
      }
    };

    const reminder = remindersText[type];
    showLocalDemoToast(reminder.title, reminder.text);
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      
      {/* Toast Notification Simulator Container */}
      {showNotificationToast && (
        <div 
          role="alert" 
          aria-live="assertive"
          className="fixed bottom-6 right-6 z-50 glass-panel p-4 rounded-2xl border-l-4 border-indigo-500 shadow-2xl max-w-sm flex gap-3.5 animate-fade-in items-start bg-midnight-light"
        >
          <div className="p-2 bg-indigo-500/10 rounded-xl text-indigo-400">
            <BellRing className="w-5 h-5 animate-bounce" />
          </div>
          <div className="space-y-1 flex-1">
            <h5 className="text-xs font-bold text-white tracking-wide">{notificationToastTitle}</h5>
            <p className="text-[11px] text-gray-300 leading-relaxed font-sans">{notificationToastText}</p>
          </div>
          <button 
            onClick={() => setShowNotificationToast(false)}
            className="text-[10px] font-mono text-gray-500 hover:text-white uppercase px-1.5 py-0.5 rounded border border-white/5 cursor-pointer"
            aria-label="Dismiss reminder"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-indigo-400">
          <Settings className="w-5 h-5" />
          <span className="text-xs font-bold font-mono uppercase tracking-widest">Workspace Preferences</span>
        </div>
        <h2 className="text-xl md:text-2xl font-bold font-display text-white tracking-tight">
          System Settings & Customization
        </h2>
        <p className="text-xs text-gray-400 leading-relaxed max-w-2xl">
          Personalize Lune's interface, configure offline reminders, manage database exports, and inspect our local privacy policy.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* Left Preference Settings */}
        <div className="md:col-span-7 space-y-6">
          
          {/* Appearance & Theming */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-5">
            <div className="flex items-center gap-2.5 pb-2 border-b border-white/5">
              <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                <Palette className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Appearance & Feel</h3>
            </div>

            {/* Light / Dark selector */}
            <div className="space-y-2">
              <label className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Interface Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: "dark", label: "Midnight", icon: Moon },
                  { value: "light", label: "Celestial Light", icon: Sun },
                  { value: "system", label: "Device System", icon: Laptop }
                ].map((item) => {
                  const Icon = item.icon;
                  const active = settings.theme === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => updateSettings({ ...settings, theme: item.value as any })}
                      className={`py-3.5 px-2.5 text-xs rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer min-h-[44px] ${
                        active
                          ? "bg-indigo-950/40 border-indigo-500 text-white shadow-md shadow-indigo-500/10"
                          : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10 hover:text-white"
                      }`}
                      aria-pressed={active}
                      aria-label={`Select ${item.label} theme`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent selection */}
            <div className="space-y-2 pt-2">
              <label className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Accent Signature</label>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { value: "indigo", label: "Lune", color: "bg-indigo-500" },
                  { value: "pink", label: "Séléné", color: "bg-pink-500" },
                  { value: "purple", label: "Eclipse", color: "bg-purple-500" },
                  { value: "emerald", label: "Aura", color: "bg-emerald-500" },
                  { value: "amber", label: "Solstice", color: "bg-amber-500" }
                ].map((item) => {
                  const active = settings.accentColor === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => updateSettings({ ...settings, accentColor: item.value as any })}
                      className={`py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer min-h-[44px] ${
                        active
                          ? "bg-slate-800 border-white/30 text-white"
                          : "bg-slate-900/40 border-white/5 text-gray-400 hover:border-white/10"
                      }`}
                      aria-pressed={active}
                      title={`Select ${item.label} accent color`}
                      aria-label={`Accent ${item.label}`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full ${item.color} shadow-sm`} />
                      <span className="text-[8px] font-mono uppercase tracking-wider">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Local Notifications Setup */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-5">
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                  <Bell className="w-4 h-4" />
                </div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">Local Daily Reminders</h3>
              </div>
              <button
                onClick={handleNotificationToggle}
                className={`px-3 py-1 text-[10px] font-mono uppercase rounded-full border transition-all cursor-pointer min-h-[32px] flex items-center ${
                  settings.notificationsEnabled
                    ? "bg-indigo-500/20 border-indigo-500 text-white font-semibold"
                    : "bg-slate-900 border-white/5 text-gray-400"
                }`}
                aria-pressed={settings.notificationsEnabled}
                aria-label="Toggle notifications system"
              >
                {settings.notificationsEnabled ? "ACTIVE" : "DISABLED"}
              </button>
            </div>

            {settings.notificationsEnabled ? (
              <div className="space-y-4 animate-fade-in">
                <p className="text-[11px] text-gray-400 leading-relaxed font-sans bg-white/5 p-3 rounded-xl border border-white/5">
                  Lune uses your browser's persistent state engine to dispatch reminders entirely client-side. Your schedule never touches our servers.
                </p>

                {/* Reminder List */}
                <div className="space-y-3.5">
                  
                  {/* Wind down */}
                  <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-white/5">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-white block">Time to Wind Down</span>
                      <span className="text-[10px] text-gray-400 block font-sans">Receive a relaxing warning to close screens before rest</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="time" 
                        value={settings.reminders.windDownTime}
                        onChange={(e) => updateSettings({
                          ...settings,
                          reminders: { ...settings.reminders, windDownTime: e.target.value }
                        })}
                        className="bg-slate-950 border border-white/10 text-xs px-2 py-1 rounded text-white focus:border-indigo-500 outline-none"
                        aria-label="Wind down reminder time"
                      />
                      <button
                        onClick={() => handleSimulateReminder("windDown")}
                        className="p-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/25 rounded-lg text-xs"
                        title="Simulate Reminder"
                        aria-label="Test wind down notification"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Sleep log */}
                  <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-white/5">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-white block">Morning Sleep Log</span>
                      <span className="text-[10px] text-gray-400 block font-sans">A gentle nudge to log your sleep after waking up</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="time" 
                        value={settings.reminders.logSleepTime}
                        onChange={(e) => updateSettings({
                          ...settings,
                          reminders: { ...settings.reminders, logSleepTime: e.target.value }
                        })}
                        className="bg-slate-950 border border-white/10 text-xs px-2 py-1 rounded text-white focus:border-indigo-500 outline-none"
                        aria-label="Morning sleep log reminder time"
                      />
                      <button
                        onClick={() => handleSimulateReminder("logSleep")}
                        className="p-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/25 rounded-lg text-xs"
                        title="Simulate Reminder"
                        aria-label="Test morning sleep log notification"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Cycle begins prediction */}
                  <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-white/5">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-white block">Cycle Warning Prediction</span>
                      <span className="text-[10px] text-gray-400 block font-sans">Notify you 24h prior to predicted cycle start</span>
                    </div>
                    <button
                      onClick={() => handleSimulateReminder("predictedCycle")}
                      className="p-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/25 rounded-lg text-xs flex items-center gap-1 min-h-[44px]"
                      aria-label="Test predicted cycle notification"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-mono">TEST</span>
                    </button>
                  </div>

                  {/* Log today flow */}
                  <div className="flex items-center justify-between p-3 bg-slate-900/40 rounded-xl border border-white/5">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-white block">Remember to Record Flow</span>
                      <span className="text-[10px] text-gray-400 block font-sans">Nudge to log daily flow while active/ongoing</span>
                    </div>
                    <button
                      onClick={() => handleSimulateReminder("logFlow")}
                      className="p-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/25 rounded-lg text-xs flex items-center gap-1 min-h-[44px]"
                      aria-label="Test daily flow notification"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span className="text-[10px] font-mono">TEST</span>
                    </button>
                  </div>

                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-900/40 rounded-xl border border-white/5 text-center space-y-2">
                <p className="text-[11px] text-gray-400 font-sans">
                  Lune local reminders are completely optional. Enable reminders above to configure daily wake up or wind down routines.
                </p>
                <button
                  onClick={handleNotificationToggle}
                  className="px-4 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 rounded-xl text-xs font-semibold cursor-pointer min-h-[44px]"
                >
                  Request Permission & Enable
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Backup, Privacy, About Panels */}
        <div className="md:col-span-5 space-y-6">
          
          {/* Database Backups (JSON Export/Import) */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
            <div className="flex items-center gap-2.5 pb-2 border-b border-white/5">
              <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                <Download className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Database Backups</h3>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider">Active Records</span>
              <div className="grid grid-cols-2 gap-3 text-center bg-slate-900/40 p-2.5 rounded-xl border border-white/5 text-xs">
                <div>
                  <span className="text-[9px] font-mono text-gray-400 block uppercase">Sleep Logs</span>
                  <span className="text-sm font-bold text-white font-display">{sleepLogsCount} Entries</span>
                </div>
                <div>
                  <span className="text-[9px] font-mono text-gray-400 block uppercase">Cycle Logs</span>
                  <span className="text-sm font-bold text-white font-display">{cycleLogsCount} Entries</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              {/* Export Button */}
              <button
                onClick={handleExportJSON}
                className="w-full py-3 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/20 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px]"
                aria-label="Export all data as JSON backup"
              >
                <Download className="w-4 h-4" />
                Export Backup (JSON)
              </button>

              {/* Import Button */}
              <div className="relative">
                <label 
                  htmlFor="import-file" 
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-gray-300 border border-white/5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px]"
                >
                  <Upload className="w-4 h-4" />
                  Import Backup (JSON)
                </label>
                <input
                  id="import-file"
                  type="file"
                  accept=".json"
                  onChange={handleImportJSON}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  aria-label="Import JSON backup file"
                />
              </div>

              {/* Status indicator messages */}
              {importError && (
                <div role="alert" className="p-2.5 bg-red-950/20 border border-red-900/30 text-red-400 rounded-lg text-[10px] flex gap-1.5 items-center leading-normal">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}
              {importSuccess && (
                <div role="status" className="p-2.5 bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 rounded-lg text-[10px] flex gap-1.5 items-center leading-normal">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Data restored successfully! State has been synchronized.</span>
                </div>
              )}

              {/* Wipe all data */}
              <button
                onClick={() => {
                  if (confirm("Are you absolutely sure you want to completely delete all sleep and cycle records? This action is irreversible.")) {
                    onClearDatabase();
                    showLocalDemoToast("Database Wiped", "All local data has been successfully cleared from this device.");
                  }
                }}
                className="w-full py-2.5 bg-red-950/20 hover:bg-red-950/40 text-red-400 border border-red-900/30 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:border-red-500/40 transition-all cursor-pointer min-h-[44px]"
                aria-label="Wipe all local data permanently"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear All Local Data
              </button>
            </div>
          </div>

          {/* PWA Device Installation card */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4 animate-fade-in">
            <div className="flex items-center gap-2.5 pb-2 border-b border-white/5">
              <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                <Laptop className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">App Installation (PWA)</h3>
            </div>

            {isStandalone ? (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 rounded-xl text-[11px] flex gap-2 items-start leading-normal animate-pulse">
                  <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                  <div>
                    <p className="font-bold">Lune is Fully Installed</p>
                    <p className="text-gray-400 text-[10px] mt-0.5">Running in secure standalone mode on your device. Complete offline caching and notification integration are active.</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
                  Add Lune to your Home Screen for a native standalone window experience, complete offline access, and fast touch access without browser bars.
                </p>

                {isInstallable ? (
                  <button
                    onClick={onInstall}
                    className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-xs font-bold shadow-lg hover:shadow-indigo-500/10 transition-all cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
                  >
                    <Laptop className="w-4 h-4 text-white" />
                    Install Lune App
                  </button>
                ) : (
                  <div className="p-3 bg-slate-900/60 border border-white/5 rounded-xl text-[10px] text-gray-400 leading-normal space-y-1">
                    <p className="font-semibold text-gray-300">To Install on iOS (Safari):</p>
                    <p>Tap the **Share** button below, scroll down, and tap **Add to Home Screen**.</p>
                    <p className="font-semibold text-gray-300 pt-1">To Install on Desktop (Chrome/Edge):</p>
                    <p>Look for the **Install** icon in the browser address bar above.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Privacy Section */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3.5">
            <div className="flex items-center gap-2.5 pb-1 border-b border-white/5">
              <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Privacy Manifesto</h3>
            </div>
            
            <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
              Lune was built on a core philosophical foundation: **your biological telemetry is sacred**. 
            </p>
            <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
              • **No cloud synchronization**: Your entries never exit this browser tab. All machine-learning predictions are calculated in-situ.
            </p>
            <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
              • **Cookie sovereignty**: We use localStorage for strict utility purposes, never for advertising or persistent footprint tracking.
            </p>
          </div>

          {/* About Lune Section */}
          <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3.5">
            <div className="flex items-center gap-2.5 pb-1 border-b border-white/5">
              <div className="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                <Info className="w-4 h-4" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">About Lune</h3>
            </div>
            
            <div className="space-y-1">
              <span className="text-xs font-bold text-white block">Lune - Absolute Local Harmony</span>
              <span className="text-[10px] font-mono text-gray-400 block uppercase">Version 1.0.0 (Release-Ready)</span>
            </div>

            <p className="text-[11px] text-gray-400 leading-relaxed font-sans">
              Designed as a modern wellness instrument, Lune aligns your natural circadian rhythms and body comfort curves, delivering delicate local analytics on an elegant, device-native glass panel interface.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
