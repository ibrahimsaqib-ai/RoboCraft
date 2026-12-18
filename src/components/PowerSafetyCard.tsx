import { AlertTriangle, BatteryCharging, Cpu, Zap } from "lucide-react";
import { LOGIC_LEVEL_LABELS } from "@/lib/project-specs";

export function PowerSafetyCard({
  inputVoltage,
  logicLevel,
  powerSource,
  safetyWarnings,
}: {
  inputVoltage: string | null;
  logicLevel: string | null;
  powerSource: string | null;
  safetyWarnings: string[];
}) {
  const specs = [
    { icon: Zap, label: "Input voltage", value: inputVoltage },
    {
      icon: Cpu,
      label: "Logic level",
      value: logicLevel ? LOGIC_LEVEL_LABELS[logicLevel] ?? logicLevel : null,
    },
    { icon: BatteryCharging, label: "Power source", value: powerSource },
  ].filter((s): s is typeof s & { value: string } => Boolean(s.value));

  if (specs.length === 0 && safetyWarnings.length === 0) {
    return null;
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
        <Zap className="h-4 w-4 text-brand-600" />
        <h2 className="text-sm font-bold text-ink">Power &amp; Safety</h2>
        <span className="ml-auto text-[11px] text-slate-500">Read before powering on</span>
      </div>

      {specs.length > 0 && (
        <dl className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {specs.map(({ icon: Icon, label, value }) => (
            <div key={label} className="px-4 py-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <Icon className="h-3.5 w-3.5" />
                {label}
              </dt>
              <dd className="mt-1 text-sm font-medium leading-snug text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {safetyWarnings.length > 0 && (
        <div className="border-t border-amber-200 bg-amber-50/70 px-4 py-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            Safety warnings
          </p>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-amber-950">
            {safetyWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
