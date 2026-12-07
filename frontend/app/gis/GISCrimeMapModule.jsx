import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    AlertTriangle,
    Flame,
    Globe,
    Layers,
    Loader2,
    Map as MapIcon,
    MapPin,
    ShieldAlert,
} from "lucide-react";
import LeafletMapCanvas from "./LeafletMapCanvas";
import GISFilterToolbar from "./GISFilterToolbar";
import RegionIntelligencePanel from "./RegionIntelligencePanel";
import FIRDetailModal from "./FIRDetailModal";

const DEFAULT_FILTERS = {
    state: "All",
    district: "All",
    city: "All",
    category: "All",
    fir_status: "All",
    investigation_status: "All",
    police_station: "All",
    start_date: "",
    end_date: "",
};

export default function GISCrimeMapModule({ app, go, toast, categories = [] }) {
    const firCountSignal = Object.keys(app?.data?.firs || {}).length;
    const caseCountSignal = Object.keys(app?.data?.cases || {}).length;

    const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
    const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);
    const [boundsFilterEnabled, setBoundsFilterEnabled] = useState(false);
    const [activeBbox, setActiveBbox] = useState("");

    const [viewLevel, setViewLevel] = useState("india"); // india | state | district | city
    const [vizMode, setVizMode] = useState("clustered"); // clustered | markers | heatmap | summary

    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");

    const [statesGeoJson, setStatesGeoJson] = useState(null);
    const [districtsGeoJson, setDistrictsGeoJson] = useState(null);

    const [selectedRegion, setSelectedRegion] = useState(null);
    const [selectedFirId, setSelectedFirId] = useState(null);
    const [modalFirId, setModalFirId] = useState(null);

    const [targetBounds, setTargetBounds] = useState(null);
    const [targetCenter, setTargetCenter] = useState(null);
    const [bottomPage, setBottomPage] = useState(1);
    const bottomPageSize = 10;

    const getAuthHeaders = () => {
        const token = localStorage.getItem("crimeverse_token");
        return token ? { Authorization: `Bearer ${token}` } : {};
    };

    // Load cached India State GeoJSON once
    useEffect(() => {
        fetch("/api/gis/boundaries/states")
            .then((r) => (r.ok ? r.json() : null))
            .then((geo) => {
                if (geo) setStatesGeoJson(geo);
            })
            .catch(() => {});
    }, []);

    // Load District GeoJSON whenever a state is selected
    const activeStateForGeo =
        appliedFilters.state !== "All"
            ? appliedFilters.state
            : selectedRegion?.state && selectedRegion.state !== "India"
            ? selectedRegion.state
            : null;

    useEffect(() => {
        if (!activeStateForGeo || (viewLevel !== "state" && viewLevel !== "district")) return;
        fetch(`/api/gis/boundaries/districts?state=${encodeURIComponent(activeStateForGeo)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((geo) => {
                if (geo) setDistrictsGeoJson(geo);
            })
            .catch(() => {});
    }, [activeStateForGeo, viewLevel]);

    const fetchGISAnalytics = useCallback(
        async (filtersToRun, bboxToRun) => {
            setLoading(true);
            setErrorMsg("");
            try {
                const params = new URLSearchParams();
                Object.entries(filtersToRun).forEach(([k, v]) => {
                    if (v && v !== "All") params.set(k, v);
                });
                if (boundsFilterEnabled && bboxToRun) {
                    params.set("bbox", bboxToRun);
                }
                const resp = await fetch(`/api/gis/analytics?${params.toString()}`, {
                    headers: getAuthHeaders(),
                });
                const payload = await resp.json().catch(() => ({}));
                if (!resp.ok) throw new Error(payload.detail || "Failed to load GIS analytics.");
                setAnalytics(payload);

                // Keep selected region synced with updated data or default to top region
                const regions = payload.regions || [];
                setSelectedRegion((prev) => {
                    if (prev) {
                        const updated = regions.find(
                            (r) =>
                                r.region_id === prev.region_id ||
                                r.region_name.toLowerCase() === (prev.region_name || "").toLowerCase()
                        );
                        if (updated) return updated;
                    }
                    return regions[0] || null;
                });
            } catch (err) {
                setErrorMsg(err.message || "Unable to load GIS data from database.");
            } finally {
                setLoading(false);
            }
        },
        [boundsFilterEnabled]
    );

    useEffect(() => {
        fetchGISAnalytics(appliedFilters, activeBbox);
    }, [appliedFilters, activeBbox, firCountSignal, caseCountSignal, fetchGISAnalytics]);

    const handleApplyFilters = () => {
        setBottomPage(1);
        if (draftFilters.city !== "All") setViewLevel("city");
        else if (draftFilters.district !== "All") setViewLevel("district");
        else if (draftFilters.state !== "All") setViewLevel("state");
        setAppliedFilters({ ...draftFilters });
    };

    const handleResetFilters = () => {
        setDraftFilters(DEFAULT_FILTERS);
        setAppliedFilters(DEFAULT_FILTERS);
        setBoundsFilterEnabled(false);
        setActiveBbox("");
        setViewLevel("india");
        setTargetBounds(null);
        setTargetCenter(null);
        setSelectedFirId(null);
        setBottomPage(1);
    };

    const handleExport = async () => {
        try {
            const params = new URLSearchParams();
            Object.entries(appliedFilters).forEach(([k, v]) => {
                if (v && v !== "All") params.set(k, v);
            });
            const resp = await fetch(`/api/gis/export?${params.toString()}`, {
                headers: getAuthHeaders(),
            });
            const payload = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                toast && toast(payload.detail || "Export requires valid authentication.");
                return;
            }
            const rows = payload.incidents || [];
            const csvHeaders = [
                "FIR Number",
                "Category",
                "Date",
                "Time",
                "State",
                "District",
                "City",
                "Locality",
                "Police Station",
                "Latitude",
                "Longitude",
                "Precision",
                "Investigation Status",
                "Case ID",
            ];
            const csvLines = [
                csvHeaders.join(","),
                ...rows.map((r) =>
                    [
                        r.fir_number,
                        r.category,
                        r.incident_date,
                        r.incident_time || "",
                        r.state,
                        r.district || "",
                        r.city || "",
                        r.locality || "",
                        r.police_station,
                        r.latitude ?? "",
                        r.longitude ?? "",
                        r.precision,
                        r.investigation_status,
                        r.case_id || "No associated case",
                    ]
                        .map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`)
                        .join(",")
                ),
            ];
            const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `crimeverse_gis_incidents_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast && toast(`Exported ${rows.length} GIS FIR record(s) (logged in Audit Trail).`);
        } catch {
            toast && toast("Failed to export GIS records.");
        }
    };

    const handleSelectState = (stateName, bbox) => {
        const clean = stateName || "";
        const stRow = (analytics?.states || []).find((s) => s.state.toLowerCase() === clean.toLowerCase());
        setViewLevel("state");
        if (bbox || stRow?.bbox) {
            setTargetBounds(bbox || stRow.bbox);
        } else if (stRow) {
            setTargetCenter([stRow.lat, stRow.lon]);
        }

        // Synthesize state dossier summary cleanly from matching DB incidents
        const stIncidents = (analytics?.crime_points || []).filter(
            (pt) => (pt.state || "").toLowerCase() === clean.toLowerCase()
        );
        const cats = {};
        const invs = {};
        const stations = new Set();
        const caseIds = new Set();
        stIncidents.forEach((pt) => {
            cats[pt.category] = (cats[pt.category] || 0) + 1;
            invs[pt.investigation_status] = (invs[pt.investigation_status] || 0) + 1;
            if (pt.police_station) stations.add(pt.police_station);
            if (pt.case_id) caseIds.add(pt.case_id);
        });
        setSelectedRegion({
            region_id: `state_${clean.toLowerCase().replace(/\s+/g, "_")}`,
            region_name: clean,
            state: clean,
            precision: "State Level Boundary",
            fir_count: stIncidents.length,
            case_count: caseIds.size,
            density_tier: stRow?.density_tier || "low",
            categories: cats,
            investigation_statuses: invs,
            stations: Array.from(stations),
            fir_ids: stIncidents.map((pt) => pt.fir_id),
        });
    };

    const handleSelectDistrict = (distName, stateName, bbox) => {
        setViewLevel("district");
        if (bbox) setTargetBounds(bbox);
        const dLow = (distName || "").toLowerCase();
        const matchingPts = (analytics?.crime_points || []).filter((pt) => {
            const pd = (pt.district || "").toLowerCase();
            return pd === dLow || (dLow === "bangalore urban" && pd === "bengaluru urban");
        });
        const cats = {};
        const invs = {};
        const stations = new Set();
        const caseIds = new Set();
        matchingPts.forEach((pt) => {
            cats[pt.category] = (cats[pt.category] || 0) + 1;
            invs[pt.investigation_status] = (invs[pt.investigation_status] || 0) + 1;
            if (pt.police_station) stations.add(pt.police_station);
            if (pt.case_id) caseIds.add(pt.case_id);
        });
        setSelectedRegion({
            region_id: `dist_${dLow.replace(/\s+/g, "_")}`,
            region_name: `${distName}${stateName ? `, ${stateName}` : ""}`,
            state: stateName,
            district: distName,
            precision: "District Level Boundary",
            fir_count: matchingPts.length,
            case_count: caseIds.size,
            density_tier: matchingPts.length >= 3 ? "high" : matchingPts.length >= 2 ? "medium" : "low",
            categories: cats,
            investigation_statuses: invs,
            stations: Array.from(stations),
            fir_ids: matchingPts.map((pt) => pt.fir_id),
        });
    };

    const handleSelectIncident = (inc) => {
        setSelectedFirId(inc.fir_id);
        const reg = (analytics?.regions || []).find((r) => r.region_id === inc.region_id);
        if (reg) setSelectedRegion(reg);
    };

    const incidents = analytics?.crime_points || [];
    const unmapped = analytics?.unmapped_records || [];
    const summary = analytics?.summary || {};
    const dateRange = summary.date_range || {};

    const selectedRegionFirs = useMemo(() => {
        if (!selectedRegion) return [];
        const idSet = new Set(selectedRegion.fir_ids || []);
        return incidents.filter((pt) => idSet.has(pt.fir_id));
    }, [selectedRegion, incidents]);

    const totalBottomPages = Math.max(1, Math.ceil(incidents.length / bottomPageSize));
    const pagedIncidents = incidents.slice((bottomPage - 1) * bottomPageSize, bottomPage * bottomPageSize);

    const kpiCards = [
        {
            label: "Total FIR Incidents",
            value: summary.total_firs ?? 0,
            sub: dateRange.start || dateRange.end ? `${dateRange.start || "Start"} → ${dateRange.end || "Now"}` : "All recorded periods",
            accent: "text-slate-900",
        },
        {
            label: "Open Investigations",
            value: summary.open_investigations ?? 0,
            sub: "Pending / Assigned / Active",
            accent: "text-blue-700",
        },
        {
            label: "High-Density Regions",
            value: summary.high_density_regions ?? 0,
            sub: "Filtered period cluster peaks",
            accent: "text-rose-600",
        },
        {
            label: "Unmapped Locations",
            value: summary.unmapped_locations ?? 0,
            sub: "Excluded (no invented coords)",
            accent: "text-amber-600",
        },
    ];

    return (
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4 bg-slate-50">
            {/* Top Header & Level / Layer Controls */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                        GIS Crime Map & Jurisdictional Intelligence
                    </h2>
                    <p className="text-xs text-slate-500">
                        Live geographic FIR plotting using India administrative boundaries and verified coordinate hierarchy.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Geographic View Level Selector */}
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 shadow-2xs">
                        {[
                            { id: "india", label: "India View" },
                            { id: "state", label: "State View" },
                            { id: "district", label: "District View" },
                            { id: "city", label: "City View" },
                        ].map((lvl) => (
                            <button
                                key={lvl.id}
                                type="button"
                                onClick={() => {
                                    setViewLevel(lvl.id);
                                    if (lvl.id === "india") {
                                        setTargetBounds(null);
                                        setTargetCenter(null);
                                    } else if (lvl.id === "state" && selectedRegion?.state) {
                                        const stObj = (analytics?.states || []).find(
                                            (s) => s.state.toLowerCase() === selectedRegion.state.toLowerCase()
                                        );
                                        if (stObj?.bbox) setTargetBounds(stObj.bbox);
                                    } else if (lvl.id === "city" && selectedRegion?.lat) {
                                        setTargetBounds(null);
                                        setTargetCenter([selectedRegion.lat, selectedRegion.lon]);
                                    }
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                    viewLevel === lvl.id
                                        ? "bg-blue-600 text-white"
                                        : "text-slate-600 hover:bg-slate-100"
                                }`}
                            >
                                {lvl.label}
                            </button>
                        ))}
                    </div>

                    {/* Visualization Mode Selector */}
                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 shadow-2xs">
                        {[
                            { id: "clustered", label: "Clustered", icon: Layers },
                            { id: "markers", label: "Individual FIRs", icon: MapPin },
                            { id: "heatmap", label: "Heatmap", icon: Flame },
                            { id: "summary", label: "State Summary", icon: Globe },
                        ].map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setVizMode(id)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                    vizMode === id
                                        ? "bg-slate-900 text-white"
                                        : "text-slate-600 hover:bg-slate-100"
                                }`}
                            >
                                <Icon size={12} />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>

                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-medium text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={boundsFilterEnabled}
                            onChange={(e) => {
                                setBoundsFilterEnabled(e.target.checked);
                                if (!e.target.checked) setActiveBbox("");
                            }}
                            className="rounded border-slate-300 text-blue-600"
                        />
                        <span>Filter by Map Bounds</span>
                    </label>
                </div>
            </div>

            {/* Functional Filter Toolbar */}
            <GISFilterToolbar
                draftFilters={draftFilters}
                setDraftFilters={setDraftFilters}
                filterOptions={analytics?.filter_options}
                categories={categories}
                matchedCount={summary.total_firs ?? 0}
                loading={loading}
                onApply={handleApplyFilters}
                onReset={handleResetFilters}
                onExport={handleExport}
            />

            {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <ShieldAlert size={15} />
                    <span>{errorMsg}</span>
                </div>
            )}

            {/* Compact KPI Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {kpiCards.map((k) => (
                    <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs">
                        <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
                        <div className={`text-2xl font-extrabold mt-0.5 ${k.accent}`}>{k.value}</div>
                        <div className="text-[10.5px] text-slate-400 mt-0.5 truncate">{k.sub}</div>
                    </div>
                ))}
            </div>

            {/* Main Split Section: Map on Left + Region Intelligence Panel on Right */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs relative">
                    {loading && (
                        <div className="absolute top-5 right-5 z-[500] px-2.5 py-1 rounded-full bg-white/95 border border-slate-200 shadow-sm text-[11px] font-medium text-blue-700 flex items-center gap-1.5">
                            <Loader2 size={12} className="animate-spin" />
                            <span>Syncing GIS records…</span>
                        </div>
                    )}

                    {summary.total_firs === 0 && !loading ? (
                        <div className="h-[460px] flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                            <MapIcon size={28} className="text-slate-400 mb-2" />
                            <div className="text-sm font-bold text-slate-700">No Matching FIR Locations Found</div>
                            <p className="text-xs text-slate-500 mt-1 max-w-sm">
                                No recorded FIR incidents match your active database filters, or the FIR table is currently empty.
                            </p>
                        </div>
                    ) : (
                        <LeafletMapCanvas
                            vizMode={vizMode}
                            viewLevel={viewLevel}
                            incidents={incidents}
                            stateStats={analytics?.states || []}
                            statesGeoJson={statesGeoJson}
                            districtsGeoJson={districtsGeoJson}
                            selectedState={selectedRegion?.state || (appliedFilters.state !== "All" ? appliedFilters.state : null)}
                            selectedDistrict={selectedRegion?.district || (appliedFilters.district !== "All" ? appliedFilters.district : null)}
                            selectedFirId={selectedFirId}
                            targetBounds={targetBounds}
                            targetCenter={targetCenter}
                            boundsFilterEnabled={boundsFilterEnabled}
                            onBoundsChange={(bboxStr) => setActiveBbox(bboxStr)}
                            onSelectState={handleSelectState}
                            onSelectDistrict={handleSelectDistrict}
                            onSelectIncident={handleSelectIncident}
                            onOpenFIRModal={(fid) => setModalFirId(fid)}
                        />
                    )}

                    {analytics?.disclaimer && (
                        <p className="text-[10.5px] text-slate-500 mt-2">
                            {analytics.disclaimer}
                        </p>
                    )}
                </div>

                <div className="lg:col-span-4">
                    <RegionIntelligencePanel
                        selectedRegion={selectedRegion}
                        selectedRegionFirs={selectedRegionFirs}
                        unmappedCount={summary.unmapped_locations ?? 0}
                        dateRange={dateRange}
                        onSelectFIR={(fid) => setModalFirId(fid)}
                    />
                </div>
            </div>

            {/* Bottom Section: Complete Filtered FIR Table & Unmapped Locations */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                {/* Mapped FIR Records Table */}
                <div className="xl:col-span-8 bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">
                                Mapped FIR Records ({incidents.length})
                            </h3>
                            <p className="text-[11px] text-slate-500">
                                Click any FIR number to open its verified database dossier and geospatial trace.
                            </p>
                        </div>
                        {totalBottomPages > 1 && (
                            <div className="flex items-center gap-1.5 text-xs">
                                <button
                                    type="button"
                                    disabled={bottomPage <= 1}
                                    onClick={() => setBottomPage((p) => Math.max(1, p - 1))}
                                    className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                                >
                                    Prev
                                </button>
                                <span className="text-[11px] text-slate-600">
                                    Page {bottomPage} / {totalBottomPages}
                                </span>
                                <button
                                    type="button"
                                    disabled={bottomPage >= totalBottomPages}
                                    onClick={() => setBottomPage((p) => Math.min(totalBottomPages, p + 1))}
                                    className="px-2 py-1 rounded border border-slate-200 disabled:opacity-40 cursor-pointer"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                        <table className="w-full text-left text-[11.5px] border-collapse">
                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                                <tr>
                                    <th className="p-2.5 font-semibold">FIR Number</th>
                                    <th className="p-2.5 font-semibold">Category</th>
                                    <th className="p-2.5 font-semibold">Date</th>
                                    <th className="p-2.5 font-semibold">Resolved Location</th>
                                    <th className="p-2.5 font-semibold">Precision</th>
                                    <th className="p-2.5 font-semibold">Police Station</th>
                                    <th className="p-2.5 font-semibold">Status</th>
                                    <th className="p-2.5 font-semibold">Linked Case</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {pagedIncidents.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="p-5 text-center text-slate-400">
                                            No plotted FIR records available for the current selection.
                                        </td>
                                    </tr>
                                ) : (
                                    pagedIncidents.map((inc) => (
                                        <tr
                                            key={inc.fir_id}
                                            className={`hover:bg-blue-50/40 ${selectedFirId === inc.fir_id ? "bg-blue-50/70" : ""}`}
                                        >
                                            <td className="p-2.5 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => setModalFirId(inc.fir_id)}
                                                    className="font-mono font-bold text-blue-700 hover:underline cursor-pointer"
                                                >
                                                    {inc.fir_number}
                                                </button>
                                            </td>
                                            <td className="p-2.5 text-slate-800">{inc.category}</td>
                                            <td className="p-2.5 text-slate-600 whitespace-nowrap">{inc.incident_date || "—"}</td>
                                            <td className="p-2.5 text-slate-700">{inc.location_name}</td>
                                            <td className="p-2.5 whitespace-nowrap">
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                                    {inc.precision}
                                                </span>
                                            </td>
                                            <td className="p-2.5 text-slate-600">{inc.police_station}</td>
                                            <td className="p-2.5 text-slate-700">{inc.investigation_status}</td>
                                            <td className="p-2.5 text-slate-600 font-mono text-[11px]">
                                                {inc.case_id || "No associated case"}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Unmapped Records Audit Panel */}
                <div className="xl:col-span-4 bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                        <h3 className="text-sm font-bold text-slate-900">
                            Unmapped Locations ({unmapped.length})
                        </h3>
                    </div>
                    <p className="text-[11px] text-slate-500 mb-3">
                        FIRs with missing or unresolvable location strings are held here rather than plotted at fabricated coordinates.
                    </p>
                    <div className="border border-slate-200 rounded-xl overflow-y-auto max-h-64 flex-1 divide-y divide-slate-100">
                        {unmapped.length === 0 ? (
                            <div className="p-5 text-center text-xs text-slate-400">
                                All matching FIR locations resolved cleanly.
                            </div>
                        ) : (
                            unmapped.map((u) => (
                                <div key={u.fir_id} className="p-2.5 text-[11px] hover:bg-amber-50/40">
                                    <div className="flex items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setModalFirId(u.fir_id)}
                                            className="font-mono font-bold text-blue-700 hover:underline cursor-pointer"
                                        >
                                            {u.fir_number || u.fir_id}
                                        </button>
                                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                                            Unmapped
                                        </span>
                                    </div>
                                    <div className="text-slate-700 mt-0.5">
                                        {u.category} · {u.police_station || "No station"}
                                    </div>
                                    <div className="text-[10px] text-slate-500 mt-0.5">
                                        Raw: {u.incident_location || u.district || "Unspecified"}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* FIR Detail Modal */}
            <FIRDetailModal
                firId={modalFirId}
                onClose={() => setModalFirId(null)}
                onNavigateToFIR={go ? () => go("fir") : undefined}
            />
        </div>
    );
}
