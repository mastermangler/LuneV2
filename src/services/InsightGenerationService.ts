/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SleepLog, CycleLog, AppInsight } from "../types";
import { RecommendationEngine } from "./RecommendationEngine";

export const InsightGenerationService = {
  /**
   * Evaluates the active logs and returns a list of dynamic correlation insights.
   * This operates completely client-side in a privacy-first, offline-capable manner.
   */
  generateLocalInsights(sleepLogs: SleepLog[], cycleLogs: CycleLog[]): AppInsight[] {
    const insights: AppInsight[] = [];
    const nowISO = new Date().toISOString();

    if (sleepLogs.length === 0 && cycleLogs.length === 0) {
      // Empty DB default welcome insight
      insights.push({
        id: "welcome_insight",
        date: nowISO,
        title: "Welcome to Lune",
        content: "Lune keeps all of your personal data completely private on this device. Start logging your nightly rest and cycle flows, or seed the secure workspace to see friendly, loving observations of your body's natural rhythms.",
        category: "general",
        severity: "insight",
        isRead: false,
      });
      return insights;
    }

    // Generate prioritized recommendations via our core RecommendationEngine
    const recommendations = RecommendationEngine.getRecommendations(sleepLogs, cycleLogs);

    // Map recommendation objects directly to AppInsight objects
    recommendations.forEach((rec) => {
      // Skip the default tip mock recommendations if we have real records and they are returned
      if (rec.id.startsWith("default_tip_") && (sleepLogs.length > 0 || cycleLogs.length > 0)) {
        return;
      }

      let severity: AppInsight["severity"] = "insight";
      if (rec.category === "Gentle Suggestion") {
        severity = "warning";
      } else if (rec.category === "Reminder") {
        severity = "info";
      }

      insights.push({
        id: rec.id,
        date: nowISO,
        title: rec.title,
        content: rec.content,
        category: rec.systemCategory,
        severity,
        isRead: false,
      });
    });

    return insights;
  },
};
