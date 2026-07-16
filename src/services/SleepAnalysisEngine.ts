/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SleepLog } from "../types";

export interface SleepAnalysisResult {
  averageDurationHrs: number;
  averageQuality: number;
  averageEnergy: number;
  sleepDebtHrs: number;
  bedtimeStdDevMinutes: number;
  wakeTimeStdDevMinutes: number;
  streakDays: number;
  weekdayAvgDurationHrs: number;
  weekendAvgDurationHrs: number;
  weekdayAvgQuality: number;
  weekendAvgQuality: number;
  bestNight: SleepLog | null;
  worstNight: SleepLog | null;
  observations: {
    type: "positive" | "suggestion" | "observation" | "reminder";
    text: string;
    metric?: string;
  }[];
}

export const SleepAnalysisEngine = {
  analyze(logs: SleepLog[]): SleepAnalysisResult {
    const emptyResult: SleepAnalysisResult = {
      averageDurationHrs: 0,
      averageQuality: 0,
      averageEnergy: 0,
      sleepDebtHrs: 0,
      bedtimeStdDevMinutes: 0,
      wakeTimeStdDevMinutes: 0,
      streakDays: 0,
      weekdayAvgDurationHrs: 0,
      weekendAvgDurationHrs: 0,
      weekdayAvgQuality: 0,
      weekendAvgQuality: 0,
      bestNight: null,
      worstNight: null,
      observations: [],
    };

    const completedLogs = (logs || []).filter(log => log.startTime && log.endTime);
    if (completedLogs.length === 0) {
      return emptyResult;
    }

    // Sort logs chronologically
    const sortedLogs = [...completedLogs].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    const totalLogsCount = sortedLogs.length;

    // Durations
    let totalDurationMs = 0;
    let totalQuality = 0;
    let totalEnergy = 0;
    const durationsHrs = sortedLogs.map(log => {
      const hrs = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
      totalDurationMs += (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime());
      totalQuality += (log.quality || 0);
      totalEnergy += (log.energyLevel || 0);
      return hrs;
    });

    const averageDurationHrs = totalDurationMs / (1000 * 60 * 60 * totalLogsCount);
    const averageQuality = totalQuality / totalLogsCount;
    const averageEnergy = totalEnergy / totalLogsCount;

    // Bedtime & Wake time consistency
    const bedtimeMinutes: number[] = [];
    const wakeTimeMinutes: number[] = [];

    sortedLogs.forEach(log => {
      const sDate = new Date(log.startTime);
      const sMins = sDate.getHours() * 60 + sDate.getMinutes();
      // Normalize around midnight for bedtime: -240 to 480 mins (e.g. 10 PM is -120, 2 AM is 120)
      bedtimeMinutes.push(sMins > 1000 ? sMins - 1440 : sMins);

      const eDate = new Date(log.endTime);
      const eMins = eDate.getHours() * 60 + eDate.getMinutes();
      wakeTimeMinutes.push(eMins);
    });

    const getStdDev = (arr: number[]) => {
      if (arr.length < 2) return 0;
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      const variance = arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
      return Math.sqrt(variance);
    };

    const bedtimeStdDevMinutes = getStdDev(bedtimeMinutes);
    const wakeTimeStdDevMinutes = getStdDev(wakeTimeMinutes);

    // Sleep Debt (difference from 8h over last 7 nights)
    const recentLogs = sortedLogs.slice(-7);
    const targetSleepPerNightHrs = 8.0;
    let totalRecentDebt = 0;
    recentLogs.forEach(log => {
      const durationHrs = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
      totalRecentDebt += (targetSleepPerNightHrs - durationHrs);
    });
    const sleepDebtHrs = Math.max(0, totalRecentDebt);

    // Streaks (consecutive logged days within 30 hours of each other)
    let maxStreak = 0;
    let currentStreak = 0;
    let lastLogTime = 0;

    sortedLogs.forEach((log) => {
      const logTime = new Date(log.startTime).getTime();
      if (lastLogTime === 0) {
        currentStreak = 1;
      } else {
        const gapHrs = (logTime - lastLogTime) / (1000 * 60 * 60);
        if (gapHrs <= 36) {
          currentStreak++;
        } else {
          if (currentStreak > maxStreak) maxStreak = currentStreak;
          currentStreak = 1;
        }
      }
      lastLogTime = logTime;
    });
    const streakDays = Math.max(maxStreak, currentStreak);

    // Weekday vs Weekend Sleep (Weekend = Fri and Sat night sleep)
    const weekdayDurations: number[] = [];
    const weekendDurations: number[] = [];
    const weekdayQualities: number[] = [];
    const weekendQualities: number[] = [];

    sortedLogs.forEach(log => {
      const day = new Date(log.startTime).getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
      const isWeekend = day === 5 || day === 6;
      const duration = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
      if (isWeekend) {
        weekendDurations.push(duration);
        weekendQualities.push(log.quality || 0);
      } else {
        weekdayDurations.push(duration);
        weekdayQualities.push(log.quality || 0);
      }
    });

    const getAvg = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const weekdayAvgDurationHrs = getAvg(weekdayDurations);
    const weekendAvgDurationHrs = getAvg(weekendDurations);
    const weekdayAvgQuality = getAvg(weekdayQualities);
    const weekendAvgQuality = getAvg(weekendQualities);

    // Best & Worst night
    let bestNight: SleepLog | null = null;
    let worstNight: SleepLog | null = null;

    sortedLogs.forEach(log => {
      const score = (log.quality || 0) + (log.energyLevel || 0) / 5;
      if (!bestNight || score > ((bestNight.quality || 0) + (bestNight.energyLevel || 0) / 5)) {
        bestNight = log;
      }
      if (!worstNight || score < ((worstNight.quality || 0) + (worstNight.energyLevel || 0) / 5)) {
        worstNight = log;
      }
    });

    // Generate observations dynamically if enough data exists
    const observations: {
      type: "positive" | "suggestion" | "observation" | "reminder";
      text: string;
      metric?: string;
    }[] = [];

    if (totalLogsCount >= 3) {
      // 1. Bedtime Consistency Observation
      if (bedtimeStdDevMinutes < 30) {
        observations.push({
          type: "positive",
          text: `You are maintaining beautifully consistent sleep times, varying by only ${Math.round(bedtimeStdDevMinutes)} minutes this week.`,
          metric: "consistency",
        });
      } else if (bedtimeStdDevMinutes > 45) {
        observations.push({
          type: "suggestion",
          text: `Your bedtime has varied by about ${Math.round(bedtimeStdDevMinutes)} minutes this week. A steadier target window helps anchor melatonin release.`,
          metric: "consistency",
        });
      }

      // 2. High-quality correlation
      const overEightHrsLogs = sortedLogs.filter(log => {
        const dur = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
        return dur >= 8;
      });
      const underEightHrsLogs = sortedLogs.filter(log => {
        const dur = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
        return dur < 8;
      });

      if (overEightHrsLogs.length > 0 && underEightHrsLogs.length > 0) {
        const avgQOver = overEightHrsLogs.reduce((acc, curr) => acc + (curr.quality || 0), 0) / overEightHrsLogs.length;
        const avgQUnder = underEightHrsLogs.reduce((acc, curr) => acc + (curr.quality || 0), 0) / underEightHrsLogs.length;
        if (avgQOver > avgQUnder + 0.3) {
          observations.push({
            type: "observation",
            text: `Your sleep quality thrives when you give yourself more than 8 hours of rest, showing an average rating of ${avgQOver.toFixed(1)} vs ${avgQUnder.toFixed(1)} on shorter nights.`,
            metric: "duration",
          });
        }
      }

      // 3. Bedtime shift later trend
      if (totalLogsCount >= 6) {
        const recentHalf = sortedLogs.slice(-3);
        const olderHalf = sortedLogs.slice(-6, -3);
        const getAvgBedtimeMins = (half: SleepLog[]) => {
          const mins = half.map(log => {
            const date = new Date(log.startTime);
            const rawMins = date.getHours() * 60 + date.getMinutes();
            return rawMins > 1000 ? rawMins - 1440 : rawMins;
          });
          return mins.reduce((a, b) => a + b, 0) / mins.length;
        };
        const recentAvgBedtime = getAvgBedtimeMins(recentHalf);
        const olderAvgBedtime = getAvgBedtimeMins(olderHalf);
        const shiftMins = recentAvgBedtime - olderAvgBedtime;
        if (shiftMins > 20) {
          observations.push({
            type: "suggestion",
            text: `Your sleep onset has shifted about ${Math.round(shiftMins)} minutes later recently compared to earlier this month.`,
            metric: "bedtime_shift",
          });
        }
      }

      // 4. Weekday vs Weekend Sleep differences
      if (weekdayDurations.length > 0 && weekendDurations.length > 0) {
        const weekAvg = getAvg(weekdayDurations);
        const endAvg = getAvg(weekendDurations);
        const diffHrs = Math.abs(endAvg - weekAvg);
        if (diffHrs > 1.2) {
          observations.push({
            type: "observation",
            text: `Your weekend sleep duration is about ${diffHrs.toFixed(1)} hours longer than your weekdays. Gradual consistency reduces weekend social jetlag.`,
            metric: "weekend_weekday",
          });
        }
      }

      // 5. High energy bedtime correlation
      const consistentNights = sortedLogs.filter(log => {
        const sDate = new Date(log.startTime);
        const sMins = sDate.getHours() * 60 + sDate.getMinutes();
        const normMins = sMins > 1000 ? sMins - 1440 : sMins;
        const avgBedtime = bedtimeMinutes.reduce((a, b) => a + b, 0) / bedtimeMinutes.length;
        return Math.abs(normMins - avgBedtime) <= 30;
      });

      const inconsistentNights = sortedLogs.filter(log => {
        const sDate = new Date(log.startTime);
        const sMins = sDate.getHours() * 60 + sDate.getMinutes();
        const normMins = sMins > 1000 ? sMins - 1440 : sMins;
        const avgBedtime = bedtimeMinutes.reduce((a, b) => a + b, 0) / bedtimeMinutes.length;
        return Math.abs(normMins - avgBedtime) > 30;
      });

      if (consistentNights.length > 0 && inconsistentNights.length > 0) {
        const avgEnergyConst = consistentNights.reduce((acc, curr) => acc + (curr.energyLevel || 0), 0) / consistentNights.length;
        const avgEnergyInconst = inconsistentNights.reduce((acc, curr) => acc + (curr.energyLevel || 0), 0) / inconsistentNights.length;
        if (avgEnergyConst > avgEnergyInconst + 0.4) {
          observations.push({
            type: "positive",
            text: `Your highest energy mornings are strongly linked with nights you went to bed in your consistent scheduled wind-down window.`,
            metric: "energy_consistency",
          });
        }
      }
    } else {
      // Not enough logs, provide simple initial logs motivation
      observations.push({
        type: "reminder",
        text: "Log 3 or more nights to allow Lune to begin finding your bedtime consistency and personalized sleep trends.",
        metric: "initial_setup",
      });
    }

    return {
      averageDurationHrs: parseFloat(averageDurationHrs.toFixed(1)),
      averageQuality: parseFloat(averageQuality.toFixed(1)),
      averageEnergy: parseFloat(averageEnergy.toFixed(1)),
      sleepDebtHrs: parseFloat(sleepDebtHrs.toFixed(1)),
      bedtimeStdDevMinutes,
      wakeTimeStdDevMinutes,
      streakDays,
      weekdayAvgDurationHrs: parseFloat(weekdayAvgDurationHrs.toFixed(1)),
      weekendAvgDurationHrs: parseFloat(weekendAvgDurationHrs.toFixed(1)),
      weekdayAvgQuality: parseFloat(weekdayAvgQuality.toFixed(1)),
      weekendAvgQuality: parseFloat(weekendAvgQuality.toFixed(1)),
      bestNight,
      worstNight,
      observations,
    };
  },
};
