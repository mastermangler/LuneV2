/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SleepLog, CycleLog } from "../types";

export interface CorrelationResult {
  hasSufficientData: boolean;
  menstrualSleepAvgQuality: number;
  nonMenstrualSleepAvgQuality: number;
  pmsAvgEnergy: number;
  nonPmsAvgEnergy: number;
  correlations: {
    id: string;
    title: string;
    text: string;
    strength: "high" | "moderate" | "subtle";
    category: "sleep" | "cycle" | "correlation";
  }[];
}

export const WellnessCorrelationEngine = {
  analyze(sleepLogs: SleepLog[], cycleLogs: CycleLog[]): CorrelationResult {
    const emptyResult: CorrelationResult = {
      hasSufficientData: false,
      menstrualSleepAvgQuality: 0,
      nonMenstrualSleepAvgQuality: 0,
      pmsAvgEnergy: 0,
      nonPmsAvgEnergy: 0,
      correlations: [],
    };

    const completedSleep = (sleepLogs || []).filter(log => log.startTime && log.endTime);

    if (completedSleep.length < 3 || !cycleLogs || cycleLogs.length === 0) {
      return emptyResult;
    }

    const correlations: CorrelationResult["correlations"] = [];

    // Helper to check if a date string falls within a period log
    const isDuringMenstruation = (dateStr: string) => {
      const targetTime = new Date(dateStr).getTime();
      return cycleLogs.some(cycle => {
        const start = new Date(cycle.startDate).getTime();
        // If still active, count up to now
        const end = cycle.endDate ? new Date(cycle.endDate).getTime() : Date.now();
        // Include start & end day margin (expand slightly to 12 hours before/after for sleep overlapping)
        return targetTime >= (start - 12 * 60 * 60 * 1000) && targetTime <= (end + 12 * 60 * 60 * 1000);
      });
    };

    // Helper to check if a date string falls in the PMS window (7 days before any cycle start)
    const isDuringPMS = (dateStr: string) => {
      const targetTime = new Date(dateStr).getTime();
      return cycleLogs.some(cycle => {
        const start = new Date(cycle.startDate).getTime();
        const pmsStart = start - 7 * 24 * 60 * 60 * 1000;
        return targetTime >= pmsStart && targetTime < start;
      });
    };

    // 1. Group sleep logs by phase
    const menstrualSleepLogs = completedSleep.filter(log => isDuringMenstruation(log.startTime));
    const nonMenstrualSleepLogs = completedSleep.filter(log => !isDuringMenstruation(log.startTime));

    const pmsSleepLogs = completedSleep.filter(log => isDuringPMS(log.startTime));
    const nonPmsSleepLogs = completedSleep.filter(log => !isDuringPMS(log.startTime) && !isDuringMenstruation(log.startTime));

    // Calculate averages
    const getAvgQ = (arr: SleepLog[]) => arr.length > 0 ? arr.reduce((sum, item) => sum + (item.quality || 0), 0) / arr.length : 0;
    const getAvgE = (arr: SleepLog[]) => arr.length > 0 ? arr.reduce((sum, item) => sum + (item.energyLevel || 0), 0) / arr.length : 0;

    const menstrualSleepAvgQuality = getAvgQ(menstrualSleepLogs);
    const nonMenstrualSleepAvgQuality = getAvgQ(nonMenstrualSleepLogs);

    const pmsAvgEnergy = getAvgE(pmsSleepLogs);
    const nonPmsAvgEnergy = getAvgE(nonPmsSleepLogs);

    // 2. Discovering correlations if sufficient overlaps exist
    // Check Menstrual sleep quality drops
    if (menstrualSleepLogs.length >= 2 && nonMenstrualSleepLogs.length >= 2) {
      const drop = nonMenstrualSleepAvgQuality - menstrualSleepAvgQuality;
      if (drop > 0.2) {
        correlations.push({
          id: "menstrual_sleep_drop",
          title: "Cycle & Sleep Balance",
          text: `Your sleep quality drops by about ${Math.round(drop * 20)}% (averaging ${menstrualSleepAvgQuality.toFixed(1)}/5) during your period. This is completely natural as metabolic heat and hormonal changes peak.`,
          strength: drop > 0.6 ? "high" : "moderate",
          category: "correlation",
        });
      } else {
        correlations.push({
          id: "menstrual_sleep_stable",
          title: "Steady Cycle Rest",
          text: "Your sleep quality remains wonderfully stable during your cycle flow. Having strong daily bedtime routines helps shield your nervous system from shifts.",
          strength: "moderate",
          category: "correlation",
        });
      }
    }

    // Check PMS fatigue/energy drops
    if (pmsSleepLogs.length >= 2 && nonPmsSleepLogs.length >= 2) {
      const energyDrop = nonPmsAvgEnergy - pmsAvgEnergy;
      if (energyDrop > 0.3) {
        correlations.push({
          id: "pms_fatigue",
          title: "PMS Rhythm Observation",
          text: `You experience slightly lower waking energy levels during your PMS window (averaging ${pmsAvgEnergy.toFixed(1)}/5). Honoring your body with gentler schedules during this phase can work wonders.`,
          strength: energyDrop > 0.7 ? "high" : "moderate",
          category: "correlation",
        });
      }
    }

    // Check if bedtime consistency improves morning energy overall
    const sortedSleep = [...completedSleep].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    let consecutiveSteadyNights = 0;
    let highEnergyCount = 0;
    let totalSteadyChecked = 0;

    for (let i = 1; i < sortedSleep.length; i++) {
      const prevMins = new Date(sortedSleep[i-1].startTime).getHours() * 60 + new Date(sortedSleep[i-1].startTime).getMinutes();
      const currMins = new Date(sortedSleep[i].startTime).getHours() * 60 + new Date(sortedSleep[i].startTime).getMinutes();
      const prevNorm = prevMins > 1000 ? prevMins - 1440 : prevMins;
      const currNorm = currMins > 1000 ? currMins - 1440 : currMins;

      if (Math.abs(currNorm - prevNorm) <= 30) {
        totalSteadyChecked++;
        if (sortedSleep[i].energyLevel >= 4) {
          highEnergyCount++;
        }
      }
    }

    if (totalSteadyChecked >= 3 && (highEnergyCount / totalSteadyChecked) >= 0.6) {
      correlations.push({
        id: "consistency_boosts_energy",
        title: "Consistency Rewards",
        text: "You experience significantly higher waking energy and fresher focus on mornings following consistent bedtimes. This reinforces the power of stable rhythms.",
        strength: "high",
        category: "sleep",
      });
    }

    return {
      hasSufficientData: correlations.length > 0,
      menstrualSleepAvgQuality,
      nonMenstrualSleepAvgQuality,
      pmsAvgEnergy,
      nonPmsAvgEnergy,
      correlations,
    };
  },
};
