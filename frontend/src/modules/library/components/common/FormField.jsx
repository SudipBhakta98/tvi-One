import React from "react";

// Input styling shared by every library form (same as the finance dialogs).
export const INPUT_CLASS =
  "w-full rounded-lg border border-slate-300 px-4 py-3 text-base font-semibold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function FormField({ label, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-sm font-black text-slate-800 mb-2">{label}</span>
      {children}
    </label>
  );
}
