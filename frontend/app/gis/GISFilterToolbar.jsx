import React from "react";
import { Filter, FileSpreadsheet, RotateCcw } from "lucide-react";

const FIR_STATUS_OPTIONS = ["All", "Registered", "Draft", "Cancelled"];
const INV_STATUS_OPTIONS = [
    "All",
    "Pending Assignment",
    "Assigned",
    "Under Investigation",
    "Chargesheet Filed",
    "Closed",
];

export default function GISFilterToolbar({
    draftFilters,
    setDraftFilters,
    filterOptions,
    categories,
    matchedCount,
    loading,
    onApply,
    onReset,
    onExport,
}) {
    const states = filterOptions?.states || [];
    const districts = filterOptions?.districts || [];
    const cities = filterOptions?.cities || [];
    const stations = filterOptions?.stations || [];
    const allCats = Array.from(new Set([...(categories || []), ...(filterOptions?.categories || [])]));

    const selectCls =
        "w-full h-8 px-2.5 text-[11.5px] rounded-lg border border-slate-200 bg-white text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none";

    return (
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                    <Filter size={14} className="text-blue-600" aria-hidden="true" />
                    <span className="text-xs font-bold text-slate-800">
                        Geospatial & Investigation Filters
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-100">
                        {loading ? "Querying database…" : `${matchedCount} matching FIR record${matchedCount === 1 ? "" : "s"}`}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={onApply}
                        disabled={loading}
                        className="px-3 py-1.5 rounded-lg text-[11.5px] font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
                    >
                        Apply Filters
                    </button>
                    <button
                        type="button"
                        onClick={onReset}
                        disabled={loading}
                        className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                        <RotateCcw size={12} aria-hidden="true" />
                        <span>Reset Filters</span>
                    </button>
                    <button
                        type="button"
                        onClick={onExport}
                        disabled={loading || matchedCount === 0}
                        className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                    >
                        <FileSpreadsheet size={13} aria-hidden="true" />
                        <span>Export Results</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2.5">
                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">State</label>
                    <select
                        aria-label="Filter by State"
                        value={draftFilters.state}
                        onChange={(e) =>
                            setDraftFilters((p) => ({
                                ...p,
                                state: e.target.value,
                                district: "All",
                                city: "All",
                            }))
                        }
                        className={selectCls}
                    >
                        <option value="All">All States</option>
                        {states.map((s) => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">District</label>
                    <select
                        aria-label="Filter by District"
                        value={draftFilters.district}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, district: e.target.value }))}
                        className={selectCls}
                    >
                        <option value="All">All Districts</option>
                        {districts.map((d) => (
                            <option key={d} value={d}>{d}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">City</label>
                    <select
                        aria-label="Filter by City"
                        value={draftFilters.city}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, city: e.target.value }))}
                        className={selectCls}
                    >
                        <option value="All">All Cities</option>
                        {cities.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Crime Category</label>
                    <select
                        aria-label="Filter by Crime Category"
                        value={draftFilters.category}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, category: e.target.value }))}
                        className={selectCls}
                    >
                        <option value="All">All Categories</option>
                        {allCats.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">FIR Status</label>
                    <select
                        aria-label="Filter by FIR Status"
                        value={draftFilters.fir_status}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, fir_status: e.target.value }))}
                        className={selectCls}
                    >
                        {FIR_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>{st === "All" ? "All FIR Statuses" : st}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Investigation Status</label>
                    <select
                        aria-label="Filter by Investigation Status"
                        value={draftFilters.investigation_status}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, investigation_status: e.target.value }))}
                        className={selectCls}
                    >
                        {INV_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>{st === "All" ? "All Investigations" : st}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">Police Station</label>
                    <select
                        aria-label="Filter by Police Station"
                        value={draftFilters.police_station}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, police_station: e.target.value }))}
                        className={selectCls}
                    >
                        <option value="All">All Stations</option>
                        {stations.map((st) => (
                            <option key={st} value={st}>{st}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">From Date</label>
                    <input
                        type="date"
                        aria-label="Start Date"
                        value={draftFilters.start_date}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, start_date: e.target.value }))}
                        className={selectCls}
                    />
                </div>

                <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">To Date</label>
                    <input
                        type="date"
                        aria-label="End Date"
                        value={draftFilters.end_date}
                        onChange={(e) => setDraftFilters((p) => ({ ...p, end_date: e.target.value }))}
                        className={selectCls}
                    />
                </div>
            </div>
        </div>
    );
}
