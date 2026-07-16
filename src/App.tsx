/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { DashboardStats } from "./components/DashboardStats";
import { HomeSection } from "./components/HomeSection";
import { SleepSection } from "./components/SleepSection";
import { CycleSection } from "./components/CycleSection";
import { InsightsPanel } from "./components/InsightsPanel";
import { DatabaseInspector } from "./components/DatabaseInspector";
import { SettingsSection } from "./components/SettingsSection";
import { Onboarding } from "./components/Onboarding";
import { StorageManager } from "./data/StorageManager";
import { SleepAnalyticsService } from "./services/SleepAnalyticsService";
import { CyclePredictionService } from "./services/CyclePredictionService";
import { InsightGenerationService } from "./services/InsightGenerationService";
import { SleepLog, CycleLog, AppInsight } from "./types";
import { Home as HomeIcon, Bed, Droplets, Sparkles, Database, ShieldAlert, Settings as SettingsIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

export default function App() {
  // State
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [cycleLogs, setCycleLogs] = useState<CycleLog[]>([]);
  const [insights, setInsights] = useState<AppInsight[]>([]);
  const [activeTab, setActiveTab] = useState<"home" | "sleep" | "cycle" | "insights" | "inspector" | "settings">("home");
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState<boolean>(false);
  
  // Real-time raw representations for the Inspector
  const [sleepRaw, setSleepRaw] = useState<string>("[]");
  const [cycleRaw, setCycleRaw] = useState<string>("[]");
  const [insightsRaw, setInsightsRaw] = useState<string>("[]");

  // Listen for PWA installation capability
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User installation choice outcome: ${outcome}`);
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  // Load database on mount
  useEffect(() => {
    const onboardingCompleted = localStorage.getItem("lune_onboarding_completed") === "true";
    if (!onboardingCompleted) {
      // Clear any pre-existing developer seeds to ensure user starts completely empty
      StorageManager.clearDatabase();
      setShowOnboarding(true);
    }
    loadDatabase();
  }, []);

  const handleOnboardingComplete = () => {
    localStorage.setItem("lune_onboarding_completed", "true");
    setShowOnboarding(false);
    loadDatabase();
  };

  const loadDatabase = () => {
    const sleeps = StorageManager.getSleepLogs();
    const cycles = StorageManager.getCycleLogs();
    let localInsights = StorageManager.getInsights();

    // If database is completely empty, initialize default local greeting insight
    if (sleeps.length === 0 && cycles.length === 0 && localInsights.length === 0) {
      const welcome = InsightGenerationService.generateLocalInsights([], []);
      StorageManager.saveInsights(welcome);
      localInsights = welcome;
    }

    setSleepLogs(sleeps);
    setCycleLogs(cycles);
    setInsights(localInsights);

    // Keep inspector raw strings in sync
    setSleepRaw(JSON.stringify(sleeps, null, 2));
    setCycleRaw(JSON.stringify(cycles, null, 2));
    setInsightsRaw(JSON.stringify(localInsights, null, 2));
  };

  // Seed 30-Day Mock Data
  const handleSeedMockData = () => {
    StorageManager.seedMockData();
    const sleeps = StorageManager.getSleepLogs();
    const cycles = StorageManager.getCycleLogs();
    
    // Auto-generate fresh insights based on newly seeded historical data
    const freshInsights = InsightGenerationService.generateLocalInsights(sleeps, cycles);
    StorageManager.saveInsights(freshInsights);

    // Reload state
    setSleepLogs(sleeps);
    setCycleLogs(cycles);
    setInsights(freshInsights);

    setSleepRaw(JSON.stringify(sleeps, null, 2));
    setCycleRaw(JSON.stringify(cycles, null, 2));
    setInsightsRaw(JSON.stringify(freshInsights, null, 2));
  };

  // Wipe / Clear Database
  const handleClearDatabase = () => {
    StorageManager.clearDatabase();
    // Auto-generate greeting insight for a clean store
    const welcome = InsightGenerationService.generateLocalInsights([], []);
    StorageManager.saveInsights(welcome);

    setSleepLogs([]);
    setCycleLogs([]);
    setInsights(welcome);

    setSleepRaw("[]");
    setCycleRaw("[]");
    setInsightsRaw(JSON.stringify(welcome, null, 2));
  };

  // Import Database Backup
  const handleImportDatabase = (sleeps: SleepLog[], cycles: CycleLog[]) => {
    StorageManager.saveSleepLogs(sleeps);
    StorageManager.saveCycleLogs(cycles);
    loadDatabase();
  };

  // Sleep Handlers
  const handleAddSleepLog = (log: Omit<SleepLog, "id">) => {
    StorageManager.addSleepLog(log);
    loadDatabase();
  };

  const handleUpdateSleepLog = (log: SleepLog) => {
    StorageManager.updateSleepLog(log);
    loadDatabase();
  };

  const handleDeleteSleepLog = (id: string) => {
    StorageManager.deleteSleepLog(id);
    loadDatabase();
  };

  // Cycle Handlers
  const handleAddCycleLog = (log: Omit<CycleLog, "id">) => {
    StorageManager.addCycleLog(log);
    loadDatabase();
  };

  const handleDeleteCycleLog = (id: string) => {
    StorageManager.deleteCycleLog(id);
    loadDatabase();
  };

  // Insight Handlers
  const handleMarkInsightRead = (id: string) => {
    StorageManager.markInsightRead(id);
    loadDatabase();
  };

  const handleReevaluateInsights = () => {
    const freshInsights = InsightGenerationService.generateLocalInsights(sleepLogs, cycleLogs);
    StorageManager.saveInsights(freshInsights);
    loadDatabase();
  };

  // Calculate statistics
  const sleepStats = SleepAnalyticsService.calculateStats(sleepLogs);
  const cycleStats = CyclePredictionService.calculateStats(cycleLogs);
  const cycleStdDev = CyclePredictionService.calculateStandardDeviation(cycleLogs);

  return (
    <div className="min-h-screen bg-midnight text-gray-100 font-sans p-4 md:p-8 flex flex-col justify-between relative overflow-hidden">
      <AnimatePresence>
        {showOnboarding && (
          <Onboarding onComplete={handleOnboardingComplete} />
        )}
      </AnimatePresence>

      {/* Background Ambient Celestial Glows */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-indigo-500/10 blur-[100px] pointer-events-none animate-drift-slow z-0" />
      <div className="absolute bottom-1/3 right-1/4 w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[120px] pointer-events-none animate-drift-reverse z-0" />
      <div className="absolute top-10 right-10 w-[250px] h-[250px] rounded-full bg-pink-500/5 blur-[80px] pointer-events-none z-0" />

      {/* Container wrapper for max bounds */}
      <div className="w-full max-w-7xl mx-auto space-y-6 flex-1 relative z-10">
        
        {/* Header Section */}
        <Header
          onSeed={handleSeedMockData}
          onClear={handleClearDatabase}
          logCount={{ sleep: sleepLogs.length, cycle: cycleLogs.length }}
        />

        {/* Section Tabs Bar */}
        <div className="glass-panel p-1.5 rounded-2xl flex items-center justify-between border border-white/5 shadow-lg overflow-x-auto">
          <div className="flex items-center gap-1.5 w-full">
            <button
              id="tab-home"
              onClick={() => setActiveTab("home")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl tracking-wide transition-all cursor-pointer ${
                activeTab === "home"
                  ? "bg-moonlight-indigo text-white shadow-md shadow-moonlight-indigo/15"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <HomeIcon className="w-4 h-4" />
              Home
            </button>
            <button
              id="tab-sleep"
              onClick={() => setActiveTab("sleep")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl tracking-wide transition-all cursor-pointer ${
                activeTab === "sleep"
                  ? "bg-moonlight-indigo text-white shadow-md shadow-moonlight-indigo/15"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Bed className="w-4 h-4" />
              Sleep Journal
            </button>
            <button
              id="tab-cycle"
              onClick={() => setActiveTab("cycle")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl tracking-wide transition-all cursor-pointer ${
                activeTab === "cycle"
                  ? "bg-moonlight-indigo text-white shadow-md shadow-moonlight-indigo/15"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Droplets className="w-4 h-4" />
              Cycle Flow
            </button>
            <button
              id="tab-insights"
              onClick={() => setActiveTab("insights")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl tracking-wide transition-all cursor-pointer ${
                activeTab === "insights"
                  ? "bg-moonlight-indigo text-white shadow-md shadow-moonlight-indigo/15"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Moonlight Wisdom
            </button>
            <button
              id="tab-inspector"
              onClick={() => setActiveTab("inspector")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl tracking-wide transition-all cursor-pointer ${
                activeTab === "inspector"
                  ? "bg-slate-800 text-moonlight-indigo border border-moonlight-indigo/20 shadow-md"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Database className="w-4 h-4" />
              Local Vault
            </button>
            <button
              id="tab-settings"
              onClick={() => setActiveTab("settings")}
              className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl tracking-wide transition-all cursor-pointer ${
                activeTab === "settings"
                  ? "bg-slate-800 text-moonlight-indigo border border-moonlight-indigo/20 shadow-md"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              Settings
            </button>
          </div>
        </div>

        {/* Dynamic Workspace Container */}
        <main className="min-h-[450px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              {activeTab === "home" && (
                <div className="space-y-6">
                  <HomeSection
                    sleepLogs={sleepLogs}
                    cycleLogs={cycleLogs}
                    insights={insights}
                    onNavigate={(tab) => setActiveTab(tab)}
                  />
                  <div className="pt-4 border-t border-white/5">
                    <DashboardStats
                      sleepLogs={sleepLogs}
                      cycleLogs={cycleLogs}
                    />
                  </div>
                </div>
              )}

              {activeTab === "sleep" && (
                <SleepSection
                  logs={sleepLogs}
                  onAddLog={handleAddSleepLog}
                  onUpdateLog={handleUpdateSleepLog}
                  onDeleteLog={handleDeleteSleepLog}
                />
              )}

              {activeTab === "cycle" && (
                <CycleSection
                  logs={cycleLogs}
                  onAddLog={handleAddCycleLog}
                  onDeleteLog={handleDeleteCycleLog}
                />
              )}

              {activeTab === "insights" && (
                <InsightsPanel
                  insights={insights}
                  onMarkRead={handleMarkInsightRead}
                  onGenerate={handleReevaluateInsights}
                />
              )}

              {activeTab === "inspector" && (
                <DatabaseInspector
                  sleepRaw={sleepRaw}
                  cycleRaw={cycleRaw}
                  insightsRaw={insightsRaw}
                  onRestoreCompleted={loadDatabase}
                  onClearDatabase={handleClearDatabase}
                />
              )}

              {activeTab === "settings" && (
                <SettingsSection
                  onClearDatabase={handleClearDatabase}
                  onImportDatabase={handleImportDatabase}
                  sleepLogsCount={sleepLogs.length}
                  cycleLogsCount={cycleLogs.length}
                  isInstallable={isInstallable}
                  onInstall={handleInstallClick}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Luxury Footer (Privacy Commitment) */}
      <footer className="w-full max-w-7xl mx-auto mt-12 pt-6 border-t border-white/5 text-center flex flex-col md:flex-row items-center justify-between gap-4 text-[10px] font-mono text-gray-500 relative z-10">
        <div className="flex items-center gap-1.5 justify-center">
          <ShieldAlert className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
          <span>100% PRIVATE & OFFLINE: ALL YOUR JOURNAL ENTRIES REMAIN LOCALLY ON THIS DEVICE</span>
        </div>
        <div>
          <span>LUNE • DONT WORRY BABY MY APP DOESN'T SELL YOUR DATA</span>
        </div>
      </footer>
    </div>
  );
}
