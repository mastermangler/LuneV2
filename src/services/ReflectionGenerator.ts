/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SleepLog, CycleLog } from "../types";

export interface ReflectionResult {
  title: string;
  content: string;
  badge?: string;
}

export const ReflectionGenerator = {
  generate(sleepLogs: SleepLog[], cycleLogs: CycleLog[]): ReflectionResult {
    const completedSleep = (sleepLogs || []).filter(log => log.startTime && log.endTime);
    // Default fallback if no completed logs are present
    if (completedSleep.length === 0) {
      return {
        title: "Your Morning Reflection",
        content: "Lune is preparing your restful sanctuary. Once you log your first sleep, a warm reflection on your body's morning energy and schedule alignment will unfold right here.",
        badge: "Sanctuary",
      };
    }

    const sortedSleep = [...completedSleep].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    const lastSleep = sortedSleep[sortedSleep.length - 1];
    
    // Calculate last night duration
    const lastDurationHrs = (new Date(lastSleep.endTime).getTime() - new Date(lastSleep.startTime).getTime()) / (1000 * 60 * 60);

    // Check if currently on period (active cycle)
    const activeCycle = cycleLogs.find(cycle => cycle.endDate === null);

    // 1. Check if sleeping steady during cycle flow
    if (activeCycle && sortedSleep.length >= 2) {
      const lastFewSleeps = sortedSleep.slice(-3);
      const avgQuality = lastFewSleeps.reduce((sum, s) => sum + s.quality, 0) / lastFewSleeps.length;
      if (avgQuality >= 3.8) {
        return {
          title: "Your Daily Connection",
          content: "Your sleep has remained beautifully stable despite your current cycle flow phase. That is a wonderful sign that your gentle night routines and comforting habits are shielding your body's nervous system.",
          badge: "Cycle Balance",
        };
      }
    }

    // 2. Check bedtime consistency streak
    if (sortedSleep.length >= 4) {
      const recentSleeps = sortedSleep.slice(-4);
      const bedtimes: number[] = [];
      recentSleeps.forEach(log => {
        const date = new Date(log.startTime);
        const mins = date.getHours() * 60 + date.getMinutes();
        bedtimes.push(mins > 1000 ? mins - 1440 : mins);
      });
      const avgBedtime = bedtimes.reduce((sum, b) => sum + b, 0) / bedtimes.length;
      const variance = bedtimes.reduce((sum, b) => sum + Math.pow(b - avgBedtime, 2), 0) / bedtimes.length;
      const stdDev = Math.sqrt(variance);

      if (stdDev <= 25) {
        return {
          title: "A Harmonious Streak",
          content: "You maintained a beautifully consistent bedtime this week and your overall sleep quality has gradually improved. Small, comforting routines like these often lead to deeper, more restorative recovery cycles.",
          badge: "Consistency",
        };
      }
    }

    // 3. Late bedtime check
    if (sortedSleep.length >= 2) {
      const priorSleeps = sortedSleep.slice(0, -1);
      const priorBedtimes: number[] = [];
      priorSleeps.forEach(log => {
        const date = new Date(log.startTime);
        const mins = date.getHours() * 60 + date.getMinutes();
        priorBedtimes.push(mins > 1000 ? mins - 1440 : mins);
      });
      const avgPriorBedtime = priorBedtimes.reduce((sum, b) => sum + b, 0) / priorBedtimes.length;
      
      const lastDate = new Date(lastSleep.startTime);
      const lastMins = lastDate.getHours() * 60 + lastDate.getMinutes();
      const lastNormMins = lastMins > 1000 ? lastMins - 1440 : lastMins;

      const diffLater = lastNormMins - avgPriorBedtime;

      if (diffLater > 40 && lastDurationHrs >= 7.0) {
        return {
          title: "A Late Night Note",
          content: "You slept long enough last night, but your bedtime was slightly later than usual. Returning to your standard cozy wind-down schedule tonight will help prime your body to wake up feeling even more refreshed.",
          badge: "Schedule Shift",
        };
      }
    }

    // 4. Short rest check
    if (lastDurationHrs < 6.8) {
      return {
        title: "Winding Down Comfort",
        content: `You slept a little less than usual last night (${lastDurationHrs.toFixed(1)} hours). Short sleep windows can leave your focus feeling slightly soft or tender today. Small improvements like keeping your bedtime early can offset this. Tonight, treat your mind to an offline wind-down 30 minutes earlier, and let your body drift off gently.`,
        badge: "Supportive Rest",
      };
    }

    // 5. Perfect peaceful night fallback
    if (lastDurationHrs >= 7.5 && lastSleep.quality >= 4) {
      return {
        title: "Peaceful Sleep Alignment",
        content: `Last night was beautifully calm. You gave your body ${lastDurationHrs.toFixed(1)} hours of rest and maintained a serene bedtime rhythm. Your deep delta recovery was optimal, and your stable waking energy score reflects that. Try protecting this exact schedule tonight—giving your body consistency is the ultimate act of daily kindness.`,
        badge: "Optimal Rest",
      };
    }

    // 6. Generic high-quality supportive fallback
    return {
      title: "Your Body's Rhythms",
      content: `You rested for ${lastDurationHrs.toFixed(1)} hours last night. Every day is a fresh opportunity to connect with your natural cycles. Tonight, focus on simple, relaxing rituals—like dimming screens or deep belly breaths—to guide your physical energy into comfortable harmony.`,
      badge: "Gentle Alignment",
    };
  },
};
