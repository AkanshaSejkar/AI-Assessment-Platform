// Displays the proctoring flag summary and a chronological event timeline
// Shown at the bottom of the results page

import { ProctoringFlags } from "@/types/proctoring";
import { Shield, Eye, EyeOff, Users, Copy, Monitor } from "lucide-react";

interface Props {
  flags: ProctoringFlags;
}

// Individual flag stat with an icon, label, and count
function FlagStat({
  icon: Icon,
  label,
  count,
}: {
  icon: React.ElementType;
  label: string;
  count: number;
}) {
  return (
    <div className={`flex items-center gap-3 p-3 rounded-xl border ${count > 0 ? "border-red-100 bg-red-50" : "border-gray-100 bg-gray-50"}`}>
      <Icon className={`w-5 h-5 ${count > 0 ? "text-red-500" : "text-gray-400"}`} />
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        {/* Show the count prominently; red if > 0 */}
        <p className={`text-sm font-semibold ${count > 0 ? "text-red-700" : "text-gray-500"}`}>
          {count}
        </p>
      </div>
    </div>
  );
}

// Colour of the overall suspicion level indicator
const SUSPICION_COLORS = {
  low: "bg-green-50 border-green-200 text-green-800",
  medium: "bg-amber-50 border-amber-200 text-amber-800",
  high: "bg-red-50 border-red-200 text-red-800",
};

export function ProctoringReport({ flags }: Props) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* Section header */}
      <div className="flex items-center gap-2 mb-5">
        <Shield className="w-5 h-5 text-gray-400" />
        <h3 className="text-lg font-semibold text-gray-900">Proctoring Report</h3>
        {/* Suspicion level badge */}
        <span
          className={`ml-auto text-xs font-semibold px-3 py-1 rounded-full border capitalize ${SUSPICION_COLORS[flags.suspicionLevel]}`}
        >
          {flags.suspicionLevel} suspicion
        </span>
      </div>

      {/* Grid of individual flag counts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <FlagStat icon={EyeOff} label="No Face Detected" count={flags.noFaceCount} />
        <FlagStat icon={Users} label="Multiple Faces" count={flags.multipleFacesCount} />
        <FlagStat icon={Monitor} label="Tab Switches" count={flags.tabSwitchCount} />
        <FlagStat icon={Eye} label="Window Blur" count={flags.windowBlurCount} />
        <FlagStat icon={Copy} label="Paste Events" count={flags.pasteCount} />
        {/* Total flags in a spanning cell */}
        <div className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50 sm:col-span-1">
          <Shield className="w-5 h-5 text-gray-500" />
          <div>
            <p className="text-xs text-gray-500">Total Flags</p>
            <p className="text-sm font-bold text-gray-800">{flags.totalFlags}</p>
          </div>
        </div>
      </div>

      {/* Zero-flags congratulatory message */}
      {flags.totalFlags === 0 && (
        <p className="mt-4 text-sm text-green-700 bg-green-50 rounded-xl px-4 py-3 border border-green-100">
          No proctoring violations detected. Clean test session.
        </p>
      )}
    </div>
  );
}
