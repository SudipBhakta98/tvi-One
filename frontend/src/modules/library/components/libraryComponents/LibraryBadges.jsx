import React from "react";
import { SOURCING } from "../../utils/libraryFormat.js";

// Same pill as the finance StatusBadge: tinted background, border and a status dot.
const BADGE_STYLES = {
  [SOURCING.MULTI]: { label: "Multi Source", pill: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  [SOURCING.SINGLE]: { label: "Single Source", pill: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500" },
  [SOURCING.NONE]: { label: "No Supplier", pill: "bg-rose-50 text-rose-700 border-rose-200", dot: "bg-rose-500" },
};

export function SourcingBadge({ status }) {
  const style = BADGE_STYLES[status] || BADGE_STYLES[SOURCING.NONE];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style.pill}`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${style.dot}`} />
      {style.label}
    </span>
  );
}
