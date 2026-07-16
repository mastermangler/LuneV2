/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SleepLog {
  id: string;
  startTime: string; // ISO 8601 timestamp string
  endTime?: string;   // ISO 8601 timestamp string
  quality?: number;   // Bounded 1 to 5
  mood?: string;      // E.g., "Refreshed", "Tired", "Restless", "Groggy", "Energetic"
  energyLevel?: number; // Bounded 1 to 5
  notes?: string;
  date?: string;
}

export interface CycleLog {
  id: string;
  startDate: string; // ISO 8601 Date string (YYYY-MM-DD or full timestamp)
  endDate: string | null; // Optional termination date
  flow: string;      // "Light" | "Medium" | "Heavy" | "Spotting"
  symptoms: string[]; // Array of physical/emotional indicators
  painLevel: number; // Bounded 1 to 5
  notes: string;
}

export interface AppInsight {
  id: string;
  date: string;      // ISO string
  title: string;
  content: string;
  category: "sleep" | "cycle" | "correlation" | "general";
  severity: "info" | "warning" | "insight";
  isRead: boolean;
}

export interface SleepStats {
  averageDurationHrs: number;
  averageQuality: number;
  averageEnergy: number;
  sleepDebtHrs: number; // Difference from ideal 8h sleep per night
  moodDistribution: Record<string, number>;
}

export interface CycleStats {
  averageLengthDays: number;
  averageFlowDays: number;
  predictedNextStart: string | null;
  commonSymptoms: { symptom: string; count: number }[];
  averagePainLevel: number;
}
