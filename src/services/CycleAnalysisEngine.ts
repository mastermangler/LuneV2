/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CycleLog } from "../types";

export interface CycleAnalysisResult {
  averageLengthDays: number;
  averageFlowDays: number;
  regularity: "Highly Regular" | "Regular" | "Irregular" | "Varying" | "Awaiting Data";
  longestCycle: number;
  shortestCycle: number;
  averagePainLevel: number;
  symptomFrequency: { symptom: string; count: number }[];
  flowTrend: { flow: string; count: number }[];
  predictedNextStart: string | null;
  predictedPMSStart: string | null;
  predictedPMSEnd: string | null;
  predictedOvulationStart: string | null;
  predictedOvulationEnd: string | null;
  observations: {
    type: "positive" | "suggestion" | "observation" | "reminder";
    text: string;
  }[];
}

export const CycleAnalysisEngine = {
  analyze(logs: CycleLog[]): CycleAnalysisResult {
    const defaultCycleLength = 28;
    const defaultFlowLength = 5;

    const emptyResult: CycleAnalysisResult = {
      averageLengthDays: defaultCycleLength,
      averageFlowDays: defaultFlowLength,
      regularity: "Awaiting Data",
      longestCycle: 0,
      shortestCycle: 0,
      averagePainLevel: 0,
      symptomFrequency: [],
      flowTrend: [],
      predictedNextStart: null,
      predictedPMSStart: null,
      predictedPMSEnd: null,
      predictedOvulationStart: null,
      predictedOvulationEnd: null,
      observations: [],
    };

    if (!logs || logs.length === 0) {
      return emptyResult;
    }

    // Sort logs chronologically by startDate
    const sortedLogs = [...logs].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    const totalLogs = sortedLogs.length;

    // 1. Average Period Flow Duration & Pain level
    let totalFlowDays = 0;
    let completedFlowCount = 0;
    let totalPainLevel = 0;
    const symptomsMap: Record<string, number> = {};
    const flowMap: Record<string, number> = {};

    sortedLogs.forEach((log) => {
      totalPainLevel += log.painLevel;
      flowMap[log.flow] = (flowMap[log.flow] || 0) + 1;

      if (log.endDate) {
        const flowMs = new Date(log.endDate).getTime() - new Date(log.startDate).getTime();
        const flowDays = Math.ceil(flowMs / (1000 * 60 * 60 * 24)) + 1; // inclusive
        totalFlowDays += flowDays;
        completedFlowCount++;
      }

      if (Array.isArray(log.symptoms)) {
        log.symptoms.forEach((symptom) => {
          symptomsMap[symptom] = (symptomsMap[symptom] || 0) + 1;
        });
      }
    });

    const averageFlowDays = completedFlowCount > 0 
      ? parseFloat((totalFlowDays / completedFlowCount).toFixed(1))
      : defaultFlowLength;

    const averagePainLevel = parseFloat((totalPainLevel / totalLogs).toFixed(1));

    // Map symptoms and flows to sorted arrays
    const symptomFrequency = Object.entries(symptomsMap)
      .map(([symptom, count]) => ({ symptom, count }))
      .sort((a, b) => b.count - a.count);

    const flowTrend = Object.entries(flowMap)
      .map(([flow, count]) => ({ flow, count }))
      .sort((a, b) => b.count - a.count);

    // 2. Average Cycle Length (Adaptive Engine between consecutive starts)
    let averageLengthDays = defaultCycleLength;
    const cycleDurations: number[] = [];

    if (totalLogs >= 2) {
      for (let i = 1; i < totalLogs; i++) {
        const prevStart = new Date(sortedLogs[i - 1].startDate);
        const currStart = new Date(sortedLogs[i].startDate);
        const diffMs = currStart.getTime() - prevStart.getTime();
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        
        // Filter out extreme noise (e.g. logging error gap, standard period range is 15-50 days)
        if (diffDays >= 15 && diffDays <= 50) {
          cycleDurations.push(diffDays);
        }
      }
    }

    if (cycleDurations.length > 0) {
      const sum = cycleDurations.reduce((a, b) => a + b, 0);
      averageLengthDays = parseFloat((sum / cycleDurations.length).toFixed(1));
    }

    // 3. Regularity, Longest, Shortest Cycles
    let regularity: "Highly Regular" | "Regular" | "Irregular" | "Varying" | "Awaiting Data" = "Awaiting Data";
    let longestCycle = 0;
    let shortestCycle = 0;

    if (cycleDurations.length > 0) {
      longestCycle = Math.max(...cycleDurations);
      shortestCycle = Math.min(...cycleDurations);

      if (cycleDurations.length >= 2) {
        const mean = averageLengthDays;
        const variance = cycleDurations.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / cycleDurations.length;
        const stdDev = Math.sqrt(variance);

        if (stdDev <= 1.5) regularity = "Highly Regular";
        else if (stdDev <= 3.5) regularity = "Regular";
        else if (stdDev <= 6) regularity = "Varying";
        else regularity = "Irregular";
      } else {
        regularity = "Regular"; // Single verified cycle is deemed regular by default
      }
    }

    // 4. Predict Next Start Date
    const lastLog = sortedLogs[totalLogs - 1];
    const lastStartDate = new Date(lastLog.startDate);
    const predictedDate = new Date(lastStartDate);
    predictedDate.setDate(lastStartDate.getDate() + Math.round(averageLengthDays));

    const predictedNextStart = predictedDate.toISOString().split("T")[0];

    // Predict PMS (typically 7 days leading up to next flow)
    const pmsStart = new Date(predictedDate);
    pmsStart.setDate(predictedDate.getDate() - 7);
    const pmsEnd = new Date(predictedDate);
    pmsEnd.setDate(predictedDate.getDate() - 1);

    const predictedPMSStart = pmsStart.toISOString().split("T")[0];
    const predictedPMSEnd = pmsEnd.toISOString().split("T")[0];

    // Predict Ovulation (typically 14 days before next expected flow start, with a +/- 2 day range: days 12-16)
    const ovStart = new Date(predictedDate);
    ovStart.setDate(predictedDate.getDate() - 16);
    const ovEnd = new Date(predictedDate);
    ovEnd.setDate(predictedDate.getDate() - 12);

    const predictedOvulationStart = ovStart.toISOString().split("T")[0];
    const predictedOvulationEnd = ovEnd.toISOString().split("T")[0];

    // 5. Generate Observations
    const observations: {
      type: "positive" | "suggestion" | "observation" | "reminder";
      text: string;
    }[] = [];

    if (totalLogs >= 2) {
      if (regularity === "Highly Regular" || regularity === "Regular") {
        observations.push({
          type: "positive",
          text: `Your cycle demonstrates a steady pattern, averaging ${averageLengthDays.toFixed(0)} days and displaying high rhythmic predictability.`,
        });
      } else if (regularity === "Varying" || regularity === "Irregular") {
        observations.push({
          type: "observation",
          text: `Your cycle length has varied between ${shortestCycle} and ${longestCycle} days. Shifts in stress, sleep, or routine are beautifully natural drivers.`,
        });
      }

      if (averagePainLevel >= 3.5) {
        observations.push({
          type: "suggestion",
          text: `With an average cycle pain level of ${averagePainLevel}/5, prioritizing warming treatments and restful stretching can soothe physical discomfort.`,
        });
      }

      // Check common symptoms
      if (symptomFrequency.length > 0) {
        const topSymptom = symptomFrequency[0];
        if (topSymptom.count >= 2) {
          observations.push({
            type: "observation",
            text: `"${topSymptom.symptom}" is your most frequently logged symptom, appearing in ${topSymptom.count} cycle entries.`,
          });
        }
      }
    } else {
      observations.push({
        type: "reminder",
        text: "Add another cycle entry when your next flow begins to allow Lune to calculate cycle lengths and predict upcoming phase windows.",
      });
    }

    return {
      averageLengthDays: parseFloat(averageLengthDays.toFixed(1)),
      averageFlowDays: parseFloat(averageFlowDays.toFixed(1)),
      regularity,
      longestCycle,
      shortestCycle,
      averagePainLevel,
      symptomFrequency,
      flowTrend,
      predictedNextStart,
      predictedPMSStart,
      predictedPMSEnd,
      predictedOvulationStart,
      predictedOvulationEnd,
      observations,
    };
  },
};
export type { CycleAnalysisResult as CycleAnalysisEngineResult };
