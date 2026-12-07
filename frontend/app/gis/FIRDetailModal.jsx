import React, { useEffect, useState } from "react";
import { AlertCircle, ExternalLink, Loader2, MapPin, Shield, X } from "lucide-react";

export default function FIRDetailModal({ firId, onClose, onNavigateToFIR }) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [detail, setDetail] = useState(null);

    useEffect(() => {
        if (!firId) return;
        let cancelled = false;
        setLoading(true);
        setError("");
        const token = localStorage.getItem("crimeverse_token");
        fetch(`/api/gis/incident/${encodeURIComponent(firId)}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        })
            .then(async (r) => {
                const payload = await r.json().catch(() => ({}));
                if (!r.ok) throw new Error(payload.detail || "Failed to load FIR details");
                return payload;
            })
            .then((data) => {
                if (!cancelled) setDetail(data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || "Unable to fetch FIR detail.");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [firId]);

    if (!firId) return null;

    const fir = detail?.fir;
    const gis = detail?.gis_resolution;
    const linkedCases = gis?.linked_cases || (fir?.case_id ? [{ case_id: fir.case_id }] : []);

    return (
        <div
            className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            >
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-2">
                        <Shield size={16} className="text-blue-600" />
                        <div>
                            <h3 className="text-sm font-bold text-slate-900">
                                FIR Record Dossier {fir ? `· ${fir.fir_number || fir.id}` : ""}
                            </h3>
                            <p className="text-[11px] text-slate-500">
                                Database-verified First Information Report & Geospatial Resolution
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close FIR detail"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="p-5 overflow-y-auto space-y-4 text-xs">
                    {loading && (
                        <div className="flex items-center justify-center py-10 text-slate-500 gap-2">
                            <Loader2 size={18} className="animate-spin text-blue-600" />
                            <span>Loading database record…</span>
                        </div>
                    )}

                    {error && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
                            <AlertCircle size={15} />
                            <span>{error}</span>
                        </div>
                    )}

                    {!loading && !error && fir && (
                        <>
                            {detail.masked && (
                                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                                    Location coordinates & sensitive details are masked for your current access level.
                                </div>
                            )}

                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-semibold">FIR Number</div>
                                    <div className="font-mono font-bold text-blue-700 mt-0.5">{fir.fir_number || fir.id}</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-semibold">Category</div>
                                    <div className="font-semibold text-slate-800 mt-0.5">{fir.category}</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-semibold">Investigation Status</div>
                                    <div className="font-semibold text-slate-800 mt-0.5">{fir.investigation_status || fir.status || "Pending"}</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-semibold">Incident Date & Time</div>
                                    <div className="font-semibold text-slate-800 mt-0.5">
                                        {fir.occurrence_date || fir.filed_date || "—"}{" "}
                                        {gis?.incident_time ? `(${gis.incident_time})` : ""}
                                    </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-semibold">Police Station</div>
                                    <div className="font-semibold text-slate-800 mt-0.5">{fir.station || "—"}</div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                                    <div className="text-[10px] text-slate-500 font-semibold">Associated Case</div>
                                    <div className="font-semibold text-slate-800 mt-0.5">
                                        {linkedCases.length > 0 ? linkedCases.map((c) => c.case_id).join(", ") : "No associated case"}
                                    </div>
                                </div>
                            </div>

                            {/* Geographic Resolution Box */}
                            <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                                        <MapPin size={14} className="text-blue-600" />
                                        <span>Geographic Resolution & Precision</span>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-blue-600 text-white">
                                        {gis?.precision || "Unmapped"}
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1">
                                    <div>
                                        <span className="text-slate-500 block">State</span>
                                        <span className="font-semibold text-slate-800">{gis?.state || fir.state || "—"}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 block">District</span>
                                        <span className="font-semibold text-slate-800">{gis?.district || fir.district || "—"}</span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 block">City / Locality</span>
                                        <span className="font-semibold text-slate-800">
                                            {[gis?.locality, gis?.city].filter(Boolean).join(", ") || "—"}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-slate-500 block">Coordinates</span>
                                        <span className="font-mono font-semibold text-slate-800">
                                            {gis?.latitude != null && gis?.longitude != null
                                                ? `${Number(gis.latitude).toFixed(4)}, ${Number(gis.longitude).toFixed(4)}`
                                                : "Unmapped"}
                                        </span>
                                    </div>
                                </div>
                                {gis?.source && (
                                    <div className="text-[10.5px] text-slate-500">
                                        Resolution Source: <span className="font-medium text-slate-700">{gis.source}</span>
                                    </div>
                                )}
                            </div>

                            {/* Narrative */}
                            <div>
                                <div className="text-[11px] font-bold text-slate-700 mb-1">Incident Narrative</div>
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed whitespace-pre-wrap">
                                    {fir.narrative || "Narrative restricted or not recorded."}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
                    {onNavigateToFIR && (
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onNavigateToFIR();
                            }}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 flex items-center gap-1.5 cursor-pointer"
                        >
                            <ExternalLink size={13} />
                            <span>Open FIR Management</span>
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 cursor-pointer"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
