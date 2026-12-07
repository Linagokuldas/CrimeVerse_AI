import React from "react";
import { AlertTriangle, Building2, Calendar, FolderOpen, Layers, MapPin } from "lucide-react";

const STATUS_BADGE = (status) => {
    const s = (status || "").toLowerCase();
    if (s.includes("closed")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (s.includes("escalated") || s.includes("pending")) return "bg-amber-50 text-amber-800 border-amber-200";
    if (s.includes("under investigation") || s.includes("chargesheet")) return "bg-blue-50 text-blue-700 border-blue-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
};

export default function RegionIntelligencePanel({
    selectedRegion,
    selectedRegionFirs = [],
    unmappedCount = 0,
    dateRange,
    onSelectFIR,
}) {
    if (!selectedRegion) {
        return (
            <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col items-center justify-center text-center h-full min-h-[420px]">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-3">
                    <MapPin size={20} />
                </div>
                <h3 className="text-sm font-bold text-slate-800">Region Intelligence Panel</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                    Click any State boundary, District boundary, Region cluster, or FIR incident marker on the map to inspect its live database intelligence dossier.
                </p>
            </div>
        );
    }

    const categories = Object.entries(selectedRegion.categories || {}).sort((a, b) => b[1] - a[1]);
    const invStatuses = Object.entries(selectedRegion.investigation_statuses || {}).sort((a, b) => b[1] - a[1]);
    const stations = selectedRegion.stations || [];
    const totalFirs = selectedRegion.fir_count ?? selectedRegionFirs.length;
    const caseCount = selectedRegion.case_count ?? 0;

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col gap-3.5 h-full">
            {/* Header */}
            <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
                <div>
                    <div className="flex items-center gap-1.5">
                        <MapPin size={15} className="text-blue-600 shrink-0" />
                        <h3 className="text-sm font-bold text-slate-900 leading-snug">
                            {selectedRegion.region_name}
                        </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                            <Layers size={11} />
                            <span>{selectedRegion.precision || "Resolved Jurisdiction"}</span>
                        </span>
                        {(dateRange?.start || dateRange?.end) && (
                            <span className="inline-flex items-center gap-1">
                                <Calendar size={11} />
                                <span>{dateRange.start || "All"} → {dateRange.end || "Latest"}</span>
                            </span>
                        )}
                    </div>
                </div>
                {selectedRegion.density_tier && (
                    <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 border ${
                            selectedRegion.density_tier === "high"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : selectedRegion.density_tier === "medium"
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                    >
                        {selectedRegion.density_tier} density
                    </span>
                )}
            </div>

            {/* Key Counts */}
            <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10.5px] font-semibold text-slate-500">Total FIR Incidents</div>
                    <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totalFirs}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10.5px] font-semibold text-slate-500">Associated Cases</div>
                    <div className="text-xl font-extrabold text-blue-700 mt-0.5">
                        {caseCount > 0 ? caseCount : <span className="text-xs font-semibold text-slate-500">No associated case</span>}
                    </div>
                </div>
            </div>

            {unmappedCount > 0 && (
                <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center gap-2">
                    <AlertTriangle size={13} className="shrink-0" />
                    <span>{unmappedCount} unmapped FIR record(s) exist in current query (listed below map).</span>
                </div>
            )}

            {/* Category & Status Breakdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80">
                    <div className="font-bold text-slate-700 mb-1.5">Crime Categories</div>
                    {categories.length === 0 ? (
                        <div className="text-slate-400">No category data</div>
                    ) : (
                        <div className="space-y-1">
                            {categories.map(([cat, cnt]) => (
                                <div key={cat} className="flex items-center justify-between gap-2">
                                    <span className="text-slate-600 truncate">{cat}</span>
                                    <span className="font-bold text-slate-900">{cnt}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80">
                    <div className="font-bold text-slate-700 mb-1.5">Investigation Status</div>
                    {invStatuses.length === 0 ? (
                        <div className="text-slate-400">No status data</div>
                    ) : (
                        <div className="space-y-1">
                            {invStatuses.map(([st, cnt]) => (
                                <div key={st} className="flex items-center justify-between gap-2">
                                    <span className="text-slate-600 truncate">{st}</span>
                                    <span className="font-bold text-slate-900">{cnt}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Police Stations Involved */}
            <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 mb-1.5">
                    <Building2 size={12} className="text-blue-600" />
                    <span>Police Stations Involved ({stations.length})</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {stations.length === 0 ? (
                        <span className="text-[11px] text-slate-400">None recorded</span>
                    ) : (
                        stations.map((st) => (
                            <span
                                key={st}
                                className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10.5px] font-medium text-slate-700"
                            >
                                {st}
                            </span>
                        ))
                    )}
                </div>
            </div>

            {/* Database-Backed Clickable FIR Table */}
            <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-1.5">
                    <span className="flex items-center gap-1.5">
                        <FolderOpen size={12} className="text-blue-600" />
                        <span>FIR Records ({selectedRegionFirs.length})</span>
                    </span>
                </div>
                <div className="border border-slate-200 rounded-xl overflow-auto max-h-60">
                    {selectedRegionFirs.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400">No matching FIR records in this region.</div>
                    ) : (
                        <table className="w-full text-left text-[11px] border-collapse">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0">
                                <tr>
                                    <th className="p-2 font-semibold">FIR Number</th>
                                    <th className="p-2 font-semibold">Category</th>
                                    <th className="p-2 font-semibold">Date</th>
                                    <th className="p-2 font-semibold">Police Station</th>
                                    <th className="p-2 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {selectedRegionFirs.map((f) => (
                                    <tr key={f.fir_id} className="hover:bg-blue-50/40 transition-colors">
                                        <td className="p-2 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => onSelectFIR(f.fir_id)}
                                                className="font-mono font-bold text-blue-700 hover:underline cursor-pointer"
                                            >
                                                {f.fir_number || f.fir_id}
                                            </button>
                                        </td>
                                        <td className="p-2 text-slate-700">{f.category}</td>
                                        <td className="p-2 text-slate-600 whitespace-nowrap">{f.incident_date || "—"}</td>
                                        <td className="p-2 text-slate-600">{f.police_station || "—"}</td>
                                        <td className="p-2">
                                            <span className={`inline-block px-1.5 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${STATUS_BADGE(f.investigation_status)}`}>
                                                {f.investigation_status || "Pending"}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
