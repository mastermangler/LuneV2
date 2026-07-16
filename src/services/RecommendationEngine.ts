/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SleepLog, CycleLog } from "../types";
import { SleepAnalysisEngine } from "./SleepAnalysisEngine";
import { CycleAnalysisEngine } from "./CycleAnalysisEngine";
import { WellnessCorrelationEngine } from "./WellnessCorrelationEngine";

export interface Recommendation {
  id: string;
  title: string;
  content: string;
  category: "Positive Progress" | "Gentle Suggestion" | "Observation" | "Reminder";
  systemCategory: "sleep" | "cycle" | "correlation" | "general";
  importance: number; // For sorting
}

export const RecommendationEngine = {
  getRecommendations(sleepLogs: SleepLog[], cycleLogs: CycleLog[]): Recommendation[] {
    const list: Recommendation[] = [];

    // 1. Gather Sleep Engine observations
    const sleepResult = SleepAnalysisEngine.analyze(sleepLogs);
    sleepResult.observations.forEach((obs, index) => {
      let mappedCategory: Recommendation["category"] = "Observation";
      let importance = 2; // Default for Observation

      if (obs.type === "positive") {
        mappedCategory = "Positive Progress";
        importance = 4;
      } else if (obs.type === "suggestion") {
        mappedCategory = "Gentle Suggestion";
        importance = 3;
      } else if (obs.type === "reminder") {
        mappedCategory = "Reminder";
        importance = 1;
      }

      list.push({
        id: `sleep_rec_${index}_${Date.now()}`,
        title: obs.metric === "consistency" ? "Bedtime Harmony" : "Sleep Observation",
        content: obs.text,
        category: mappedCategory,
        systemCategory: "sleep",
        importance,
      });
    });

    // 2. Gather Cycle Engine observations
    const cycleResult = CycleAnalysisEngine.analyze(cycleLogs);
    cycleResult.observations.forEach((obs, index) => {
      let mappedCategory: Recommendation["category"] = "Observation";
      let importance = 2;

      if (obs.type === "positive") {
        mappedCategory = "Positive Progress";
        importance = 4;
      } else if (obs.type === "suggestion") {
        mappedCategory = "Gentle Suggestion";
        importance = 3;
      } else if (obs.type === "reminder") {
        mappedCategory = "Reminder";
        importance = 1;
      }

      list.push({
        id: `cycle_rec_${index}_${Date.now()}`,
        title: "Cycle Alignment",
        content: obs.text,
        category: mappedCategory,
        systemCategory: "cycle",
        importance,
      });
    });

    // 3. Gather Wellness Correlation Engine findings
    const correlationResult = WellnessCorrelationEngine.analyze(sleepLogs, cycleLogs);
    correlationResult.correlations.forEach((corr, index) => {
      let mappedCategory: Recommendation["category"] = "Observation";
      let importance = 2;

      if (corr.id === "consistency_boosts_energy" || corr.id === "menstrual_sleep_stable") {
        mappedCategory = "Positive Progress";
        importance = 4;
      } else if (corr.id === "pms_fatigue" || corr.id === "menstrual_sleep_drop") {
        mappedCategory = "Gentle Suggestion";
        importance = 3;
      }

      list.push({
        id: `corr_rec_${index}_${Date.now()}`,
        title: corr.title,
        content: corr.text,
        category: mappedCategory,
        systemCategory: "correlation",
        importance,
      });
    });

    // 4. Fallback default tips if there is no data
    if (list.length === 0) {
      list.push({
        id: "default_tip_1",
        title: "Welcome to Lune",
        content: "Lune operates on absolute privacy. Log your nightly sleep and cycle flow to unlock personalized, data-driven wellness suggestions.",
        category: "Positive Progress",
        systemCategory: "general",
        importance: 4,
      });
      list.push({
        id: "default_tip_2",
        title: "Establishing Gentle Routines",
        content: "Going to bed and waking up within a similar window trains your brain's clock to release natural melatonin, leading to deeper rest.",
        category: "Observation",
        systemCategory: "sleep",
        importance: 2,
      });
    }

    // Sort by importance descending so Positive Progress (4) is first, Gentle Suggestion (3) next, etc.
    return list.sort((a, b) => b.importance - a.importance);
  },
};
