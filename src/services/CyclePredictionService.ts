/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CycleLog, CycleStats } from "../types";

export const CyclePredictionService = {
  calculateStats(logs: CycleLog[]): CycleStats {
    const defaultCycleLength = 28;
    const defaultFlowLength = 5;

    if (logs.length === 0) {
      return {
        averageLengthDays: defaultCycleLength,
        averageFlowDays: defaultFlowLength,
        predictedNextStart: null,
        commonSymptoms: [],
        averagePainLevel: 0,
      };
    }

    // Sort logs chronologically by startDate
    const sortedLogs = [...logs].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

    // 1. Calculate Average Flow Days
    let totalFlowDays = 0;
    let completedFlowCount = 0;
    let totalPainLevel = 0;
    const symptomsMap: Record<string, number> = {};

    sortedLogs.forEach((log) => {
      totalPainLevel += log.painLevel;
      
      if (log.endDate) {
        const flowMs = new Date(log.endDate).getTime() - new Date(log.startDate).getTime();
        const flowDays = Math.ceil(flowMs / (1000 * 60 * 60 * 24)) + 1; // inclusive of start & end
        totalFlowDays += flowDays;
        completedFlowCount++;
      }

      log.symptoms.forEach((symptom) => {
        symptomsMap[symptom] = (symptomsMap[symptom] || 0) + 1;
      });
    });

    const averageFlowDays = completedFlowCount > 0 
      ? Math.round((totalFlowDays / completedFlowCount) * 10) / 10 
      : defaultFlowLength;

    const averagePainLevel = totalPainLevel / sortedLogs.length;

    // Sort symptoms by frequency
    const commonSymptoms = Object.entries(symptomsMap)
      .map(([symptom, count]) => ({ symptom, count }))
      .sort((a, b) => b.count - a.count);

    // 2. Calculate Average Cycle Length (Adaptive Engine)
    // Cycle length is the distance in days between consecutive start dates
    let averageLengthDays = defaultCycleLength;
    let cycleDurations: number[] = [];

    if (sortedLogs.length >= 2) {
      for (let i = 1; i < sortedLogs.length; i++) {
        const prevStart = new Date(sortedLogs[i - 1].startDate);
        const currStart = new Date(sortedLogs[i].startDate);
        const diffMs = currStart.getTime() - prevStart.getTime();
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        // Sanity check: cycle length should typically be between 15 and 45 days
        if (diffDays >= 15 && diffDays <= 45) {
          cycleDurations.push(diffDays);
        }
      }
    }

    if (cycleDurations.length > 0) {
      const sum = cycleDurations.reduce((a, b) => a + b, 0);
      averageLengthDays = Math.round((sum / cycleDurations.length) * 10) / 10;
    }

    // 3. Predict Next Start Date
    const lastLog = sortedLogs[sortedLogs.length - 1];
    const lastStartDate = new Date(lastLog.startDate);
    const predictedDate = new Date(lastStartDate);
    predictedDate.setDate(lastStartDate.getDate() + Math.round(averageLengthDays));

    return {
      averageLengthDays,
      averageFlowDays,
      predictedNextStart: predictedDate.toISOString().split("T")[0],
      commonSymptoms,
      averagePainLevel: Math.round(averagePainLevel * 10) / 10,
    };
  },

  // Calculate standard deviation of cycle lengths
  calculateStandardDeviation(logs: CycleLog[]): number {
    if (logs.length < 3) return 0.0; // Need at least 3 logs to have 2 cycles and get standard deviation of duration
    
    const sortedLogs = [...logs].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    const cycleDurations: number[] = [];

    for (let i = 1; i < sortedLogs.length; i++) {
      const prevStart = new Date(sortedLogs[i - 1].startDate);
      const currStart = new Date(sortedLogs[i].startDate);
      const diffMs = currStart.getTime() - prevStart.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays >= 15 && diffDays <= 45) {
        cycleDurations.push(diffDays);
      }
    }

    if (cycleDurations.length < 2) return 0.0;

    const mean = cycleDurations.reduce((a, b) => a + b, 0) / cycleDurations.length;
    const variance = cycleDurations.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / cycleDurations.length;
    return parseFloat(Math.sqrt(variance).toFixed(1));
  },
};
