/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SleepLog, CycleLog, AppInsight } from "../types";

const SLEEP_LOGS_KEY = "lune_sleep_logs";
const CYCLE_LOGS_KEY = "lune_cycle_logs";
const APP_INSIGHTS_KEY = "lune_insights";

// Helper to generate a UUID
export function generateUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Generate premium mock sleep logs for the last 30 days
export function generateMockSleepLogs(): SleepLog[] {
  const logs: SleepLog[] = [];
  const now = new Date();

  // Moods available
  const moods = ["Refreshed", "Tired", "Restless", "Groggy", "Energetic"];
  const notesTemplates = [
    "Slept deeply without interruptions.",
    "Woke up once in the middle of the night, but fell back asleep quickly.",
    "Drank hot tea before bed. Felt very calm.",
    "Felt slightly warm during the night, minor tossing.",
    "Read a book before sleeping. Deep REM phase.",
    "Slightly anxious about tomorrow's schedule, took longer to sleep.",
    "Slept with open window. Clean air and deep rest.",
    "Woke up slightly before the alarm, feeling active.",
    "Had a late dinner, sleep felt a bit heavy.",
    "Very peaceful sleep, dreams were vivid.",
  ];

  for (let i = 29; i >= 0; i--) {
    const currentDate = new Date(now);
    currentDate.setDate(now.getDate() - i);

    // Bedtime between 21:45 (9:45 PM) and 23:55 (11:55 PM)
    const startHour = 21 + Math.floor(Math.random() * 3);
    const startMin = Math.floor(Math.random() * 12) * 5;
    const startTime = new Date(currentDate);
    startTime.setHours(startHour, startMin, 0, 0);

    // Wake up time between 06:00 AM and 08:30 AM
    const endHour = 6 + Math.floor(Math.random() * 3);
    const endMin = Math.floor(Math.random() * 12) * 5;
    const endTime = new Date(currentDate);
    endTime.setDate(currentDate.getDate() + 1); // wakes up next day
    endTime.setHours(endHour, endMin, 0, 0);

    // Calculate duration in hours
    const durationHrs = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

    // Correlate quality and energy with sleep duration
    let quality = 3;
    let energyLevel = 3;
    let mood = "Groggy";

    if (durationHrs >= 7.5 && durationHrs <= 8.5) {
      quality = 4 + (Math.random() > 0.6 ? 1 : 0);
      energyLevel = 4 + (Math.random() > 0.6 ? 1 : 0);
      mood = Math.random() > 0.4 ? "Refreshed" : "Energetic";
    } else if (durationHrs > 8.5) {
      quality = 4;
      energyLevel = 3 + (Math.random() > 0.5 ? 1 : 0);
      mood = "Refreshed";
    } else if (durationHrs < 7.0 && durationHrs >= 6.0) {
      quality = 2 + (Math.random() > 0.7 ? 1 : 0);
      energyLevel = 2 + (Math.random() > 0.7 ? 1 : 0);
      mood = Math.random() > 0.5 ? "Tired" : "Groggy";
    } else {
      quality = 1 + (Math.random() > 0.8 ? 1 : 0);
      energyLevel = 1 + (Math.random() > 0.8 ? 1 : 0);
      mood = Math.random() > 0.5 ? "Restless" : "Tired";
    }

    const notes = notesTemplates[Math.floor(Math.random() * notesTemplates.length)];

    logs.push({
      id: generateUUID(),
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      quality,
      mood,
      energyLevel,
      notes,
    });
  }

  return logs;
}

// Generate premium mock cycle logs
export function generateMockCycleLogs(): CycleLog[] {
  const logs: CycleLog[] = [];
  const now = new Date();

  // 1st Cycle: ~32 days ago, lasting 5 days
  const cycle1Start = new Date(now);
  cycle1Start.setDate(now.getDate() - 32);
  const cycle1End = new Date(cycle1Start);
  cycle1End.setDate(cycle1Start.getDate() + 4);

  logs.push({
    id: generateUUID(),
    startDate: cycle1Start.toISOString().split("T")[0],
    endDate: cycle1End.toISOString().split("T")[0],
    flow: "Medium",
    symptoms: ["Cramps", "Bloating", "Fatigue"],
    painLevel: 3,
    notes: "Regular cycle. Mild cramps on the first two days.",
  });

  // 2nd Cycle: ~4 days ago, ongoing (endDate is null, or ends today)
  const cycle2Start = new Date(now);
  cycle2Start.setDate(now.getDate() - 4);
  
  // Let's make it ongoing for maximum interactive realism!
  logs.push({
    id: generateUUID(),
    startDate: cycle2Start.toISOString().split("T")[0],
    endDate: null, // Active/ongoing phase
    flow: "Light",
    symptoms: ["Headache", "Bloating"],
    painLevel: 2,
    notes: "Slight headache on day 1. Flow is light today.",
  });

  return logs;
}

export const StorageManager = {
  // --- Sleep Log CRUD ---
  getSleepLogs(): SleepLog[] {
    const raw = localStorage.getItem(SLEEP_LOGS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveSleepLogs(logs: SleepLog[]): void {
    localStorage.setItem(SLEEP_LOGS_KEY, JSON.stringify(logs));
  },

  addSleepLog(log: Omit<SleepLog, "id">): SleepLog {
    const logs = this.getSleepLogs();
    const newLog = { ...log, id: generateUUID() };
    logs.push(newLog);
    // Sort logs chronologically by startTime
    logs.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    this.saveSleepLogs(logs);
    return newLog;
  },

  updateSleepLog(updatedLog: SleepLog): void {
    let logs = this.getSleepLogs();
    logs = logs.map((log) => (log.id === updatedLog.id ? updatedLog : log));
    logs.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    this.saveSleepLogs(logs);
  },

  deleteSleepLog(id: string): void {
    const logs = this.getSleepLogs();
    const filtered = logs.filter((log) => log.id !== id);
    this.saveSleepLogs(filtered);
  },

  // --- Cycle Log CRUD ---
  getCycleLogs(): CycleLog[] {
    const raw = localStorage.getItem(CYCLE_LOGS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveCycleLogs(logs: CycleLog[]): void {
    localStorage.setItem(CYCLE_LOGS_KEY, JSON.stringify(logs));
  },

  addCycleLog(log: Omit<CycleLog, "id">): CycleLog {
    const logs = this.getCycleLogs();
    const newLog = { ...log, id: generateUUID() };
    logs.push(newLog);
    // Sort by startDate
    logs.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    this.saveCycleLogs(logs);
    return newLog;
  },

  updateCycleLog(updatedLog: CycleLog): void {
    let logs = this.getCycleLogs();
    logs = logs.map((log) => (log.id === updatedLog.id ? updatedLog : log));
    logs.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    this.saveCycleLogs(logs);
  },

  deleteCycleLog(id: string): void {
    const logs = this.getCycleLogs();
    const filtered = logs.filter((log) => log.id !== id);
    this.saveCycleLogs(filtered);
  },

  // --- Insights CRUD ---
  getInsights(): AppInsight[] {
    const raw = localStorage.getItem(APP_INSIGHTS_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveInsights(insights: AppInsight[]): void {
    localStorage.setItem(APP_INSIGHTS_KEY, JSON.stringify(insights));
  },

  addInsight(insight: Omit<AppInsight, "id" | "date" | "isRead">): AppInsight {
    const insights = this.getInsights();
    const newInsight: AppInsight = {
      ...insight,
      id: generateUUID(),
      date: new Date().toISOString(),
      isRead: false,
    };
    insights.unshift(newInsight); // Add most recent first
    this.saveInsights(insights);
    return newInsight;
  },

  markInsightRead(id: string): void {
    const insights = this.getInsights();
    const updated = insights.map((item) =>
      item.id === id ? { ...item, isRead: true } : item
    );
    this.saveInsights(updated);
  },

  clearInsights(): void {
    localStorage.removeItem(APP_INSIGHTS_KEY);
  },

  // --- Database System Control ---
  clearDatabase(): void {
    localStorage.removeItem(SLEEP_LOGS_KEY);
    localStorage.removeItem(CYCLE_LOGS_KEY);
    localStorage.removeItem(APP_INSIGHTS_KEY);
  },

  seedMockData(): void {
    this.clearDatabase();
    this.saveSleepLogs(generateMockSleepLogs());
    this.saveCycleLogs(generateMockCycleLogs());
  },
};
