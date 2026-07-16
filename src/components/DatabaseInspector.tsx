/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { Database, Download, Upload, Check, AlertCircle, FileText, DatabaseZap, Trash2 } from "lucide-react";
import { StorageManager } from "../data/StorageManager";

interface DatabaseInspectorProps {
  sleepRaw: string;
  cycleRaw: string;
  insightsRaw: string;
  onRestoreCompleted?: () => void;
  onClearDatabase?: () => void;
}

export const DatabaseInspector: React.FC<DatabaseInspectorProps> = ({
  sleepRaw,
  cycleRaw,
  insightsRaw,
  onRestoreCompleted,
  onClearDatabase,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error" | null; message: string }>({
    type: null,
    message: "",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getLogCounts = () => {
    try {
      const sleep = JSON.parse(sleepRaw || "[]");
      const cycle = JSON.parse(cycleRaw || "[]");
      const insights = JSON.parse(insightsRaw || "[]");
      return { sleep: sleep.length, cycle: cycle.length, insights: insights.length };
    } catch {
      return { sleep: 0, cycle: 0, insights: 0 };
    }
  };

  const counts = getLogCounts();

  // Helper: Trigger Download
  const triggerDownload = (content: string, fileName: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Action: Export total JSON backup
  const handleExportJSON = () => {
    const backup = {
      lune_backup_version: "1.0",
      timestamp: new Date().toISOString(),
      sleep_logs: JSON.parse(sleepRaw || "[]"),
      cycle_logs: JSON.parse(cycleRaw || "[]"),
      insights: JSON.parse(insightsRaw || "[]"),
    };
    triggerDownload(
      JSON.stringify(backup, null, 2),
      `lune_secure_backup_${new Date().toISOString().split("T")[0]}.json`,
      "application/json"
    );
    setStatus({
      type: "success",
      message: "Your secure local backup JSON has been saved successfully.",
    });
  };

  // Action: Export Sleep Logs to CSV
  const handleExportSleepCSV = () => {
    try {
      const logs = JSON.parse(sleepRaw || "[]");
      if (logs.length === 0) {
        setStatus({ type: "error", message: "No sleep logs available to export." });
        return;
      }
      const headers = ["id", "startTime", "endTime", "quality", "mood", "energyLevel", "notes"];
      const csvContent = convertToCSV(logs, headers);
      triggerDownload(
        csvContent,
        `lune_sleep_logs_${new Date().toISOString().split("T")[0]}.csv`,
        "text/csv"
      );
      setStatus({ type: "success", message: "Sleep logs CSV exported successfully." });
    } catch {
      setStatus({ type: "error", message: "Failed to compile Sleep CSV." });
    }
  };

  // Action: Export Cycle Logs to CSV
  const handleExportCycleCSV = () => {
    try {
      const logs = JSON.parse(cycleRaw || "[]");
      if (logs.length === 0) {
        setStatus({ type: "error", message: "No cycle logs available to export." });
        return;
      }
      const headers = ["id", "startDate", "endDate", "flow", "painLevel", "symptoms", "notes"];
      const csvContent = convertToCSV(logs, headers);
      triggerDownload(
        csvContent,
        `lune_cycle_logs_${new Date().toISOString().split("T")[0]}.csv`,
        "text/csv"
      );
      setStatus({ type: "success", message: "Cycle logs CSV exported successfully." });
    } catch {
      setStatus({ type: "error", message: "Failed to compile Cycle CSV." });
    }
  };

  // CSV Generator Helper
  const convertToCSV = (data: any[], headers: string[]) => {
    const rows = data.map((item) =>
      headers
        .map((header) => {
          let val = item[header];
          if (Array.isArray(val)) {
            val = val.join("; ");
          }
          if (typeof val === "string") {
            val = val.replace(/"/g, '""');
          }
          return `"${val ?? ""}"`;
        })
        .join(",")
    );
    return [headers.join(","), ...rows].join("\n");
  };

  // Backup Parsing & Restoring Handler
  const handleRestoreFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text);

        // Basic verification checks
        const hasSleep = Array.isArray(parsed.sleep_logs);
        const hasCycle = Array.isArray(parsed.cycle_logs);

        if (!hasSleep && !hasCycle) {
          setStatus({
            type: "error",
            message: "Invalid format. The backup file does not contain recognized sleep or cycle logs.",
          });
          return;
        }

        // Write directly to local storage using StorageManager
        if (hasSleep) {
          localStorage.setItem("lune_sleep_logs", JSON.stringify(parsed.sleep_logs));
        }
        if (hasCycle) {
          localStorage.setItem("lune_cycle_logs", JSON.stringify(parsed.cycle_logs));
        }
        if (parsed.insights) {
          localStorage.setItem("lune_insights", JSON.stringify(parsed.insights));
        }

        setStatus({
          type: "success",
          message: `Successfully restored ${parsed.sleep_logs?.length || 0} sleep nights and ${parsed.cycle_logs?.length || 0} periods.`,
        });

        // Callback parent to reload databases
        if (onRestoreCompleted) {
          onRestoreCompleted();
        }
      } catch (err) {
        setStatus({
          type: "error",
          message: "Failed to parse backup. Please make sure the file is a valid JSON backup.",
        });
      }
    };
    reader.readAsText(file);
  };

  // Uploader Drop Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleRestoreFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleRestoreFile(e.target.files[0]);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="glass-panel rounded-2xl border border-white/5 p-6 shadow-2xl relative overflow-hidden animate-fade-in space-y-6">
      {/* Background Flare Accent */}
      <div className="absolute -bottom-16 -right-16 w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400">
            <Database className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-white tracking-tight">
              Your Secure Local Vault
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed max-w-xl font-sans">
              Lune keeps 100% of your private data on this device. Your entries never leave your browser. You can export, back up, or restore your records below at any time.
            </p>
          </div>
        </div>
      </div>

      {/* Vault Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider">Sleep Logs</span>
            <span className="text-lg font-bold text-indigo-300 font-display">{counts.sleep} entries</span>
          </div>
          <FileText className="w-5 h-5 text-indigo-500/30" />
        </div>
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider">Period Logs</span>
            <span className="text-lg font-bold text-pink-300 font-display">{counts.cycle} periods</span>
          </div>
          <FileText className="w-5 h-5 text-pink-500/30" />
        </div>
        <div className="bg-slate-900/40 border border-white/5 p-4 rounded-xl flex items-center justify-between">
          <div>
            <span className="block text-[10px] font-mono text-gray-500 uppercase tracking-wider">Storage State</span>
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1 font-mono">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              100% OFFLINE
            </span>
          </div>
          <DatabaseZap className="w-5 h-5 text-emerald-500/30" />
        </div>
      </div>

      {/* Operation Panels Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        
        {/* Export Data Panel */}
        <div className="bg-white/5 border border-white/5 p-5 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-400" />
              Export & Backup Data
            </h4>
            <p className="text-xs text-gray-400 leading-relaxed font-sans">
              Save your local database records as files. CSV files are ready for Excel or spreadsheets, while JSON serves as a compatible backup.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={handleExportJSON}
              className="w-full py-3 bg-indigo-950/40 hover:bg-indigo-900/40 text-indigo-200 border border-indigo-500/20 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer min-h-[44px]"
            >
              Export as JSON Backup
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleExportSleepCSV}
                className="py-3 bg-slate-900 hover:bg-slate-800 text-gray-300 border border-white/5 rounded-xl text-xs font-medium transition-all cursor-pointer min-h-[44px]"
              >
                Sleep CSV
              </button>
              <button
                onClick={handleExportCycleCSV}
                className="py-3 bg-slate-900 hover:bg-slate-800 text-gray-300 border border-white/5 rounded-xl text-xs font-medium transition-all cursor-pointer min-h-[44px]"
              >
                Cycle CSV
              </button>
            </div>
          </div>
        </div>

        {/* Restore Data / File Drop Panel */}
        <div 
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center text-center transition-all ${
            dragActive 
              ? "bg-indigo-500/10 border-indigo-500 text-white" 
              : "bg-white/5 border-white/10 hover:border-white/20 text-gray-400"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <Upload className={`w-8 h-8 mb-2.5 transition-transform ${dragActive ? "translate-y-[-4px] text-indigo-400" : "text-gray-500"}`} />
          <h4 className="text-sm font-semibold text-white">Restore Backup File</h4>
          <p className="text-[11px] text-gray-400 max-w-xs mt-1 leading-relaxed font-sans">
            Drag and drop your previous <strong>.json</strong> backup file here, or click to choose from folder.
          </p>
          <button
            type="button"
            onClick={handleButtonClick}
            className="mt-3 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-white/10 hover:border-indigo-500/30 text-gray-300 text-xs font-semibold rounded-lg transition-all cursor-pointer min-h-[44px]"
          >
            Choose File
          </button>
        </div>
      </div>

      {/* Status Indicators & Notification */}
      {status.type && (
        <div className={`p-4 rounded-xl flex items-start gap-3 border font-sans text-xs ${
          status.type === "success" 
            ? "bg-emerald-950/20 border-emerald-900/30 text-emerald-200" 
            : "bg-red-950/20 border-red-900/30 text-red-200"
        }`}>
          {status.type === "success" ? (
            <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          )}
          <p className="leading-relaxed">{status.message}</p>
        </div>
      )}

      {/* Danger Zone */}
      <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-xs font-bold text-red-400 uppercase tracking-wider font-mono">Wipe Database</h4>
          <p className="text-[11px] text-gray-400 font-sans">Irreversibly delete all sleep and cycle records stored locally on this browser.</p>
        </div>
        {onClearDatabase && (
          <button
            onClick={() => {
              if (window.confirm("Are you absolutely sure you want to delete all entries? This action is local and cannot be undone.")) {
                onClearDatabase();
                setStatus({ type: "success", message: "All local data has been completely wiped from your browser." });
              }
            }}
            className="px-4 py-2.5 bg-red-950/20 hover:bg-red-950/40 text-red-400 border border-red-900/30 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:border-red-500/50 transition-all cursor-pointer min-h-[44px]"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete All Data
          </button>
        )}
      </div>
    </div>
  );
};
