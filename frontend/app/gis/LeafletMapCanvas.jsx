import React, { useEffect, useMemo, useRef } from "react";
import { GeoJSON, MapContainer, ScaleControl, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";
import { HeatLayer } from "leaflet.heat";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

const INDIA_BOUNDS = [
    [6.5, 68.0],
    [36.5, 97.5],
];

const TIER_COLORS = {
    high: "#DC2626",
    medium: "#F97316",
    low: "#2563EB",
};

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function stateChoroplethColor(firCount, maxCount) {
    if (!firCount || firCount <= 0) return "#F8FAFC";
    const ratio = maxCount > 0 ? firCount / maxCount : 0;
    if (ratio >= 0.65) return "#EF4444";
    if (ratio >= 0.3) return "#FB923C";
    return "#60A5FA";
}

function MapViewportController({ viewLevel, targetBounds, targetCenter, onBoundsChange, boundsFilterEnabled }) {
    const map = useMap();
    const timerRef = useRef(null);

    useMapEvents({
        moveend: () => {
            if (!boundsFilterEnabled || !onBoundsChange) return;
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
                const b = map.getBounds();
                onBoundsChange(
                    `${b.getSouth().toFixed(4)},${b.getWest().toFixed(4)},${b.getNorth().toFixed(4)},${b.getEast().toFixed(4)}`
                );
            }, 350);
        },
    });

    useEffect(() => {
        if (viewLevel === "india") {
            map.fitBounds(INDIA_BOUNDS, { padding: [18, 18], animate: true });
        } else if (targetBounds && targetBounds.length === 4) {
            const [minLat, minLon, maxLat, maxLon] = targetBounds;
            map.fitBounds(
                [
                    [minLat, minLon],
                    [maxLat, maxLon],
                ],
                { padding: [24, 24], maxZoom: viewLevel === "state" ? 8 : 11, animate: true }
            );
        } else if (targetCenter && targetCenter.length === 2) {
            map.setView(targetCenter, viewLevel === "city" ? 12 : 8, { animate: true });
        }
    }, [viewLevel, targetBounds, targetCenter, map]);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    return null;
}

function DataOverlayLayer({
    vizMode,
    incidents,
    stateStats,
    selectedFirId,
    onSelectIncident,
    onOpenFIRModal,
    onSelectState,
}) {
    const map = useMap();
    const layerRef = useRef(null);

    useEffect(() => {
        if (layerRef.current) {
            map.removeLayer(layerRef.current);
            layerRef.current = null;
        }

        const openFirHandlerName = "__crimeverseOpenFIR";
        window[openFirHandlerName] = (fid) => {
            onOpenFIRModal && onOpenFIRModal(fid);
        };

        if (vizMode === "heatmap") {
            const pts = incidents
                .filter((i) => i.latitude != null && i.longitude != null)
                .map((i) => [i.latitude, i.longitude, i.density_tier === "high" ? 1.0 : i.density_tier === "medium" ? 0.7 : 0.45]);
            if (pts.length > 0) {
                const heat = new HeatLayer(pts, {
                    radius: 28,
                    blur: 20,
                    maxZoom: 13,
                    minOpacity: 0.35,
                    gradient: { 0.25: "#3B82F6", 0.55: "#F59E0B", 0.85: "#EF4444", 1.0: "#991B1B" },
                });
                heat.addTo(map);
                layerRef.current = heat;
            }
            return () => {
                if (layerRef.current) map.removeLayer(layerRef.current);
            };
        }

        if (vizMode === "summary") {
            const group = L.layerGroup();
            (stateStats || []).forEach((st) => {
                if (st.lat == null || st.lon == null) return;
                const color = TIER_COLORS[st.density_tier] || "#2563EB";
                const icon = L.divIcon({
                    className: "cv-state-badge",
                    html: `<div style="background:${color};color:#fff;border:2px solid #fff;border-radius:9999px;padding:3px 9px;font-size:11px;font-weight:700;box-shadow:0 2px 8px rgba(15,23,42,0.28);white-space:nowrap;display:inline-flex;align-items:center;gap:4px;"><span>${escapeHtml(st.state)}</span><span style="background:rgba(255,255,255,0.22);padding:0 5px;border-radius:9999px;">${st.fir_count}</span></div>`,
                    iconSize: [0, 0],
                    iconAnchor: [40, 14],
                });
                const marker = L.marker([st.lat, st.lon], { icon });
                marker.on("click", () => onSelectState && onSelectState(st.state));
                marker.bindTooltip(
                    `<strong>${escapeHtml(st.state)}</strong><br/>${st.fir_count} FIR(s) · ${st.case_count} linked case(s)`,
                    { direction: "top" }
                );
                group.addLayer(marker);
            });
            group.addTo(map);
            layerRef.current = group;
            return () => {
                if (layerRef.current) map.removeLayer(layerRef.current);
            };
        }

        const createIncidentMarker = (inc, coordLat, coordLon) => {
            const tierColor = TIER_COLORS[inc.density_tier] || "#2563EB";
            const isSel = selectedFirId === inc.fir_id;
            const isApprox = Boolean(inc.is_approximate);
            const marker = L.circleMarker([coordLat, coordLon], {
                radius: isSel ? 9 : isApprox ? 8 : 7,
                color: isSel ? "#0F172A" : "#FFFFFF",
                weight: isSel ? 3 : 2,
                dashArray: isApprox ? "4 3" : undefined,
                fillColor: tierColor,
                fillOpacity: isApprox ? 0.72 : 0.92,
            });

            const coordsLine = `${Number(inc.latitude).toFixed(4)}, ${Number(inc.longitude).toFixed(4)}`;
            const popupHtml = `
                <div style="font-family:Inter,system-ui,sans-serif;min-width:220px;font-size:12px;color:#0F172A;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                        <strong style="color:#1D4ED8;font-family:monospace;">${escapeHtml(inc.fir_number)}</strong>
                        <span style="font-size:10px;padding:1px 7px;border-radius:999px;background:#EFF6FF;color:#1D4ED8;font-weight:700;">${escapeHtml(inc.precision)}</span>
                    </div>
                    <div style="font-weight:600;margin-bottom:4px;">${escapeHtml(inc.category)} · ${escapeHtml(inc.investigation_status)}</div>
                    <div style="font-size:11px;color:#475569;line-height:1.45;">
                        <div><strong>Location:</strong> ${escapeHtml(inc.location_name)}</div>
                        <div><strong>Station:</strong> ${escapeHtml(inc.police_station)}</div>
                        <div><strong>Date:</strong> ${escapeHtml(inc.incident_date || "—")} ${inc.incident_time ? escapeHtml(inc.incident_time) : ""}</div>
                        <div><strong>Case:</strong> ${escapeHtml(inc.case_id || "No associated case")}</div>
                        <div style="font-family:monospace;font-size:10px;color:#64748B;margin-top:2px;">Coords: ${coordsLine}</div>
                    </div>
                    <button type="button" onclick="window.__crimeverseOpenFIR('${escapeHtml(inc.fir_id)}')" style="margin-top:8px;width:100%;padding:5px 8px;border-radius:7px;border:none;background:#1D4ED8;color:#fff;font-size:11px;font-weight:600;cursor:pointer;">
                        Inspect FIR Dossier
                    </button>
                </div>
            `;
            marker.bindPopup(popupHtml);
            marker.on("click", () => onSelectIncident && onSelectIncident(inc));
            return marker;
        };

        if (vizMode === "clustered") {
            const clusterGroup = new MarkerClusterGroup({
                showCoverageOnHover: false,
                zoomToBoundsOnClick: true,
                spiderfyOnMaxZoom: true,
                maxClusterRadius: 46,
                iconCreateFunction: (cluster) => {
                    const count = cluster.getChildCount();
                    const bg = count >= 8 ? "#DC2626" : count >= 3 ? "#F97316" : "#2563EB";
                    return L.divIcon({
                        html: `<div style="background:${bg};color:#fff;width:34px;height:34px;border-radius:9999px;border:3px solid #fff;box-shadow:0 3px 10px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;">${count}</div>`,
                        className: "cv-cluster-marker",
                        iconSize: L.point(34, 34),
                    });
                },
            });

            incidents.forEach((inc) => {
                if (inc.latitude == null || inc.longitude == null) return;
                clusterGroup.addLayer(createIncidentMarker(inc, inc.latitude, inc.longitude));
            });

            clusterGroup.addTo(map);
            layerRef.current = clusterGroup;
        } else {
            // Individual markers: gently fan overlapping identical-centroid markers on display ring so each FIR remains selectable
            const coordBuckets = {};
            const group = L.layerGroup();
            incidents.forEach((inc) => {
                if (inc.latitude == null || inc.longitude == null) return;
                const key = `${inc.latitude.toFixed(4)}_${inc.longitude.toFixed(4)}`;
                const idx = coordBuckets[key] || 0;
                coordBuckets[key] = idx + 1;
                let plotLat = inc.latitude;
                let plotLon = inc.longitude;
                if (idx > 0) {
                    const angle = (idx * 2 * Math.PI) / 8;
                    const offset = 0.0018 * (1 + Math.floor(idx / 8));
                    plotLat += offset * Math.sin(angle);
                    plotLon += offset * Math.cos(angle);
                }
                group.addLayer(createIncidentMarker(inc, plotLat, plotLon));
            });
            group.addTo(map);
            layerRef.current = group;
        }

        return () => {
            if (layerRef.current) map.removeLayer(layerRef.current);
        };
    }, [vizMode, incidents, stateStats, selectedFirId, map, onSelectIncident, onOpenFIRModal, onSelectState]);

    return null;
}

export default function LeafletMapCanvas({
    vizMode,
    viewLevel,
    incidents,
    stateStats,
    statesGeoJson,
    districtsGeoJson,
    selectedState,
    selectedDistrict,
    selectedFirId,
    targetBounds,
    targetCenter,
    boundsFilterEnabled,
    onBoundsChange,
    onSelectState,
    onSelectDistrict,
    onSelectIncident,
    onOpenFIRModal,
}) {
    const stateCountMap = useMemo(() => {
        const m = {};
        (stateStats || []).forEach((s) => {
            m[(s.state || "").toLowerCase()] = s.fir_count;
        });
        return m;
    }, [stateStats]);

    const maxStateCount = useMemo(
        () => Math.max(1, ...(stateStats || []).map((s) => s.fir_count || 0)),
        [stateStats]
    );

    const stateGeoStyle = (feature) => {
        const name = (feature?.properties?.NAME_1 || "").toLowerCase();
        const isSelected = selectedState && name === selectedState.toLowerCase();
        const cnt = stateCountMap[name] || 0;
        if (vizMode === "summary") {
            return {
                color: isSelected ? "#1E3A8A" : "#475569",
                weight: isSelected ? 2.5 : 1.2,
                fillColor: stateChoroplethColor(cnt, maxStateCount),
                fillOpacity: cnt > 0 ? 0.55 : 0.12,
            };
        }
        return {
            color: isSelected ? "#1D4ED8" : "#64748B",
            weight: isSelected ? 2.4 : 1.0,
            fillColor: isSelected ? "#DBEAFE" : "#EFF6FF",
            fillOpacity: isSelected ? 0.25 : 0.06,
        };
    };

    const districtGeoStyle = (feature) => {
        const dName = (feature?.properties?.NAME_2 || "").toLowerCase();
        const isSel =
            selectedDistrict &&
            (dName === selectedDistrict.toLowerCase() ||
                (selectedDistrict.toLowerCase() === "bengaluru urban" && dName === "bangalore urban"));
        return {
            color: isSel ? "#1D4ED8" : "#475569",
            weight: isSel ? 2.5 : 1.1,
            dashArray: isSel ? undefined : "3 3",
            fillColor: isSel ? "#BFDBFE" : "#F8FAFC",
            fillOpacity: isSel ? 0.35 : 0.08,
        };
    };

    return (
        <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
            <MapContainer
                center={[22.35, 79.0]}
                zoom={5}
                minZoom={4}
                maxZoom={18}
                scrollWheelZoom={true}
                className="w-full h-[460px] sm:h-[510px] z-0"
                style={{ background: "#F8FAFC" }}
            >
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                <ScaleControl position="bottomleft" metric={true} imperial={false} />

                <MapViewportController
                    viewLevel={viewLevel}
                    targetBounds={targetBounds}
                    targetCenter={targetCenter}
                    boundsFilterEnabled={boundsFilterEnabled}
                    onBoundsChange={onBoundsChange}
                />

                {/* India State Boundaries */}
                {statesGeoJson && statesGeoJson.features?.length > 0 && (
                    <GeoJSON
                        key={`states-${vizMode}-${selectedState || "all"}-${maxStateCount}`}
                        data={statesGeoJson}
                        style={stateGeoStyle}
                        onEachFeature={(feature, layer) => {
                            const stName = feature?.properties?.NAME_1;
                            if (!stName) return;
                            const cnt = stateCountMap[stName.toLowerCase()] || 0;
                            layer.bindTooltip(`${stName} (${cnt} FIR${cnt === 1 ? "" : "s"})`, { sticky: true });
                            layer.on("click", () => {
                                onSelectState && onSelectState(stName, feature?.properties?.bbox);
                            });
                        }}
                    />
                )}

                {/* District Boundaries (shown when viewing State or District level) */}
                {(viewLevel === "state" || viewLevel === "district") &&
                    districtsGeoJson &&
                    districtsGeoJson.features?.length > 0 && (
                        <GeoJSON
                            key={`districts-${selectedState || "none"}-${selectedDistrict || "all"}`}
                            data={districtsGeoJson}
                            style={districtGeoStyle}
                            onEachFeature={(feature, layer) => {
                                const dName = feature?.properties?.NAME_2;
                                const stName = feature?.properties?.NAME_1;
                                if (!dName) return;
                                layer.bindTooltip(`${dName}, ${stName}`, { sticky: true });
                                layer.on("click", () => {
                                    onSelectDistrict && onSelectDistrict(dName, stName, feature?.properties?.bbox);
                                });
                            }}
                        />
                    )}

                {/* Markers / Clusters / Heatmap / State Summary */}
                <DataOverlayLayer
                    vizMode={vizMode}
                    incidents={incidents}
                    stateStats={stateStats}
                    selectedFirId={selectedFirId}
                    onSelectIncident={onSelectIncident}
                    onOpenFIRModal={onOpenFIRModal}
                    onSelectState={onSelectState}
                />
            </MapContainer>

            {/* Light Map Legend Overlay */}
            <div className="bg-white/95 backdrop-blur border-t border-slate-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
                        High Density
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />
                        Medium Density
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
                        Low Density
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded-full border-2 border-dashed border-slate-500 inline-block" />
                        Dashed Ring = Approximate (City / District / State Level)
                    </span>
                </div>
                <span className="text-[10px] text-slate-400">
                    Boundaries: geohacker/india (GADM) · Basemap © OpenStreetMap / CARTO
                </span>
            </div>
        </div>
    );
}
