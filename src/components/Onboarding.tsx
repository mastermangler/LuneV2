/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Moon, Bed, Droplets, ShieldCheck, ArrowRight, Sparkles, X, ChevronRight } from "lucide-react";

interface OnboardingProps {
  onComplete: () => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      id: "welcome",
      icon: (
        <div className="relative flex items-center justify-center">
          <div className="absolute w-24 h-24 bg-indigo-500/10 rounded-full blur-xl animate-pulse" />
          <div className="w-16 h-16 rounded-2xl bg-indigo-950/50 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Moon className="w-8 h-8 text-indigo-300 animate-spin-slow" />
          </div>
        </div>
      ),
      title: "Welcome to Lune",
      tagline: "Your Celestial Sanctuary",
      description: "Step into a private, beautifully aligned environment to observe your natural body rhythms. Connect with your cycles, optimize your sleep, and foster deeper self-awareness.",
    },
    {
      id: "sleep",
      icon: (
        <div className="relative flex items-center justify-center">
          <div className="absolute w-24 h-24 bg-purple-500/10 rounded-full blur-xl animate-pulse" />
          <div className="w-16 h-16 rounded-2xl bg-purple-950/50 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Bed className="w-8 h-8 text-purple-300" />
          </div>
        </div>
      ),
      title: "Mindful Sleep Tracking",
      tagline: "Unlock Deep Vitality",
      description: "Log your sleep duration, energy level, and bedtime moods. Lune's advanced offline analysis charts sleep hygiene consistency and helps you adjust your biological rest cycle.",
    },
    {
      id: "cycle",
      icon: (
        <div className="relative flex items-center justify-center">
          <div className="absolute w-24 h-24 bg-pink-500/10 rounded-full blur-xl animate-pulse" />
          <div className="w-16 h-16 rounded-2xl bg-pink-950/50 border border-pink-500/30 flex items-center justify-center text-pink-400">
            <Droplets className="w-8 h-8 text-pink-300" />
          </div>
        </div>
      ),
      title: "Cycle & Phase Predictions",
      tagline: "Honoring Dynamic Flow",
      description: "Confidentially log period dates, flow intensity, pain, and physical symptoms. Predict your future cycle starts, fertile windows, and understand how your body transforms over time.",
    },
    {
      id: "privacy",
      icon: (
        <div className="relative flex items-center justify-center">
          <div className="absolute w-24 h-24 bg-emerald-500/10 rounded-full blur-xl animate-pulse" />
          <div className="w-16 h-16 rounded-2xl bg-emerald-950/50 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-8 h-8 text-emerald-300" />
          </div>
        </div>
      ),
      title: "Your Data Stays on Device",
      tagline: "Absolute, Pure Privacy",
      description: "Lune requires no accounts, no server tracking, and no internet to operate. Every log, symptom, and insight is safely preserved inside your device's sandbox environment.",
    },
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-4">
      {/* Background stars / celestial glows */}
      <div className="absolute top-1/4 left-1/4 w-[300px] h-[300px] rounded-full bg-indigo-500/5 blur-[80px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] rounded-full bg-pink-500/5 blur-[80px] pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/60 border border-white/10 rounded-3xl p-8 relative overflow-hidden shadow-2xl flex flex-col justify-between min-h-[500px]">
        {/* Skip button on top */}
        <div className="flex justify-between items-center mb-6">
          <span className="text-[10px] font-mono tracking-widest text-indigo-400 uppercase">
            {currentStep + 1} of {steps.length} • LUNE
          </span>
          {currentStep < steps.length - 1 && (
            <button
              onClick={onComplete}
              className="text-xs text-gray-400 hover:text-white transition-all flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-white/5 cursor-pointer min-h-[44px]"
            >
              Skip
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Dynamic content cards with AnimatePresence */}
        <div className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="space-y-6 text-center"
            >
              <div className="flex justify-center mb-2">
                {steps[currentStep].icon}
              </div>

              <div className="space-y-2">
                <span className="text-xs font-mono font-semibold tracking-wider text-indigo-400 block">
                  {steps[currentStep].tagline}
                </span>
                <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
                  {steps[currentStep].title}
                </h2>
              </div>

              <p className="text-sm text-gray-400 leading-relaxed max-w-sm mx-auto">
                {steps[currentStep].description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer controls */}
        <div className="mt-8 space-y-6">
          {/* Step dots */}
          <div className="flex justify-center gap-1">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStep(idx)}
                className="p-2 cursor-pointer flex items-center justify-center min-h-[32px] min-w-[32px]"
                aria-label={`Go to step ${idx + 1}`}
                aria-pressed={currentStep === idx}
              >
                <span className={`h-1.5 rounded-full transition-all ${
                  currentStep === idx ? "w-6 bg-moonlight-indigo" : "w-1.5 bg-white/20"
                }`} />
              </button>
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {currentStep > 0 ? (
              <button
                onClick={handleBack}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs font-semibold rounded-xl border border-white/5 transition-all cursor-pointer min-h-[44px]"
              >
                Back
              </button>
            ) : null}

            <button
              onClick={handleNext}
              className="flex-1 py-3 bg-gradient-to-r from-moonlight-indigo to-moonlight-amethyst hover:opacity-90 text-white text-xs font-semibold rounded-xl shadow-lg hover:shadow-moonlight-indigo/15 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[44px]"
            >
              {currentStep === steps.length - 1 ? (
                <>
                  Enter Lune
                  <Sparkles className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
