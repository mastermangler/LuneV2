/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SleepLog, SleepStats } from "../types";

export const SleepAnalyticsService = {
  calculateStats(logs: SleepLog[]): SleepStats {
    const completedLogs = logs.filter(log => log.startTime && log.endTime);
    if (completedLogs.length === 0) {
      return {
        averageDurationHrs: 0,
        averageQuality: 0,
        averageEnergy: 0,
        sleepDebtHrs: 0,
        moodDistribution: {},
      };
    }

    let totalDurationMs = 0;
    let totalQuality = 0;
    let totalEnergy = 0;
    const moodDistribution: Record<string, number> = {};

    completedLogs.forEach((log) => {
      const durationMs = new Date(log.endTime!).getTime() - new Date(log.startTime).getTime();
      totalDurationMs += durationMs;
      totalQuality += log.quality || 0;
      totalEnergy += log.energyLevel || 0;

      if (log.mood) {
        moodDistribution[log.mood] = (moodDistribution[log.mood] || 0) + 1;
      }
    });

    const averageDurationHrs = totalDurationMs / (1000 * 60 * 60 * completedLogs.length);
    const averageQuality = totalQuality / completedLogs.length;
    const averageEnergy = totalEnergy / completedLogs.length;

    // Calculate sleep debt accumulated in the last 7 logs (or less if fewer logs exist)
    const recentLogs = completedLogs.slice(-7);
    const targetSleepPerNightHrs = 8.0;
    let recentSleepDebt = 0;

    recentLogs.forEach((log) => {
      const durationHrs = (new Date(log.endTime!).getTime() - new Date(log.startTime).getTime()) / (1000 * 60 * 60);
      const debt = targetSleepPerNightHrs - durationHrs;
      // Debt can be positive (not enough sleep) or negative (caught up on sleep, reducing debt)
      recentSleepDebt += debt;
    });

    // Bounded at 0 so we don't have negative debt (surplus is displayed as 0 debt)
    const sleepDebtHrs = Math.max(0, parseFloat(recentSleepDebt.toFixed(1)));

    return {
      averageDurationHrs: parseFloat(averageDurationHrs.toFixed(1)),
      averageQuality: parseFloat(averageQuality.toFixed(1)),
      averageEnergy: parseFloat(averageEnergy.toFixed(1)),
      sleepDebtHrs,
      moodDistribution,
    };
  },

  calculateDurationHrs(log: SleepLog): number {
    if (!log.startTime || !log.endTime) return 0;
    const diffMs = new Date(log.endTime).getTime() - new Date(log.startTime).getTime();
    return parseFloat((diffMs / (1000 * 60 * 60)).toFixed(1));
  },
};
