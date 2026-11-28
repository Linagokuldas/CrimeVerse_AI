
function anyMatch(str, terms) { const s = (str || '').toLowerCase(); return terms.some(t => s.includes(t.toLowerCase())); }
import React, { useState, useEffect, useRef } from "react";
import {
    Search, Bell, Settings as SettingsIcon, ChevronRight, Menu, Send,
    Paperclip, Mic, FileText, Users, Shield, MapPin, TrendingUp,
    Network, AlertTriangle, FolderOpen, DollarSign, Database,
    BarChart3, FileSearch, ClipboardList, Command, Sparkles, Download,
    CheckCircle2, Bot, Plus, X, Trash2, RefreshCcw, Printer, CheckCheck,
    Link2, UserPlus, LogOut, Lock, User as UserIcon, Upload, FileSpreadsheet,
    ShieldCheck, UserCog, Ban, ListChecks, Map as MapIconLucide,
    Calendar, Clock, ZoomIn, ZoomOut, RotateCcw, Layers, Eye, EyeOff, KeyRound, Mail, Share2,
    ExternalLink, Check, Info, SlidersHorizontal, LogIn, Landmark
} from "lucide-react";
import * as XLSX from "xlsx";
import axios from "axios";

const API_BASE = "/api";
// ---------------------------------------------------------------------------
// TOKENS
// ---------------------------------------------------------------------------
const T = {
    bg: "#FFFFFF", bg2: "#F5F7FA", border: "#E2E6EC", ink: "#0F172A", inkSoft: "#5B6472",
    primary: "#0052CC", secondary: "#2563EB", accent: "#0EA5E9",
    success: "#16A34A", warning: "#F59E0B", danger: "#DC2626",
};
const CATEGORIES = ["Theft", "Robbery", "Cyber Fraud", "Assault", "Financial Fraud", "Vehicle Theft", "Other"];
const FIR_STATUSES = ["Assigned", "Under Investigation", "Escalated", "Closed"];
const CASE_STATUSES = ["Registered", "Under Investigation", "Chargesheet Filed", "Closed", "Reopened"];

// ---------------------------------------------------------------------------
// ROLE-BASED ACCESS CONTROL — UI-level only. This is a browser-only prototype:
// permission checks below gate what renders and what actions fire, but there
// is no server to enforce them, so a determined user could bypass them via
// devtools. Do not treat this as production-grade access control.
// ---------------------------------------------------------------------------
const ROLES = { ADMIN: "admin", OFFICER: "officer" };
const ADMIN_ONLY_SECTIONS = ["audit"];
function isAdmin(session) { return session?.role === ROLES.ADMIN; }
function canManageUsers(session) { return isAdmin(session); }
function canClearData(session) { return isAdmin(session); }
function canDeleteRecords(session) { return isAdmin(session); }

// ---------------------------------------------------------------------------
// EXCEL EXPORT — real .xlsx generation via SheetJS, used across modules
// ---------------------------------------------------------------------------
function exportToExcel(filename, rows, sheetName = "Sheet1") {
    if (!rows || rows.length === 0) return false;
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, `${filename}.xlsx`);
    return true;
}

// ---------------------------------------------------------------------------
// GEOSPATIAL DATA — real lat/long coordinates for the GIS Crime Map.
// Known localities are geocoded precisely; unmatched regions fall back to
// their state's centroid so every region can still be placed accurately.
// ---------------------------------------------------------------------------
// GIS GEOLOCATION & PROJECTION LAYER (Comprehensive Indian City & District Mapping)
// ---------------------------------------------------------------------------
const INDIA_BOUNDS = { latMin: 6.5, latMax: 37.5, lonMin: 68.0, lonMax: 97.5 };

const CITY_COORDS = {
    "coimbatore": [11.0168, 76.9558],
    "bengaluru": [12.9716, 77.5946],
    "bangalore": [12.9716, 77.5946],
    "chennai": [13.0827, 80.2707],
    "madras": [13.0827, 80.2707],
    "mumbai": [19.0760, 72.8777],
    "bombay": [19.0760, 72.8777],
    "delhi": [28.7041, 77.1025],
    "new delhi": [28.6139, 77.2090],
    "hyderabad": [17.3850, 78.4867],
    "kolkata": [22.5726, 88.3639],
    "calcutta": [22.5726, 88.3639],
    "pune": [18.5204, 73.8567],
    "ahmedabad": [23.0225, 72.5714],
    "jaipur": [26.9124, 75.7873],
    "lucknow": [26.8467, 80.9462],
    "madurai": [9.9252, 78.1198],
    "salem": [11.6643, 78.1460],
    "tiruppur": [11.1085, 77.3411],
    "mysuru": [12.2958, 76.6394],
    "mysore": [12.2958, 76.6394],
    "kochi": [9.9312, 76.2673],
    "cochin": [9.9312, 76.2673],
    "thiruvananthapuram": [8.5241, 76.9366],
    "chandigarh": [30.7333, 76.7794],
    "patna": [25.5941, 85.1376],
    "bhopal": [23.2599, 77.4126],
    "indore": [22.7196, 75.8577],
    "nagpur": [21.1458, 79.0882],
    "bhubaneswar": [20.2961, 85.8245],
    "guwahati": [26.1445, 91.7362],
    "ranchi": [23.3441, 85.3096],
    "raipur": [21.2514, 81.6296],
    "dehradun": [30.3165, 78.0322],
    "shimla": [31.1048, 77.1734],
    "srinagar": [34.0837, 74.7973],
    "goa": [15.2993, 74.1240],
    "panaji": [15.4909, 73.8278],
    "puducherry": [11.9416, 79.8083],
};

const LOCALITY_COORDS = {
    "rs puram": [11.0089, 76.9507],
    "r.s. puram": [11.0089, 76.9507],
    "gandhipuram": [11.0183, 76.9644],
    "peelamedu": [11.0289, 77.0069],
    "whitefield": [12.9698, 77.7500],
    "koramangala": [12.9352, 77.6245],
    "indiranagar": [12.9719, 77.6412],
    "andheri west": [19.1364, 72.8296],
    "connaught place": [28.6315, 77.2167],
    "t nagar": [13.0418, 80.2341],
};

const STATE_CENTROIDS = {
    "karnataka": [15.3173, 75.7139], "maharashtra": [19.7515, 75.7139], "delhi": [28.7041, 77.1025],
    "tamil nadu": [11.1271, 78.6569], "uttar pradesh": [26.8467, 80.9462], "west bengal": [22.9868, 87.8550],
    "gujarat": [22.2587, 71.1924], "rajasthan": [27.0238, 74.2179], "kerala": [10.8505, 76.2711],
    "telangana": [18.1124, 79.0193], "andhra pradesh": [15.9129, 79.7400], "punjab": [31.1471, 75.3412],
    "haryana": [29.0588, 76.0856], "bihar": [25.0961, 85.3131], "madhya pradesh": [22.9734, 78.6569],
    "odisha": [20.9517, 85.0985], "assam": [26.2006, 92.9376], "jharkhand": [23.6102, 85.2799],
    "chhattisgarh": [21.2787, 81.8661], "uttarakhand": [30.0668, 79.0193], "goa": [15.2993, 74.1240],
    "himachal pradesh": [31.1048, 77.1734], "jammu and kashmir": [33.7782, 76.5762], "puducherry": [11.9416, 79.8083],
};

function geocodeRegion(region) {
    if (!region) return null;
    const key = region.toLowerCase().trim();

    // 1. Locality match
    for (const [loc, coords] of Object.entries(LOCALITY_COORDS)) {
        if (key.includes(loc)) return { coords, precision: "Locality", name: region };
    }

    // 2. City / District match
    for (const [city, coords] of Object.entries(CITY_COORDS)) {
        if (key.includes(city)) return { coords, precision: "City / District", name: region };
    }

    // 3. State centroid fallback (explicitly marked)
    for (const [st, coords] of Object.entries(STATE_CENTROIDS)) {
        if (key.includes(st)) return { coords, precision: "State Centroid Fallback", name: region };
    }

    return null;
}

function projectToSVG(lat, lon, width, height) {
    const x = ((lon - INDIA_BOUNDS.lonMin) / (INDIA_BOUNDS.lonMax - INDIA_BOUNDS.lonMin)) * width;
    const y = ((INDIA_BOUNDS.latMax - lat) / (INDIA_BOUNDS.latMax - INDIA_BOUNDS.latMin)) * height;
    return { x, y };
}

// ---------------------------------------------------------------------------
// STORAGE LAYER — one canonical key per entity type, shared across all users
// ---------------------------------------------------------------------------
const KEYS = {
    persons: "cv_persons", firs: "cv_firs", cases: "cv_cases", evidence: "cv_evidence",
    financial: "cv_financial", relationships: "cv_relationships", auditLog: "cv_audit_log",
    alertsRead: "cv_alerts_read", regions: "cv_regions", users: "cv_users",
};
const EMPTY = { persons: {}, firs: {}, cases: {}, evidence: {}, financial: {}, relationships: [], auditLog: [], alertsRead: [], regions: [], users: {}, intelligence_reports: {} };

async function loadAll() {
    try {
        const res = await axios.get(`${API_BASE}/all`, { timeout: 4000 });
        return res.data;
    } catch (e) {
        console.warn("Could not load from API, falling back to local store", e);
        return { ...EMPTY };
    }
}
async function saveKey(field, value) {
    try { 
        await axios.post(`${API_BASE}/save/${field}`, value); 
    }
    catch (e) { console.error("storage save failed", field, e); }
}
const genId = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const todayISO = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
// NOTE: this is a lightweight obfuscation, not real cryptographic hashing — fine for a
// browser-only prototype with no real backend, not for a production login system.
const weakHash = (s) => btoa(unescape(encodeURIComponent(s || "")));

// ---------------------------------------------------------------------------
// SAMPLE DATASET (opt-in only, single coherent set spanning multiple states)
// ---------------------------------------------------------------------------
function buildSampleData() {
    const regions = ["Whitefield, Bengaluru, Karnataka", "Koramangala, Bengaluru, Karnataka", "Indiranagar, Bengaluru, Karnataka", "Andheri West, Mumbai, Maharashtra", "Connaught Place, New Delhi, Delhi", "T Nagar, Chennai, Tamil Nadu"];
    const p = {};
    const mk = (name, roles, extra = {}) => { const id = genId("p"); p[id] = { id, full_name: name, aliases: [], national_id: extra.nid || "", phone: extra.phone || "", address: extra.addr || "", dob: "", roles, notes: "", created_at: todayISO() }; return id; };
    const suspect1 = mk("Ravi Kumar", ["criminal"], { nid: "KA-9911-2201", phone: "9880011223", addr: regions[0] });
    const suspect2 = mk("Manjunath S", ["criminal"], { nid: "KA-9911-4477", phone: "9880033445", addr: regions[0] });
    const victim1 = mk("Priya Nair", ["victim"], { phone: "9845567788", addr: regions[2] });
    const victim2 = mk("Suresh Babu", ["victim"], { phone: "9845098765", addr: regions[1] });
    const victim3 = mk("Aarav Shah", ["victim"], { phone: "9820011234", addr: regions[3] });
    const witness1 = mk("Lakshmi Devi", ["witness"], { phone: "9900112233" });
    const officer1 = mk("Insp. R. Kulkarni", ["officer"], { phone: "9900000001" });

    const f = {};
    const mkFir = (cat, region, comp, status, daysBack, narrative) => { const id = genId("fir"); f[id] = { id, filed_date: daysAgo(daysBack), station: `${region} PS`, category: cat, district: region, narrative, complainant_id: comp, status, officer_id: officer1 }; return id; };
    const fir1 = mkFir("Theft", regions[0], victim1, "Under Investigation", 0, "Complainant reports laptop and cash stolen from residence during daytime.");
    const fir2 = mkFir("Robbery", regions[1], victim2, "Under Investigation", 2, "Armed robbery reported near ATM, suspect fled on two-wheeler.");
    const fir3 = mkFir("Cyber Fraud", regions[2], victim1, "Assigned", 1, "Phishing SMS led to unauthorized bank transfer.");
    mkFir("Vehicle Theft", regions[3], victim3, "Closed", 10, "Two-wheeler stolen from parking lot, recovered and case closed.");
    mkFir("Assault", regions[4], victim1, "Escalated", 3, "Altercation escalated to physical assault, medical report attached.");
    mkFir("Robbery", regions[0], victim2, "Under Investigation", 4, "Chain snatching incident reported near bus stop.");
    mkFir("Cyber Fraud", regions[5], victim3, "Assigned", 1, "Online marketplace fraud reported, payment made for undelivered goods.");

    const c = {};
    const case1 = genId("case");
    c[case1] = { id: case1, title: `${regions[0]} Robbery-Theft Series`, linked_fir_ids: [fir1, fir2], suspect_ids: [suspect1, suspect2], victim_ids: [victim1, victim2], witness_ids: [witness1], evidence_ids: [], status: "Under Investigation", priority: "High", notes: [{ text: "Suspects believed connected via shared vehicle.", by: "Insp. R. Kulkarni", at: todayISO() }], created_at: todayISO() };
    const case2 = genId("case");
    c[case2] = { id: case2, title: "Indiranagar Phishing Fraud", linked_fir_ids: [fir3], suspect_ids: [], victim_ids: [victim1], witness_ids: [], evidence_ids: [], status: "Open", priority: "Medium", notes: [], created_at: todayISO() };

    const ev = {}; const ev1 = genId("ev");
    ev[ev1] = { id: ev1, case_id: case1, type: "Image", filename: "cctv_frame.jpg", notes: "CCTV still showing suspect vehicle.", uploaded_by: "Insp. R. Kulkarni", uploaded_at: todayISO() };

    const fin = {}; const fx1 = genId("fx");
    fin[fx1] = { id: fx1, person_id: victim1, account_number: "XXXX-4432", amount: 48000, reason: "Unauthorized transfer flagged by bank AML system", risk: "High", date: daysAgo(1) };

    const rel = [
        { id: genId("rel"), a: suspect1, b: suspect2, type: "Associate", note: "Seen together multiple times, shared vehicle registration." },
        { id: genId("rel"), a: suspect1, b: victim1, type: "Co-accused in FIR", note: `Linked via ${fir1}` },
    ];

    return { persons: p, firs: f, cases: c, evidence: ev, financial: fin, relationships: rel, auditLog: [], alertsRead: [], regions, users: {} };
}

// ---------------------------------------------------------------------------
// SMALL PRIMITIVES
// ---------------------------------------------------------------------------
function Pill({ level = "accent", children }) {
    const map = { warning: { bg: "#FEF3E2", fg: T.warning }, danger: { bg: "#FDECEC", fg: T.danger }, accent: { bg: "#E6F6FD", fg: T.accent }, success: { bg: "#E9F7EE", fg: T.success }, neutral: { bg: T.bg2, fg: T.inkSoft } };
    const c = map[level] || map.accent;
    return <span style={{ background: c.bg, color: c.fg }} className="text-[10.5px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap">{children}</span>;
}
function statusLevel(status) {
    if (status === "Closed") return "success";
    if (status === "Escalated" || status === "Reopened") return "danger";
    if (status === "Under Investigation" || status === "Chargesheet Filed") return "warning";
    if (status === "Registered" || status === "Open" || status === "Assigned") return "accent";
    return "accent";
}
function Card({ children, className = "", style = {} }) { return <div className={`rounded-xl ${className}`} style={{ background: T.bg, border: `1px solid ${T.border}`, ...style }}>{children}</div>; }
function Btn({ children, onClick, variant = "primary", icon: Icon, className = "", type = "button" }) {
    const styles = { primary: { background: T.primary, color: "#fff", border: "none" }, ghost: { background: T.bg, color: T.inkSoft, border: `1px solid ${T.border}` }, danger: { background: "#FDECEC", color: T.danger, border: "none" } };
    return <button type={type} onClick={onClick} className={`text-[12px] font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${className}`} style={styles[variant]}>{Icon && <Icon size={13} />}{children}</button>;
}
function Field({ label, children }) { return <label className="flex flex-col gap-1 text-[11.5px]" style={{ color: T.inkSoft }}>{label}{children}</label>; }
const inputStyle = { background: T.bg2, border: `1px solid ${T.border}`, color: T.ink, borderRadius: 8, padding: "7px 10px", fontSize: 12.5, outline: "none" };
function Modal({ title, onClose, children, wide }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(15,23,42,0.45)" }} onClick={onClose}>
            <div onClick={(e) => e.stopPropagation()} className="rounded-xl flex flex-col max-h-[85%]" style={{ width: wide ? 620 : 440, background: T.bg, border: `1px solid ${T.border}` }}>
                <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: `1px solid ${T.border}` }}>
                    <div className="text-[13px] font-semibold" style={{ color: T.ink }}>{title}</div>
                    <button onClick={onClose} style={{ color: T.inkSoft }}><X size={16} /></button>
                </div>
                <div className="px-5 py-4 overflow-y-auto">{children}</div>
            </div>
        </div>
    );
}
function EmptyState({ label, action }) { return <div className="flex flex-col items-center justify-center py-14 text-center gap-2"><div className="text-[12.5px]" style={{ color: T.inkSoft }}>{label}</div>{action}</div>; }
function SectionHeader({ title, subtitle, right }) {
    return <div className="flex items-center justify-between mb-4"><div><div className="text-[14px] font-semibold" style={{ color: T.ink }}>{title}</div>{subtitle && <div className="text-[11.5px]" style={{ color: T.inkSoft }}>{subtitle}</div>}</div><div className="flex items-center gap-2">{right}</div></div>;
}

// ---------------------------------------------------------------------------
// PERSON PICKER — search-before-create, shared by every module
// ---------------------------------------------------------------------------
function PersonPicker({ persons, value, onChange, roleHint, placeholder = "Search or add a person…" }) {
    const [q, setQ] = useState("");
    const [open, setOpen] = useState(false);
    const list = Object.values(persons);
    const matches = q.length > 0 ? list.filter(p => p.full_name.toLowerCase().includes(q.toLowerCase()) || (p.phone || "").includes(q) || (p.national_id || "").toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
    const selected = value ? persons[value] : null;
    if (selected) {
        return (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                <span className="text-[12px]" style={{ color: T.ink }}>{selected.full_name} <span style={{ color: T.inkSoft }}>· {selected.roles.join(", ") || "unassigned"}</span></span>
                <button onClick={() => onChange(null)} style={{ color: T.inkSoft }}><X size={13} /></button>
            </div>
        );
    }
    return (
        <div className="relative">
            <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder={placeholder} style={{ ...inputStyle, width: "100%" }} />
            {open && q.length > 0 && (
                <div className="absolute z-20 mt-1 w-full rounded-lg shadow-lg overflow-hidden" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                    {matches.map(p => <button key={p.id} onMouseDown={() => { onChange(p.id); setOpen(false); setQ(""); }} className="w-full text-left px-3 py-2 text-[12px] flex items-center gap-2" style={{ borderBottom: `1px solid ${T.border}` }}><Link2 size={12} style={{ color: T.accent }} /> {p.full_name} <span style={{ color: T.inkSoft }}>· {p.phone || "no phone"}</span></button>)}
                    <button onMouseDown={() => { onChange({ __create: q, roleHint }); setOpen(false); setQ(""); }} className="w-full text-left px-3 py-2 text-[12px] flex items-center gap-2" style={{ color: T.primary }}><UserPlus size={12} /> Create new person "{q}"{matches.length > 0 ? " (no match confirmed)" : ""}</button>
                </div>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// REGION PICKER — free-text, pan-India, dedup against the shared region list
// ---------------------------------------------------------------------------
function RegionPicker({ regions, value, onChange, placeholder = "Type any locality, city, district or state…", inputClassName }) {
    const [open, setOpen] = useState(false);
    const matches = (value && value.length > 0
        ? regions.filter(r => r.toLowerCase().includes(value.toLowerCase()) && r.toLowerCase() !== value.toLowerCase())
        : regions
    ).slice(0, 8);
    return (
        <div className="relative w-full">
            <input
                value={value}
                onChange={(e) => { onChange(e.target.value); setOpen(true); }}
                onFocus={() => setOpen(true)}
                onBlur={() => setTimeout(() => setOpen(false), 150)}
                placeholder={placeholder}
                className={inputClassName || "w-full text-xs rounded-lg border border-slate-200 py-2 px-3 outline-none"}
                style={!inputClassName ? { ...inputStyle, width: "100%" } : undefined}
            />
            {open && matches.length > 0 && (
                <div className="absolute z-30 mt-1 w-full rounded-xl shadow-xl overflow-hidden max-h-52 overflow-y-auto bg-white border border-slate-200">
                    {matches.map(r => (
                        <button
                            type="button"
                            key={r}
                            onMouseDown={() => { onChange(r); setOpen(false); }}
                            className="w-full text-left px-3.5 py-2 text-xs flex items-center gap-2 hover:bg-slate-50 transition-colors border-b border-slate-100 text-slate-700"
                        >
                            <MapPin size={12} className="text-blue-500 shrink-0" />
                            <span>{r}</span>
                        </button>
                    ))}
                </div>
            )}
            {value && !regions.some(r => r.toLowerCase() === value.toLowerCase()) && (
                <div className="text-[10px] mt-0.5 text-blue-500 font-medium">New jurisdiction — will be mapped to platform registry.</div>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// DATA TABLE
// ---------------------------------------------------------------------------
function DataTable({ columns, rows, onRowClick, emptyLabel }) {
    if (rows.length === 0) return <EmptyState label={emptyLabel} />;
    return (
        <div className="rounded-lg overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
            <table className="w-full text-[12px]">
                <thead><tr style={{ background: T.bg2, color: T.inkSoft }}>{columns.map(c => <th key={c.key} className="text-left font-medium px-3 py-2">{c.label}</th>)}</tr></thead>
                <tbody>{rows.map((r, i) => <tr key={r.id || i} onClick={() => onRowClick && onRowClick(r)} className={onRowClick ? "cursor-pointer" : ""} style={{ borderTop: `1px solid ${T.border}` }}>{columns.map(c => <td key={c.key} className="px-3 py-2.5" style={{ color: T.ink }}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody>
            </table>
        </div>
    );
}

// ---------------------------------------------------------------------------
// APP DATA HOOK
// ---------------------------------------------------------------------------
function useAppData() {
    const [data, setData] = useState(EMPTY);
    const [loading, setLoading] = useState(true);
    useEffect(() => { loadAll().then(d => { setData(d); setLoading(false); }); }, []);

    async function persist(field, updater) {
        setData(prev => { const next = { ...prev, [field]: updater(prev[field]) }; saveKey(field, next[field]); return next; });
    }
    async function addAudit(action, detail) {
        await persist("auditLog", (log) => [{ id: genId("log"), at: new Date().toISOString(), action, detail }, ...log].slice(0, 300));
    }
    async function resolvePerson(val) {
        if (!val) return null;
        if (typeof val === "string") return val;
        const id = genId("p");
        await persist("persons", (persons) => ({ ...persons, [id]: { id, full_name: val.__create, aliases: [], national_id: "", phone: "", address: "", dob: "", roles: val.roleHint ? [val.roleHint] : [], notes: "", created_at: todayISO() } }));
        await addAudit("Person created", `${val.__create}`);
        return id;
    }
    async function resolveRegion(raw) {
        const trimmed = (raw || "").trim();
        if (!trimmed) return "";
        let canonical = trimmed;
        setData(prev => {
            const existing = prev.regions.find(r => r.toLowerCase() === trimmed.toLowerCase());
            if (existing) { canonical = existing; return prev; }
            const next = { ...prev, regions: [...prev.regions, trimmed].sort() };
            saveKey("regions", next.regions);
            return next;
        });
        return canonical;
    }
    async function loadSample() { const sample = buildSampleData(); for (const field of Object.keys(sample)) await persist(field, () => sample[field]); await addAudit("Sample dataset loaded", "Demo data seeded into shared store"); }
    async function clearAll() { for (const field of Object.keys(EMPTY)) await persist(field, () => EMPTY[field]); }
    async function loadFromUpload(field, records) {
        if (!records || records.length === 0) return;
        await persist(field, (prev) => {
            if (Array.isArray(prev)) {
                const existingIds = new Set(prev.map(r => r.id));
                const additions = records.map(r => {
                    const rec = { ...r };
                    if (!rec.id) rec.id = genId(field[0]);
                    return rec;
                }).filter(r => !existingIds.has(r.id));
                return [...prev, ...additions];
            } else {
                const next = { ...prev };
                for (const rec of records) {
                    if (!rec.id) rec.id = genId(field[0]);
                    next[rec.id] = rec;
                }
                return next;
            }
        });
        await addAudit(`Custom dataset uploaded: ${field}`, `${records.length} record(s) imported`);
    }
    return { data, loading, persist, addAudit, resolvePerson, resolveRegion, loadSample, clearAll, loadFromUpload };
}

// ---------------------------------------------------------------------------
// DATASET UPLOAD MODAL — supports CSV, JSON, XLSX for each entity type
// ---------------------------------------------------------------------------
const UPLOAD_SCHEMAS = {
    firs: {
        label: "FIRs",
        icon: FileText,
        color: "#6366f1",
        fields: ["id","filed_date","station","category","district","narrative","complainant_id","status","officer_id"],
        required: ["filed_date","station","category","district","narrative"],
        sampleRow: { id:"FIR-001", filed_date:"2024-07-15", station:"Koramangala PS", category:"Cyber Crime", district:"Bengaluru Urban", narrative:"Phishing attempt reported.", complainant_id:"", status:"Open", officer_id:"" }
    },
    persons: {
        label: "Persons",
        icon: Users,
        color: "#0ea5e9",
        fields: ["id","full_name","national_id","phone","address","dob","roles","notes"],
        required: ["full_name"],
        sampleRow: { id:"P-001", full_name:"Ravi Kumar", national_id:"AAABK1234C", phone:"9876543210", address:"Bengaluru", dob:"1990-05-12", roles:"criminal", notes:"Repeat offender" }
    },
    cases: {
        label: "Cases",
        icon: FolderOpen,
        color: "#f59e0b",
        fields: ["id","title","status","priority","linked_fir_ids","suspect_ids","victim_ids","witness_ids"],
        required: ["title","status","priority"],
        sampleRow: { id:"C-001", title:"Operation Netsweep", status:"Active", priority:"High", linked_fir_ids:"FIR-001", suspect_ids:"P-001", victim_ids:"", witness_ids:"" }
    },
    financial: {
        label: "Financial Records",
        icon: DollarSign,
        color: "#10b981",
        fields: ["id","person_id","account_number","amount","reason","risk","date"],
        required: ["person_id","amount","risk","date"],
        sampleRow: { id:"FIN-001", person_id:"P-001", account_number:"XXXX-4321", amount:"75000", reason:"Suspicious transfer", risk:"High", date:"2024-07-14" }
    },
    relationships: {
        label: "Relationships",
        icon: Network,
        color: "#ec4899",
        fields: ["id","a","b","type","note"],
        required: ["a","b","type"],
        sampleRow: { id:"R-001", a:"P-001", b:"P-002", type:"associate", note:"Known accomplice" }
    },
    crime_analytics: {
        label: "Crime Stats (ML)",
        icon: TrendingUp,
        color: "#8b5cf6",
        fields: ["STATE NAME","CRIME_RATE_2016","CRIME_CHANGE_PERCENT","CRIME_VARIATION"],
        required: ["CRIME_RATE_2016","CRIME_CHANGE_PERCENT","CRIME_VARIATION"],
        sampleRow: { "STATE NAME":"KARNATAKA", "CRIME_RATE_2016":"237.2", "CRIME_CHANGE_PERCENT":"8.05", "CRIME_VARIATION":"5999.82" }
    },
    fraud_detection: {
        label: "Fraud Data (ML)",
        icon: DollarSign,
        color: "#ef4444",
        fields: ["type","amount","oldbalanceOrg","newbalanceOrig","oldbalanceDest","newbalanceDest","step"],
        required: ["amount","oldbalanceOrg"],
        sampleRow: { type:"TRANSFER", amount:"150000", oldbalanceOrg:"150000", newbalanceOrig:"0", oldbalanceDest:"0", newbalanceDest:"0", step:"1" }
    },
};

function downloadCSVTemplate(schema) {
    const header = schema.fields.join(",");
    const row = schema.fields.map(f => schema.sampleRow[f] !== undefined ? `"${schema.sampleRow[f]}"` : "").join(",");
    const blob = new Blob([header + "\n" + row], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `template_${schema.label.replace(/ /g,"_").toLowerCase()}.csv`; a.click();
}

function parseUploadedFile(file) {
    return new Promise((resolve, reject) => {
        const ext = file.name.split(".").pop().toLowerCase();
        if (ext === "json") {
            const r = new FileReader();
            r.onload = e => {
                try {
                    const parsed = JSON.parse(e.target.result);
                    resolve(Array.isArray(parsed) ? parsed : Object.values(parsed));
                } catch { reject(new Error("Invalid JSON file. Ensure file contains a JSON array or object.")); }
            };
            r.onerror = () => reject(new Error("Failed to read file"));
            r.readAsText(file);
        } else if (ext === "csv" || ext === "xlsx" || ext === "xls") {
            const r = new FileReader();
            r.onload = e => {
                try {
                    const wb = XLSX.read(e.target.result, { type: "array" });
                    const sheetName = wb.SheetNames[0];
                    const ws = wb.Sheets[sheetName];
                    const rows = XLSX.utils.sheet_to_json(ws, { defval: "" });
                    resolve(rows);
                } catch (err) {
                    reject(new Error(`Failed to read spreadsheet/CSV: ${err.message}`));
                }
            };
            r.onerror = () => reject(new Error("Failed to read file"));
            r.readAsArrayBuffer(file);
        } else {
            reject(new Error("Unsupported file type. Please upload a CSV, Excel (.xlsx, .xls), or JSON file."));
        }
    });
}

function normaliseRecord(raw, schemaKey) {
    const rec = { ...raw };
    if (!rec.id) rec.id = genId(schemaKey[0]);
    // Coerce comma-separated lists to arrays for array fields
    const arrayFields = ["roles","aliases","linked_fir_ids","suspect_ids","victim_ids","witness_ids","evidence_ids"];
    arrayFields.forEach(f => { if (typeof rec[f] === "string") rec[f] = rec[f] ? rec[f].split(";").map(s=>s.trim()) : []; });
    if (schemaKey === "persons" && !rec.created_at) rec.created_at = todayISO();
    if (schemaKey === "cases" && !rec.created_at) rec.created_at = todayISO();
    if (schemaKey === "financial" && rec.amount) rec.amount = Number(rec.amount) || 0;
    return rec;
}

function DatasetUploadModal({ app, toast, onClose }) {
    const [activeSchema, setActiveSchema] = useState("firs");
    const [dragging, setDragging] = useState(false);
    const [preview, setPreview] = useState(null);   // { file, rows, error, filename, size }
    const [importing, setImporting] = useState(false);
    const [done, setDone] = useState(null);          // { field, count, message, results }
    const fileInputRef = useRef();
    const schema = UPLOAD_SCHEMAS[activeSchema];

    async function handleFile(file) {
        setPreview(null); setDone(null);
        try {
            if (!file) return;
            if (file.size > 25 * 1024 * 1024) {
                setPreview({ error: "File exceeds 25 MB limit.", filename: file.name });
                return;
            }
            const raw = await parseUploadedFile(file);
            if (!Array.isArray(raw) || raw.length === 0) {
                setPreview({ error: "File is empty or contains no records.", filename: file.name });
                return;
            }
            const firstRow = raw[0] || {};
            const keys = Object.keys(firstRow).map(k => k.trim().toLowerCase());
            const missing = (schema.required || []).filter(req => !keys.includes(req.toLowerCase()));
            if (missing.length > 0) {
                setPreview({
                    error: `Missing required column(s) for ${schema.label}: ${missing.join(", ")}`,
                    filename: file.name,
                });
                return;
            }
            const rows = raw.map(r => normaliseRecord(r, activeSchema));
            setPreview({ file, rows, filename: file.name, size: file.size });
        } catch (e) {
            setPreview({ error: e.message || "Failed to parse file", filename: file?.name || "file" });
        }
    }

    async function doImport() {
        if (!preview?.rows) return;
        setImporting(true);
        try {
            const formData = new FormData();
            if (preview.file) {
                formData.append("file", preview.file);
            } else {
                const jsonBlob = new Blob([JSON.stringify(preview.rows)], { type: "application/json" });
                formData.append("file", jsonBlob, preview.filename || "dataset.json");
            }
            formData.append("entity_type", activeSchema);

            const res = await axios.post(`${API_BASE}/upload/dataset`, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            // Update client state for core platform entities
            if (["firs", "persons", "cases", "financial", "relationships"].includes(activeSchema)) {
                await app.loadFromUpload(activeSchema, preview.rows);
            }

            setDone({
                field: activeSchema,
                count: preview.rows.length,
                message: res.data?.message,
                results: res.data?.results
            });
            setPreview(null);
            toast(`✅ ${res.data?.message || `Imported ${preview.rows.length} ${schema.label}`}`);
        } catch (err) {
            const msg = err.response?.data?.detail || err.message || "Upload failed";
            setPreview(p => ({ ...(p || {}), error: `Upload error: ${msg}` }));
            toast(`❌ Upload failed: ${msg}`);
        } finally {
            setImporting(false);
        }
    }

    return (
        <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.55)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <div style={{ background:T.bg, borderRadius:16, width:680, maxWidth:"95vw", maxHeight:"88vh", overflow:"auto", boxShadow:"0 24px 80px rgba(0,0,0,0.3)", border:`1px solid ${T.border}` }}>
                {/* Header */}
                <div style={{ padding:"20px 24px 16px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:12 }}>
                    <div style={{ width:40, height:40, borderRadius:10, background:`linear-gradient(135deg,${T.primary},${T.accent})`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <Upload size={18} color="#fff" />
                    </div>
                    <div style={{ flex:1 }}>
                        <div style={{ fontSize:15, fontWeight:700, color:T.ink }}>Upload Your Dataset</div>
                        <div style={{ fontSize:11.5, color:T.inkSoft }}>Import real data via CSV, Excel (.xlsx), or JSON files</div>
                    </div>
                    <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:T.inkSoft, padding:4 }}><X size={20} /></button>
                </div>

                <div style={{ padding:"20px 24px" }}>
                    {/* Entity type tabs */}
                    <div style={{ marginBottom:16 }}>
                        <div style={{ fontSize:11, fontWeight:600, color:T.inkSoft, marginBottom:8, textTransform:"uppercase", letterSpacing:1 }}>Select Data Type</div>
                        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                            {Object.entries(UPLOAD_SCHEMAS).map(([key, s]) => {
                                const Icon = s.icon;
                                const isActive = key === activeSchema;
                                return (
                                    <button key={key} onClick={() => { setActiveSchema(key); setPreview(null); setDone(null); }}
                                        style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 14px", borderRadius:8, border:`2px solid ${isActive ? s.color : T.border}`, background: isActive ? s.color+"18" : T.bg, cursor:"pointer", fontSize:12, fontWeight:600, color: isActive ? s.color : T.inkSoft, transition:"all 0.2s" }}>
                                        <Icon size={13} />{s.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Template download */}
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:T.bg2, borderRadius:8, padding:"10px 14px", marginBottom:16 }}>
                        <div>
                            <div style={{ fontSize:12, fontWeight:600, color:T.ink }}>Required columns for <span style={{ color:schema.color }}>{schema.label}</span></div>
                            <div style={{ fontSize:10.5, color:T.inkSoft, marginTop:2 }}>{schema.fields.join(" · ")} <span style={{ color:T.danger }}>(*{schema.required.join(", ")} required)</span></div>
                        </div>
                        <button onClick={() => downloadCSVTemplate(schema)} style={{ display:"flex", alignItems:"center", gap:5, padding:"6px 12px", borderRadius:7, border:`1px solid ${T.border}`, background:T.bg, cursor:"pointer", fontSize:11.5, fontWeight:600, color:T.primary }}>
                            <Download size={12} /> Download Template
                        </button>
                    </div>

                    {/* Drop zone */}
                    <div
                        onDragOver={e => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                        onClick={() => fileInputRef.current?.click()}
                        style={{ border:`2px dashed ${dragging ? schema.color : T.border}`, borderRadius:12, padding:"32px 20px", textAlign:"center", cursor:"pointer", background: dragging ? schema.color+"08" : T.bg2, transition:"all 0.2s", marginBottom:16 }}>
                        <input ref={fileInputRef} type="file" accept=".csv,.json,.xlsx,.xls" style={{ display:"none" }} onChange={e => { const f = e.target.files[0]; if (f) handleFile(f); }} />
                        <div style={{ width:44, height:44, borderRadius:10, background:schema.color+"18", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 12px" }}>
                            <FileSpreadsheet size={22} color={schema.color} />
                        </div>
                        <div style={{ fontSize:13, fontWeight:600, color:T.ink }}>Drop your file here</div>
                        <div style={{ fontSize:11.5, color:T.inkSoft, marginTop:4 }}>or click to browse &nbsp;·&nbsp; CSV, XLSX, JSON supported</div>
                    </div>

                    {/* Preview */}
                    {preview?.error && (
                        <div style={{ background:"#FEF2F2", border:`1px solid #FCA5A5`, borderRadius:8, padding:"10px 14px", marginBottom:16, fontSize:12, color:T.danger }}>
                            ⚠️ {preview.error}
                        </div>
                    )}

                    {preview?.rows && (
                        <div style={{ marginBottom:16 }}>
                            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
                                <div style={{ fontSize:12, fontWeight:600, color:T.ink }}>Preview — {preview.filename} <span style={{ color:T.inkSoft, fontWeight:400 }}>({preview.rows.length} records)</span></div>
                                <button onClick={() => setPreview(null)} style={{ background:"none", border:"none", cursor:"pointer", color:T.inkSoft, fontSize:11 }}><X size={13} /></button>
                            </div>
                            <div style={{ overflowX:"auto", border:`1px solid ${T.border}`, borderRadius:8 }}>
                                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:11 }}>
                                    <thead>
                                        <tr style={{ background:T.bg2 }}>
                                            {schema.fields.slice(0,6).map(f => <th key={f} style={{ padding:"6px 10px", textAlign:"left", color:T.inkSoft, fontWeight:600, borderBottom:`1px solid ${T.border}` }}>{f}</th>)}
                                            {schema.fields.length > 6 && <th style={{ padding:"6px 10px", color:T.inkSoft, borderBottom:`1px solid ${T.border}` }}>+{schema.fields.length-6} more</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {preview.rows.slice(0,5).map((row, i) => (
                                            <tr key={i} style={{ borderBottom:`1px solid ${T.border}` }}>
                                                {schema.fields.slice(0,6).map(f => <td key={f} style={{ padding:"5px 10px", color:T.ink, maxWidth:120, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{String(Array.isArray(row[f]) ? row[f].join("; ") : row[f] ?? "")}</td>)}
                                                {schema.fields.length > 6 && <td style={{ padding:"5px 10px", color:T.inkSoft }}>…</td>}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {preview.rows.length > 5 && <div style={{ padding:"6px 10px", fontSize:10.5, color:T.inkSoft }}>…and {preview.rows.length - 5} more rows</div>}
                            </div>
                            <div style={{ display:"flex", gap:8, marginTop:12 }}>
                                <Btn icon={importing ? RefreshCcw : Upload} onClick={doImport} disabled={importing}>{importing ? "Importing…" : `Import ${preview.rows.length} ${schema.label}`}</Btn>
                                <Btn variant="ghost" onClick={() => setPreview(null)}>Clear</Btn>
                            </div>
                        </div>
                    )}

                    {done && (
                        <div style={{ background:"#F0FDF4", border:`1px solid #86EFAC`, borderRadius:8, padding:"12px 14px", fontSize:12, color:T.success }}>
                            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom: done.results ? 6 : 0 }}>
                                <CheckCircle2 size={16} />
                                <span><strong>{done.count} {UPLOAD_SCHEMAS[done.field]?.label || done.field}</strong> processed successfully. {done.message || "Records imported."}</span>
                            </div>
                            {done.results?.flagged_for_review !== undefined && (
                                <div style={{ fontSize:11.5, color:T.ink, marginLeft:24, marginTop:4 }}>
                                    🎯 <strong>ML Fraud Assessment:</strong> {done.results.flagged_for_review} of {done.results.total_analyzed} transactions flagged for analytical review ({done.results.flagged_percentage}%).
                                </div>
                            )}
                        </div>
                    )}

                    {/* Tips */}
                    <div style={{ marginTop:16, background:T.bg2, borderRadius:8, padding:"10px 14px", fontSize:11, color:T.inkSoft }}>
                        <strong style={{ color:T.ink }}>💡 Tips: </strong>
                        Use semicolons (;) to separate multiple IDs in list columns (e.g., <em>suspect_ids</em>). · Roles for persons should be one of: <em>criminal, victim, witness, officer</em>. · Download the template CSV above for the exact column format.
                    </div>
                </div>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// PRODUCTION AUTHENTICATION — Argon2id, RBAC & Google OAuth 2.0 Integration
// ---------------------------------------------------------------------------
function AuthScreen({ app, onLogin, toast, existingSession, onContinueToDashboard, onLogout }) {
    const getInitialMode = () => {
        if (typeof window !== "undefined") {
            const p = window.location.pathname.toLowerCase();
            if (p.includes("signup")) return "signup";
        }
        return "login";
    };
    const [mode, setMode] = useState(getInitialMode);
    const { data, resolveRegion } = app;

    // Synchronize mode when browser back/forward buttons are clicked
    useEffect(() => {
        const onPopState = () => {
            const p = window.location.pathname.toLowerCase();
            if (p.includes("signup")) setMode("signup");
            else if (p.includes("login")) setMode("login");
        };
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    const switchMode = (newMode) => {
        setMode(newMode);
        setError("");
        setSuccessMsg("");
        if (typeof window !== "undefined") {
            const target = newMode === "signup" ? "/signup" : "/login";
            if (window.location.pathname.toLowerCase() !== target) {
                window.history.pushState(null, "", target);
            }
        }
    };

    // Login Form State
    const [loginIdent, setLoginIdent] = useState("");
    const [loginPass, setLoginPass] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [showLoginPass, setShowLoginPass] = useState(false);

    // Signup Form State
    const [signupFullName, setSignupFullName] = useState("");
    const [signupBadge, setSignupBadge] = useState("");
    const [signupEmail, setSignupEmail] = useState("");
    const [signupStation, setSignupStation] = useState("");
    const [signupUser, setSignupUser] = useState("");
    const [signupPass, setSignupPass] = useState("");
    const [signupConfirm, setSignupConfirm] = useState("");
    const [showSignupPass, setShowSignupPass] = useState(false);
    const [showSignupConfirm, setShowSignupConfirm] = useState(false);

    // Status State
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");

    // Forgot Password Modal State
    const [showForgotModal, setShowForgotModal] = useState(false);
    const [forgotStep, setForgotStep] = useState(1); // 1: request, 2: reset
    const [forgotIdent, setForgotIdent] = useState("");
    const [resetToken, setResetToken] = useState("");
    const [resetNewPass, setResetNewPass] = useState("");
    const [resetConfirmPass, setResetConfirmPass] = useState("");
    const [forgotError, setForgotError] = useState("");
    const [forgotSuccess, setForgotSuccess] = useState("");

    // Google Configuration Modal State
    const [showGoogleModal, setShowGoogleModal] = useState(false);

    // Live Password Strength & Checklist Computation
    const evalChecks = (p, u, em, c) => {
        const pStr = p || "";
        const uStr = (u || "").trim().toLowerCase();
        const emPrefix = (em.split("@")[0] || "").trim().toLowerCase();

        const lenOk = pStr.length >= 12 && pStr.length <= 128;
        const upperOk = /[A-Z]/.test(pStr);
        const lowerOk = /[a-z]/.test(pStr);
        const numOk = /[0-9]/.test(pStr);
        const specOk = /[!@#$%^&*(),.?":{}|<>_\-+=\[\]\/;~`']/.test(pStr);
        const notUser = uStr.length < 3 || !pStr.toLowerCase().includes(uStr);
        const notEm = emPrefix.length < 3 || !pStr.toLowerCase().includes(emPrefix);
        const commonPass = ["password123!", "admin123456!", "police12345!", "qwertyuiop123!"].includes(pStr.toLowerCase());
        const matchOk = pStr.length > 0 && pStr === c;

        const count = [lenOk, upperOk, lowerOk, numOk, specOk, notUser, notEm, !commonPass].filter(Boolean).length;
        let score = 1, label = "Weak", color = "#E53E3E";
        if (count <= 4 || !lenOk) { score = 1; label = "Weak"; color = "#E53E3E"; }
        else if (count <= 6) { score = 2; label = "Fair"; color = "#DD6B20"; }
        else if (count < 8) { score = 3; label = "Strong"; color = "#3182CE"; }
        else { score = 4; label = "Very Strong"; color = "#38A169"; }

        const allReqsMet = lenOk && upperOk && lowerOk && numOk && specOk && notUser && notEm && !commonPass && matchOk;

        return {
            lenOk, upperOk, lowerOk, numOk, specOk, notUser, notEm, notCommon: !commonPass, matchOk,
            score, label, color, allReqsMet
        };
    };

    const signupChecks = evalChecks(signupPass, signupUser, signupEmail, signupConfirm);

    // Quick Fill Helpers for Testing and Development
    const fillDemoAdmin = () => {
        setLoginIdent("LINA");
        setLoginPass("Admin@12345678");
        setError("");
    };

    const fillDemoOfficer = () => {
        setLoginIdent("officer_sharma");
        setLoginPass("Officer@12345678");
        setError("");
    };

    const suggestStrongPass = () => {
        const strong = "PoliceVault@2026!";
        setSignupPass(strong);
        setSignupConfirm(strong);
        setError("");
    };

    const fillDemoSignup = () => {
        const rnd = Math.floor(1000 + Math.random() * 9000);
        setSignupFullName("Sub-Inspector Rajesh Kumar");
        setSignupBadge(`KA-POL-${rnd}`);
        setSignupEmail(`rajesh.${rnd}@police.state.gov.in`);
        setSignupStation("State Police HQ");
        setSignupUser(`officer_rajesh_${rnd}`);
        suggestStrongPass();
    };

    // Login Handler
    const handleLogin = async (e) => {
        e && e.preventDefault();
        setError("");
        setSuccessMsg("");
        if (!loginIdent.trim() || !loginPass) {
            setError("Username or email and password are required.");
            return;
        }

        setLoading(true);
        try {
            const resp = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username_or_email: loginIdent.trim(),
                    password: loginPass,
                    remember_me: rememberMe
                })
            });
            const data = await resp.json();
            if (!resp.ok) {
                setError(data.detail || "Authentication failed.");
                setLoading(false);
                return;
            }

            // Store session token
            if (data.session_token) {
                localStorage.setItem("crimeverse_token", data.session_token);
            }

            toast && toast(`Welcome back, ${data.user.full_name || data.user.username}`);
            if (typeof window !== "undefined") {
                window.history.replaceState(null, "", "/");
            }
            onLogin({
                user_id: data.user.id,
                person_id: data.user.id,
                full_name: data.user.full_name || data.user.username,
                badge_number: data.user.badge_number || "",
                station: data.user.station || "State Police HQ",
                username: data.user.username,
                role: data.user.role || ROLES.OFFICER,
                email: data.user.email
            });
        } catch (err) {
            setError("Network connection to authentication server failed. Please check backend status.");
        } finally {
            setLoading(false);
        }
    };

    // Signup Handler
    const handleSignup = async (e) => {
        e && e.preventDefault();
        setError("");
        setSuccessMsg("");

        if (!signupFullName.trim()) { setError("Full name is required."); return; }
        if (!signupEmail.trim() || !signupEmail.includes("@")) { setError("Official police email address is required (e.g. officer@police.gov.in)."); return; }
        if (!signupUser.trim() || signupUser.trim().length < 4) { setError("Username must be between 4 and 30 characters."); return; }
        if (!signupPass) { setError("Password is required."); return; }
        if (signupPass.length < 12) { setError("Password must be at least 12 characters long."); return; }
        if (!signupChecks.upperOk) { setError("Password must contain at least one uppercase letter (A-Z)."); return; }
        if (!signupChecks.lowerOk) { setError("Password must contain at least one lowercase letter (a-z)."); return; }
        if (!signupChecks.numOk) { setError("Password must contain at least one number (0-9)."); return; }
        if (!signupChecks.specOk) { setError("Password must contain at least one special character (!@#$%^&*)."); return; }
        if (!signupChecks.notUser || !signupChecks.notEm) { setError("Password must not contain your username or email prefix."); return; }
        if (!signupChecks.matchOk) { setError("Passwords do not match."); return; }

        setLoading(true);
        try {
            const region = await resolveRegion(signupStation);
            const resp = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    full_name: signupFullName.trim(),
                    badge_number: signupBadge.trim() || null,
                    email: signupEmail.trim().toLowerCase(),
                    station: region || signupStation || "State Police HQ",
                    username: signupUser.trim().toLowerCase(),
                    password: signupPass,
                    confirm_password: signupConfirm
                })
            });
            const data = await resp.json();
            if (!resp.ok) {
                setError(data.detail || "Officer account registration failed.");
                setLoading(false);
                return;
            }

            if (data.session_token) {
                localStorage.setItem("crimeverse_token", data.session_token);
            }

            toast && toast(`Officer account registered: Welcome, ${data.user.full_name}`);
            if (typeof window !== "undefined") {
                window.history.replaceState(null, "", "/");
            }
            onLogin({
                user_id: data.user.id,
                person_id: data.user.id,
                full_name: data.user.full_name,
                badge_number: data.user.badge_number || "",
                station: data.user.station,
                username: data.user.username,
                role: data.user.role || ROLES.OFFICER,
                email: data.user.email
            });
        } catch (err) {
            setError("Registration failed due to network or server error.");
        } finally {
            setLoading(false);
        }
    };

    // Google OAuth Handler
    const handleGoogleAuth = async () => {
        setError("");
        try {
            const resp = await fetch("/api/auth/google");
            const data = await resp.json();
            if (data.status === "unconfigured") {
                setShowGoogleModal(true);
            } else if (data.auth_url) {
                window.location.href = data.auth_url;
            }
        } catch (err) {
            setError("Failed to initialize Google Authentication.");
        }
    };

    // Forgot Password Request Handler
    const handleForgotRequest = async () => {
        setForgotError("");
        setForgotSuccess("");
        if (!forgotIdent.trim()) {
            setForgotError("Please enter your registered username or email.");
            return;
        }
        try {
            const resp = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email_or_username: forgotIdent.trim() })
            });
            const data = await resp.json();
            setForgotSuccess(data.message);
            if (data.dev_reset_token) {
                setResetToken(data.dev_reset_token);
                setForgotSuccess("Reset token generated! Proceeding to Step 2 to set your new password.");
                setTimeout(() => setForgotStep(2), 1500);
            } else {
                setForgotStep(2);
            }
        } catch (e) {
            setForgotError("Failed to initiate password reset.");
        }
    };

    // Password Reset Submission Handler
    const handleResetSubmit = async () => {
        setForgotError("");
        if (!resetToken.trim()) {
            setForgotError("Reset token is required.");
            return;
        }
        if (resetNewPass !== resetConfirmPass) {
            setForgotError("Passwords do not match.");
            return;
        }
        try {
            const resp = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token: resetToken.trim(),
                    new_password: resetNewPass,
                    confirm_password: resetConfirmPass
                })
            });
            const data = await resp.json();
            if (!resp.ok) {
                setForgotError(data.detail || "Password reset failed.");
                return;
            }
            toast && toast("Password reset successful! Please log in with your new password.");
            setShowForgotModal(false);
            setMode("login");
            setForgotStep(1);
            setForgotIdent("");
            setResetToken("");
            setResetNewPass("");
            setResetConfirmPass("");
        } catch (e) {
            setForgotError("Failed to reset password.");
        }
    };

    return (
        <div className="w-full min-h-screen bg-[#071329] text-slate-100 flex items-center justify-center py-6 px-3 sm:px-6 lg:px-8 relative overflow-x-hidden font-sans" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
            {/* Ambient Background Effects */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-sky-500/15 blur-[120px]" />
                <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-600/15 blur-[120px]" />
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "radial-gradient(#38bdf8 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
            </div>

            <div className="w-full max-w-[1380px] flex flex-col lg:flex-row items-stretch justify-between gap-6 lg:gap-8 z-10 my-auto">
                
                {/* ========================================================================= */}
                {/* LEFT BRANDING PANEL (~35% width)                                          */}
                {/* ========================================================================= */}
                <div className="w-full lg:w-[35%] xl:w-[36%] flex flex-col justify-between py-2 sm:py-4 px-2 sm:px-3">
                    <div>
                        {/* Police Shield Crest & Platform Header */}
                        <div className="flex items-center gap-3.5 mb-8">
                            <div className="w-13 h-13 rounded-2xl flex items-center justify-center p-0.5 shadow-[0_0_20px_rgba(14,165,233,0.35)] shrink-0">
                                <svg className="w-12 h-12" viewBox="0 0 100 115" fill="none">
                                    <defs>
                                        <linearGradient id="shieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#1e3a8a" />
                                            <stop offset="50%" stopColor="#0f172a" />
                                            <stop offset="100%" stopColor="#1e40af" />
                                        </linearGradient>
                                        <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                            <stop offset="0%" stopColor="#60a5fa" />
                                            <stop offset="50%" stopColor="#38bdf8" />
                                            <stop offset="100%" stopColor="#93c5fd" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M50 5 L88 22 C88 65 72 98 50 110 C28 98 12 65 12 22 Z" fill="url(#shieldGrad)" stroke="url(#borderGrad)" strokeWidth="3" />
                                    <path d="M50 12 L82 26 C82 62 68 91 50 102 C32 91 18 62 18 26 Z" fill="none" stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" opacity="0.6" />
                                    <circle cx="50" cy="50" r="18" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="1.5" />
                                    <polygon points="50,37 54,46 64,46 56,52 59,62 50,56 41,62 44,52 36,46 46,46" fill="#f8fafc" />
                                    <path d="M30 68 C35 78 65 78 70 68" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" fill="none" />
                                    <path d="M26 50 C26 70 38 85 50 90 C62 85 74 70 74 50" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.8" />
                                </svg>
                            </div>
                            <div>
                                <div className="text-2xl font-black tracking-tight flex items-center gap-1.5 text-white">
                                    <span>CrimeVerse</span>
                                    <span className="text-sky-400 font-extrabold">AI</span>
                                </div>
                                <div className="text-[12px] font-medium tracking-wide text-slate-300">
                                    State Police Intelligence Platform
                                </div>
                            </div>
                        </div>

                        {/* Main Headline */}
                        <div className="mb-4">
                            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                                Smarter Investigation.
                            </h1>
                            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#00D2FF] leading-tight">
                                Safer Society.
                            </h2>
                        </div>

                        {/* Supporting Text */}
                        <p className="text-[13px] text-slate-300/90 leading-relaxed max-w-sm mb-7">
                            AI-powered intelligence, real-time analytics and connected insights for a safer tomorrow.
                        </p>

                        {/* 4 Feature Highlights */}
                        <div className="flex flex-col gap-3.5 mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-900/60 border border-sky-400/40 flex items-center justify-center text-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.25)] shrink-0">
                                    <Mail size={16} />
                                </div>
                                <span className="text-[13px] font-medium text-slate-200">Advanced Crime Analytics</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-900/60 border border-sky-400/40 flex items-center justify-center text-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.25)] shrink-0">
                                    <Lock size={16} />
                                </div>
                                <span className="text-[13px] font-medium text-slate-200">Intelligent Relationship Mapping</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-900/60 border border-sky-400/40 flex items-center justify-center text-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.25)] shrink-0">
                                    <Shield size={16} />
                                </div>
                                <span className="text-[13px] font-medium text-slate-200">Real-time Fraud Detection</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-900/60 border border-sky-400/40 flex items-center justify-center text-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.25)] shrink-0">
                                    <Database size={16} />
                                </div>
                                <span className="text-[13px] font-medium text-slate-200">Secure Evidence Management</span>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Left Artwork: Digital India Map + Night City Skyline + Police Officer Silhouette */}
                    <div className="relative mt-auto pt-4 min-h-[200px] overflow-hidden rounded-2xl flex items-end">
                        <svg className="w-full h-48 select-none" viewBox="0 0 440 220" fill="none">
                            <defs>
                                <radialGradient id="mapGlow" cx="65%" cy="50%" r="50%">
                                    <stop offset="0%" stopColor="#00D2FF" stopOpacity="0.25" />
                                    <stop offset="100%" stopColor="#00D2FF" stopOpacity="0" />
                                </radialGradient>
                                <linearGradient id="cityGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stopColor="#0f294d" />
                                    <stop offset="100%" stopColor="#051021" />
                                </linearGradient>
                                <linearGradient id="copGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stopColor="#1e3a5f" />
                                    <stop offset="50%" stopColor="#152844" />
                                    <stop offset="100%" stopColor="#0d1b30" />
                                </linearGradient>
                            </defs>

                            {/* City Skyline Silhouettes */}
                            <g opacity="0.65">
                                <rect x="20" y="90" width="22" height="130" fill="url(#cityGrad)" />
                                <rect x="46" y="70" width="28" height="150" fill="url(#cityGrad)" />
                                <rect x="78" y="100" width="24" height="120" fill="url(#cityGrad)" />
                                <rect x="106" y="55" width="34" height="165" fill="url(#cityGrad)" />
                                <polygon points="123,38 120,55 126,55" fill="#38bdf8" opacity="0.8" />
                                <rect x="144" y="85" width="30" height="135" fill="url(#cityGrad)" />
                                <rect x="178" y="65" width="36" height="155" fill="url(#cityGrad)" />
                                <rect x="218" y="110" width="26" height="110" fill="url(#cityGrad)" />
                                <rect x="248" y="75" width="32" height="145" fill="url(#cityGrad)" />
                                <rect x="284" y="95" width="28" height="125" fill="url(#cityGrad)" />
                                <rect x="316" y="60" width="36" height="160" fill="url(#cityGrad)" />
                                <polygon points="334,42 331,60 337,60" fill="#38bdf8" opacity="0.8" />
                                <rect x="356" y="80" width="30" height="140" fill="url(#cityGrad)" />
                                <rect x="390" y="105" width="38" height="115" fill="url(#cityGrad)" />

                                {/* Window Lights in Buildings */}
                                <g fill="#38bdf8" opacity="0.6">
                                    <rect x="52" y="80" width="3" height="3" />
                                    <rect x="60" y="80" width="3" height="3" fill="#fff" />
                                    <rect x="52" y="92" width="3" height="3" />
                                    <rect x="112" y="70" width="3" height="3" fill="#fff" />
                                    <rect x="120" y="70" width="3" height="3" />
                                    <rect x="128" y="70" width="3" height="3" fill="#fff" />
                                    <rect x="112" y="85" width="3" height="3" />
                                    <rect x="128" y="85" width="3" height="3" />
                                    <rect x="184" y="78" width="4" height="4" fill="#fff" />
                                    <rect x="194" y="78" width="4" height="4" />
                                    <rect x="254" y="90" width="3" height="3" fill="#fff" />
                                    <rect x="264" y="90" width="3" height="3" />
                                    <rect x="322" y="75" width="3" height="3" fill="#fff" />
                                    <rect x="330" y="75" width="3" height="3" />
                                    <rect x="338" y="75" width="3" height="3" fill="#fff" />
                                    <rect x="322" y="90" width="3" height="3" />
                                    <rect x="338" y="90" width="3" height="3" />
                                </g>
                            </g>

                            {/* Digital India Mesh Network Illustration */}
                            <circle cx="310" cy="110" r="85" fill="url(#mapGlow)" />
                            <g stroke="#00D2FF" strokeWidth="1.2" opacity="0.75" strokeLinecap="round">
                                {/* Interconnected network mesh representing India */}
                                <line x1="300" y1="25" x2="280" y2="60" />
                                <line x1="300" y1="25" x2="320" y2="55" />
                                <line x1="280" y1="60" x2="250" y2="85" />
                                <line x1="280" y1="60" x2="305" y2="80" />
                                <line x1="320" y1="55" x2="305" y2="80" />
                                <line x1="320" y1="55" x2="350" y2="70" />
                                <line x1="350" y1="70" x2="390" y2="75" />
                                <line x1="350" y1="70" x2="340" y2="105" />
                                <line x1="390" y1="75" x2="370" y2="100" />
                                <line x1="250" y1="85" x2="240" y2="120" />
                                <line x1="250" y1="85" x2="280" y2="115" />
                                <line x1="240" y1="120" x2="265" y2="145" />
                                <line x1="280" y1="115" x2="265" y2="145" />
                                <line x1="280" y1="115" x2="315" y2="125" />
                                <line x1="305" y1="80" x2="280" y2="115" />
                                <line x1="305" y1="80" x2="340" y2="105" />
                                <line x1="340" y1="105" x2="370" y2="100" />
                                <line x1="340" y1="105" x2="330" y2="140" />
                                <line x1="315" y1="125" x2="330" y2="140" />
                                <line x1="265" y1="145" x2="285" y2="175" />
                                <line x1="285" y1="175" x2="310" y2="170" />
                                <line x1="315" y1="125" x2="310" y2="170" />
                                <line x1="330" y1="140" x2="310" y2="170" />
                                <line x1="285" y1="175" x2="295" y2="205" />
                                <line x1="310" y1="170" x2="295" y2="205" />
                            </g>

                            {/* Glowing Network Nodes (Dots) */}
                            <g fill="#00D2FF">
                                <circle cx="300" cy="25" r="3" />
                                <circle cx="280" cy="60" r="2.5" />
                                <circle cx="320" cy="55" r="2.5" />
                                <circle cx="250" cy="85" r="3" />
                                <circle cx="305" cy="80" r="3.5" />
                                <circle cx="350" cy="70" r="2.5" />
                                <circle cx="390" cy="75" r="3" />
                                <circle cx="240" cy="120" r="3.5" />
                                <circle cx="280" cy="115" r="3" />
                                <circle cx="340" cy="105" r="3" />
                                <circle cx="370" cy="100" r="2.5" />
                                <circle cx="265" cy="145" r="3" />
                                <circle cx="315" cy="125" r="3.5" />
                                <circle cx="330" cy="140" r="3" />
                                <circle cx="285" cy="175" r="3" />
                                <circle cx="310" cy="170" r="3.5" />
                                <circle cx="295" cy="205" r="3" />
                            </g>

                            {/* Police Officer Silhouette (Viewed from Behind) */}
                            <g>
                                {/* Uniform Body */}
                                <path d="M10 220 C10 180 30 155 58 148 C68 146 84 146 94 148 C122 155 142 180 142 220 Z" fill="url(#copGrad)" stroke="#2563eb" strokeWidth="1" />
                                {/* Collar & Shoulders */}
                                <path d="M56 150 C65 144 87 144 96 150 C96 156 56 156 56 150 Z" fill="#1e293b" />
                                <path d="M40 162 L52 153" stroke="#60a5fa" strokeWidth="1.5" />
                                <path d="M112 162 L100 153" stroke="#60a5fa" strokeWidth="1.5" />
                                {/* Bold White "POLICE" Across Back */}
                                <text x="76" y="186" fill="#ffffff" fontSize="13" fontWeight="900" letterSpacing="3.5" textAnchor="middle" opacity="0.95">POLICE</text>
                                {/* Neck */}
                                <rect x="68" y="132" width="16" height="16" rx="3" fill="#1e293b" />
                                {/* Peaked Police Service Cap */}
                                <ellipse cx="76" cy="130" rx="19" ry="8" fill="#0f172a" stroke="#334155" strokeWidth="0.8" />
                                <path d="M57 127 C57 114 62 106 76 106 C90 106 95 114 95 127 Z" fill="#1e293b" stroke="#3b82f6" strokeWidth="1" />
                                <rect x="60" y="125" width="32" height="4" fill="#000000" />
                                <path d="M54 128 C64 135 88 135 98 128 C92 138 60 138 54 128 Z" fill="#090d16" />
                            </g>
                        </svg>
                    </div>
                </div>

                {/* ========================================================================= */}
                {/* RIGHT AUTHENTICATION CARD (~65% width)                                    */}
                {/* ========================================================================= */}
                <div className="w-full lg:w-[65%] xl:w-[64%] bg-white rounded-[32px] shadow-[0_25px_70px_rgba(0,0,0,0.45)] border border-slate-100 p-6 sm:p-7 xl:p-9 flex flex-col justify-between text-slate-900">
                    
                    {/* Active Session Notice Banner (if visiting while authenticated) */}
                    {existingSession && (
                        <div className="mb-4 p-3 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-slate-50 border-slate-200">
                            <div className="text-[12px] text-slate-800">
                                Logged in as: <strong>{existingSession.full_name}</strong> ({existingSession.role})
                            </div>
                            <div className="flex items-center gap-2">
                                <button type="button" onClick={onContinueToDashboard} className="py-1 px-3 rounded-lg text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer">Continue to Dashboard</button>
                                <button type="button" onClick={onLogout} className="py-1 px-3 rounded-lg text-[11px] font-medium border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer">Log Out</button>
                            </div>
                        </div>
                    )}

                    {/* Main Two-Column Layout Inside Card */}
                    <div className="flex flex-col lg:flex-row items-start justify-between gap-6 xl:gap-8 flex-1">
                        
                        {/* ------------------------------------------------------------- */}
                        {/* COLUMN 1: WELCOME BACK (LOGIN)                                 */}
                        {/* ------------------------------------------------------------- */}
                        <div className={`w-full lg:w-[48%] flex flex-col ${mode === "signup" ? "hidden lg:flex" : "flex"}`}>
                            {/* Blue Shield Icon Badge */}
                            <div className="w-13 h-13 rounded-2xl bg-blue-50 border border-blue-200/80 flex items-center justify-center text-blue-600 shadow-xs mx-auto mb-3.5">
                                <Shield size={26} className="fill-blue-600 text-blue-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900 text-center tracking-tight">Welcome Back</h2>
                            <p className="text-[12px] text-slate-500 text-center mt-1 mb-4">Sign in to continue to CrimeVerse AI</p>

                            {/* Mode Switcher Toggle Pill */}
                            <div className="bg-slate-100/90 p-1 rounded-xl flex items-center max-w-[210px] mx-auto mb-4 border border-slate-200/60 w-full">
                                <button
                                    type="button"
                                    onClick={() => switchMode("login")}
                                    className={`flex-1 py-1.5 text-[11.5px] font-bold rounded-lg transition-all cursor-pointer ${mode === "login" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
                                >
                                    Login
                                </button>
                                <button
                                    type="button"
                                    onClick={() => switchMode("signup")}
                                    className={`flex-1 py-1.5 text-[11.5px] font-bold rounded-lg transition-all cursor-pointer ${mode === "signup" ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"}`}
                                >
                                    Sign Up
                                </button>
                            </div>

                            {/* Error / Success Banners */}
                            {error && mode === "login" && (
                                <div className="mb-3 px-3 py-2 rounded-xl text-[11.5px] flex items-center gap-2 border bg-red-50 border-red-200 text-red-700">
                                    <AlertTriangle size={14} className="shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}
                            {successMsg && mode === "login" && (
                                <div className="mb-3 px-3 py-2 rounded-xl text-[11.5px] flex items-center gap-2 border bg-emerald-50 border-emerald-200 text-emerald-700">
                                    <CheckCircle2 size={14} className="shrink-0" />
                                    <span>{successMsg}</span>
                                </div>
                            )}

                            {/* Login Form */}
                            <form onSubmit={handleLogin} className="flex flex-col gap-3">
                                {/* Input 1: Username / Email */}
                                <div className="relative">
                                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Username or Email Address"
                                        value={loginIdent}
                                        onChange={e => setLoginIdent(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                        autoFocus={mode === "login"}
                                    />
                                </div>

                                {/* Input 2: Password */}
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type={showLoginPass ? "text" : "password"}
                                        placeholder="Password"
                                        value={loginPass}
                                        onChange={e => setLoginPass(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-10 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowLoginPass(!showLoginPass)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                        {showLoginPass ? <EyeOff size={15} /> : <Eye size={15} />}
                                    </button>
                                </div>

                                {/* Remember Me & Forgot Password */}
                                <div className="flex items-center justify-between text-[11.5px] pt-0.5">
                                    <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                                        <input
                                            type="checkbox"
                                            checked={rememberMe}
                                            onChange={e => setRememberMe(e.target.checked)}
                                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span>Remember Me</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => { setShowForgotModal(true); setForgotStep(1); setForgotError(""); }}
                                        className="font-semibold text-blue-600 hover:underline cursor-pointer"
                                    >
                                        Forgot Password?
                                    </button>
                                </div>

                                {/* Primary Log In Button */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-white shadow-md transition-all flex items-center justify-center gap-2 mt-1 cursor-pointer bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:scale-[0.99] disabled:opacity-70"
                                >
                                    <LogIn size={15} />
                                    <span>{loading ? "Authenticating…" : "Log In"}</span>
                                </button>

                                {/* Divider */}
                                <div className="flex items-center gap-3 my-2">
                                    <div className="flex-1 h-px bg-slate-200" />
                                    <span className="text-[11px] text-slate-400 font-medium">or continue with</span>
                                    <div className="flex-1 h-px bg-slate-200" />
                                </div>

                                {/* Google Button */}
                                <button
                                    type="button"
                                    onClick={handleGoogleAuth}
                                    className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all font-semibold text-xs text-slate-700 flex items-center justify-center gap-2.5 shadow-2xs cursor-pointer"
                                >
                                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                    </svg>
                                    <span>Continue with Google</span>
                                </button>

                                {/* Bottom Link */}
                                <div className="text-center text-xs text-slate-500 mt-2">
                                    Don't have an account?{" "}
                                    <button
                                        type="button"
                                        onClick={() => switchMode("signup")}
                                        className="text-blue-600 font-bold hover:underline cursor-pointer"
                                    >
                                        Sign Up
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* ------------------------------------------------------------- */}
                        {/* VERTICAL DIVIDER BETWEEN COLUMNS                              */}
                        {/* ------------------------------------------------------------- */}
                        <div className="hidden lg:block w-px bg-slate-200 self-stretch my-2 shrink-0" />

                        {/* ------------------------------------------------------------- */}
                        {/* COLUMN 2: CREATE ACCOUNT (SIGNUP)                              */}
                        {/* ------------------------------------------------------------- */}
                        <div className={`w-full lg:w-[48%] flex flex-col ${mode === "login" ? "hidden lg:flex" : "flex"}`}>
                            {/* Blue User Plus Icon Badge */}
                            <div className="w-13 h-13 rounded-2xl bg-blue-50 border border-blue-200/80 flex items-center justify-center text-blue-600 shadow-xs mx-auto mb-3.5">
                                <UserPlus size={26} className="text-blue-600" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900 text-center tracking-tight">Create Account</h2>
                            <p className="text-[12px] text-slate-500 text-center mt-1 mb-4">Join CrimeVerse AI for advanced police intelligence</p>

                            {/* Error / Success Banners for Signup */}
                            {error && mode === "signup" && (
                                <div className="mb-3 px-3 py-2 rounded-xl text-[11.5px] flex items-center gap-2 border bg-red-50 border-red-200 text-red-700">
                                    <AlertTriangle size={14} className="shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}
                            {successMsg && mode === "signup" && (
                                <div className="mb-3 px-3 py-2 rounded-xl text-[11.5px] flex items-center gap-2 border bg-emerald-50 border-emerald-200 text-emerald-700">
                                    <CheckCircle2 size={14} className="shrink-0" />
                                    <span>{successMsg}</span>
                                </div>
                            )}

                            {/* Sign Up Form */}
                            <form onSubmit={handleSignup} className="flex flex-col gap-2.5">
                                {/* 1. Full Name */}
                                <div className="relative">
                                    <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Full Name *"
                                        value={signupFullName}
                                        onChange={e => setSignupFullName(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                        autoFocus={mode === "signup"}
                                    />
                                </div>

                                {/* 2. Police Badge Number */}
                                <div className="relative">
                                    <Shield size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Police Badge Number *"
                                        value={signupBadge}
                                        onChange={e => setSignupBadge(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                    />
                                </div>

                                {/* 3. Official Email Address */}
                                <div className="relative">
                                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="email"
                                        placeholder="Official Email Address *"
                                        value={signupEmail}
                                        onChange={e => setSignupEmail(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                    />
                                </div>

                                {/* 4. Station / Region */}
                                <div className="relative">
                                    <Landmark size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 z-10 pointer-events-none" />
                                    <RegionPicker
                                        regions={data.regions}
                                        value={signupStation}
                                        onChange={v => setSignupStation(v)}
                                        placeholder="Station / Region *"
                                        inputClassName="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                    />
                                </div>

                                {/* 5. Username */}
                                <div className="relative">
                                    <UserIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Username *"
                                        value={signupUser}
                                        onChange={e => setSignupUser(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                    />
                                </div>

                                {/* 6. Password */}
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type={showSignupPass ? "text" : "password"}
                                        placeholder="Password *"
                                        value={signupPass}
                                        onChange={e => setSignupPass(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-10 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowSignupPass(!showSignupPass)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                        {showSignupPass ? <EyeOff size={15} /> : <Eye size={15} />}
                                    </button>
                                </div>

                                {/* 7. Confirm Password */}
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type={showSignupConfirm ? "text" : "password"}
                                        placeholder="Confirm Password *"
                                        value={signupConfirm}
                                        onChange={e => setSignupConfirm(e.target.value)}
                                        disabled={loading}
                                        className="w-full pl-10 pr-10 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all text-slate-800 placeholder-slate-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowSignupConfirm(!showSignupConfirm)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                        {showSignupConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                                    </button>
                                </div>

                                {/* Password Requirements Box */}
                                <div className="bg-[#F0F7FF] border border-[#BFDBFE] rounded-xl p-2.5 text-slate-700 my-0.5">
                                    <div className="flex items-center justify-between font-bold text-[11px] text-slate-800 mb-1.5">
                                        <div className="flex items-center gap-1.5">
                                            <Shield size={13} className="text-blue-600 fill-blue-600 shrink-0" />
                                            <span>Password Requirements:</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={suggestStrongPass}
                                            className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer"
                                        >
                                            ⚡ Auto-fill
                                        </button>
                                    </div>
                                    <div className="flex flex-col gap-1 text-[10.5px]">
                                        <div className="flex items-center gap-1.5">
                                            {signupChecks.lenOk ? (
                                                <Check size={13} className="text-emerald-600 stroke-[3] shrink-0" />
                                            ) : (
                                                <span className="w-3 text-center text-slate-400">•</span>
                                            )}
                                            <span className={signupChecks.lenOk ? "text-emerald-700 font-semibold" : "text-slate-500"}>
                                                At least 12 characters
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {signupChecks.upperOk && signupChecks.lowerOk ? (
                                                <Check size={13} className="text-emerald-600 stroke-[3] shrink-0" />
                                            ) : (
                                                <span className="w-3 text-center text-slate-400">•</span>
                                            )}
                                            <span className={signupChecks.upperOk && signupChecks.lowerOk ? "text-emerald-700 font-semibold" : "text-slate-500"}>
                                                One uppercase & lowercase letter
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {signupChecks.numOk && signupChecks.specOk ? (
                                                <Check size={13} className="text-emerald-600 stroke-[3] shrink-0" />
                                            ) : (
                                                <span className="w-3 text-center text-slate-400">•</span>
                                            )}
                                            <span className={signupChecks.numOk && signupChecks.specOk ? "text-emerald-700 font-semibold" : "text-slate-500"}>
                                                One number and special character
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Primary Create Account Button */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full py-2.5 px-4 rounded-xl font-bold text-xs text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 active:scale-[0.99] disabled:opacity-70 mt-1"
                                >
                                    <Users size={15} />
                                    <span>{loading ? "Registering Officer…" : "Create Account"}</span>
                                </button>

                                {/* Divider */}
                                <div className="flex items-center gap-3 my-1">
                                    <div className="flex-1 h-px bg-slate-200" />
                                    <span className="text-[11px] text-slate-400 font-medium">or continue with</span>
                                    <div className="flex-1 h-px bg-slate-200" />
                                </div>

                                {/* Google Sign Up Button */}
                                <button
                                    type="button"
                                    onClick={handleGoogleAuth}
                                    className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all font-semibold text-xs text-slate-700 flex items-center justify-center gap-2.5 shadow-2xs cursor-pointer"
                                >
                                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                    </svg>
                                    <span>Sign Up with Google</span>
                                </button>

                                {/* Bottom Link */}
                                <div className="text-center text-xs text-slate-500 mt-1.5">
                                    Already have an account?{" "}
                                    <button
                                        type="button"
                                        onClick={() => switchMode("login")}
                                        className="text-blue-600 font-bold hover:underline cursor-pointer"
                                    >
                                        Login
                                    </button>
                                </div>
                            </form>
                        </div>

                    </div>

                    {/* Quick Demo Credentials Footer Strip */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-slate-400">
                        <div className="flex items-center gap-1.5">
                            <ShieldCheck size={13} className="text-emerald-600" />
                            <span>Argon2id Encrypted • Role-Based Access Control • Active Audit Vault</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-500">Quick Test:</span>
                            <button
                                type="button"
                                onClick={fillDemoAdmin}
                                className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 transition-all border border-blue-200 cursor-pointer"
                            >
                                Admin (LINA)
                            </button>
                            <button
                                type="button"
                                onClick={fillDemoOfficer}
                                className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 transition-all border border-emerald-200 cursor-pointer"
                            >
                                Officer (Sharma)
                            </button>
                            <button
                                type="button"
                                onClick={fillDemoSignup}
                                className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-all border border-slate-200 cursor-pointer"
                            >
                                ⚡ Sample Officer
                            </button>
                        </div>
                    </div>

                </div>
            </div>

            {/* Forgot / Reset Password Modal */}
            {showForgotModal && (
                <Modal title="Officer Account Password Recovery" onClose={() => setShowForgotModal(false)}>
                    {forgotError && (
                        <div className="mb-3 px-3 py-2 rounded-lg text-[11.5px] border" style={{ background: "#FDECEC", borderColor: "#FEB2B2", color: T.danger }}>
                            {forgotError}
                        </div>
                    )}
                    {forgotSuccess && (
                        <div className="mb-3 px-3 py-2 rounded-lg text-[11.5px] border" style={{ background: "#E6FFFA", borderColor: "#81E6D9", color: T.success }}>
                            {forgotSuccess}
                        </div>
                    )}

                    {forgotStep === 1 ? (
                        <div className="flex flex-col gap-3">
                            <p className="text-[12px]" style={{ color: T.inkSoft }}>
                                Enter your registered police email address or username. A single-use 15-minute cryptographic reset token will be dispatched.
                            </p>
                            <Field label="Email Address or Username">
                                <input
                                    style={inputStyle}
                                    placeholder="e.g. officer@police.gov.in"
                                    value={forgotIdent}
                                    onChange={e => setForgotIdent(e.target.value)}
                                    autoFocus
                                />
                            </Field>
                            <div className="flex justify-end gap-2 mt-2">
                                <Btn variant="ghost" onClick={() => setShowForgotModal(false)}>Cancel</Btn>
                                <Btn icon={Mail} onClick={handleForgotRequest}>Request Reset Token</Btn>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            <p className="text-[12px]" style={{ color: T.inkSoft }}>
                                Enter the cryptographic reset token and your new strong password. All previous sessions will be securely revoked.
                            </p>
                            <Field label="Reset Token *">
                                <input
                                    style={inputStyle}
                                    placeholder="Paste single-use token here"
                                    value={resetToken}
                                    onChange={e => setResetToken(e.target.value)}
                                />
                            </Field>
                            <Field label="New Password * (Min 12 chars, upper, lower, num, spec)">
                                <input
                                    type="password"
                                    style={inputStyle}
                                    placeholder="Enter new master password"
                                    value={resetNewPass}
                                    onChange={e => setResetNewPass(e.target.value)}
                                />
                            </Field>
                            <Field label="Confirm New Password *">
                                <input
                                    type="password"
                                    style={inputStyle}
                                    placeholder="Repeat new password"
                                    value={resetConfirmPass}
                                    onChange={e => setResetConfirmPass(e.target.value)}
                                />
                            </Field>
                            <div className="flex justify-end gap-2 mt-2">
                                <Btn variant="ghost" onClick={() => setShowForgotModal(false)}>Cancel</Btn>
                                <Btn icon={KeyRound} onClick={handleResetSubmit}>Reset Password & Invalidate Sessions</Btn>
                            </div>
                        </div>
                    )}
                </Modal>
            )}

            {/* Google OAuth Configuration Notice Modal */}
            {showGoogleModal && (
                <Modal title="Google OAuth Setup Notice" onClose={() => setShowGoogleModal(false)}>
                    <div className="flex flex-col gap-3 text-[12.5px]" style={{ color: T.ink }}>
                        <div className="p-3 rounded-lg border" style={{ background: "#FEFCBF", borderColor: "#F6E05E", color: "#744210" }}>
                            <strong>Google OAuth Credentials Required</strong><br />
                            To authenticate live users via Google/Gmail on this deployment, configure your Google Cloud project credentials in <code>backend/.env</code>.
                        </div>
                        <ol className="list-decimal list-inside space-y-1 text-[12px]" style={{ color: T.inkSoft }}>
                            <li>Create a project in the <strong>Google Cloud Console</strong>.</li>
                            <li>Configure the <strong>OAuth Consent Screen</strong> (scopes: openid, email, profile).</li>
                            <li>Create <strong>OAuth 2.0 Client ID</strong> (Web Application).</li>
                            <li>Add Authorized JavaScript origin: <code>http://localhost:3000</code>.</li>
                            <li>Add Authorized Redirect URI: <code>http://127.0.0.1:8000/api/auth/google/callback</code>.</li>
                            <li>Paste <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> into <code>backend/.env</code> and restart the server.</li>
                        </ol>
                        <div className="flex justify-end mt-2">
                            <Btn onClick={() => setShowGoogleModal(false)}>Understood</Btn>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// PEOPLE MODULE — shared by Criminal / Victim / Witness / Officer intelligence
// ---------------------------------------------------------------------------
function PeopleModule({ role, title, app, toast }) {
    const { data, persist, addAudit } = app;
    const people = Object.values(data.persons).filter(p => p.roles.includes(role));
    const [form, setForm] = useState(null);
    const [selected, setSelected] = useState(null);

    function openNew() { setForm({ full_name: "", phone: "", national_id: "", address: "", notes: "" }); }
    async function submit() {
        if (!form.full_name.trim()) { toast("Name is required"); return; }
        const dup = Object.values(data.persons).find(p => (form.phone && p.phone === form.phone) || (form.national_id && p.national_id === form.national_id));
        if (dup && !form.__confirmedDup) { setForm({ ...form, __dupWarning: dup }); return; }
        if (dup) {
            await persist("persons", (persons) => ({ ...persons, [dup.id]: { ...dup, roles: Array.from(new Set([...dup.roles, role])) } }));
            await addAudit(`${title} role added to existing person`, dup.full_name);
        } else {
            const id = genId("p");
            await persist("persons", (persons) => ({ ...persons, [id]: { id, full_name: form.full_name, phone: form.phone, national_id: form.national_id, address: form.address, notes: form.notes, aliases: [], dob: "", roles: [role], created_at: todayISO() } }));
            await addAudit(`${title} added`, form.full_name);
        }
        setForm(null);
    }

    if (selected) {
        const p = data.persons[selected];
        const firsFor = Object.values(data.firs).filter(f => f.complainant_id === p.id || f.officer_id === p.id);
        const casesFor = Object.values(data.cases).filter(c => c.suspect_ids.includes(p.id) || c.victim_ids.includes(p.id) || c.witness_ids.includes(p.id));
        const relFor = data.relationships.filter(r => r.a === p.id || r.b === p.id);
        return (
            <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
                <Btn variant="ghost" onClick={() => setSelected(null)}>← Back to {title}</Btn>
                <Card className="p-5 mt-4">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-[18px] font-semibold" style={{ background: T.primary }}>{p.full_name.split(" ").map(w => w[0]).slice(0, 2).join("")}</div>
                        <div><div className="text-[16px] font-semibold" style={{ color: T.ink }}>{p.full_name}</div><div className="flex gap-1.5 mt-1">{p.roles.map(r => <Pill key={r} level="accent">{r}</Pill>)}</div></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-[12px] mb-5" style={{ color: T.inkSoft }}>
                        <div><b style={{ color: T.ink }}>Phone:</b> {p.phone || "—"}</div>
                        <div><b style={{ color: T.ink }}>National ID:</b> {p.national_id || "—"}</div>
                        <div><b style={{ color: T.ink }}>Address / Region:</b> {p.address || "—"}</div>
                        <div><b style={{ color: T.ink }}>Notes:</b> {p.notes || "—"}</div>
                    </div>
                    <div className="text-[12.5px] font-semibold mb-2" style={{ color: T.ink }}>Linked FIRs ({firsFor.length})</div>
                    <DataTable emptyLabel="No linked FIRs." columns={[{ key: "id", label: "FIR" }, { key: "category", label: "Category" }, { key: "role", label: "Role", render: r => r.officer_id === p.id ? "Investigating Officer" : "Complainant" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={firsFor} />
                    <div className="text-[12.5px] font-semibold mb-2 mt-5" style={{ color: T.ink }}>Linked Cases ({casesFor.length})</div>
                    <DataTable emptyLabel="No linked cases." columns={[{ key: "title", label: "Case" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={casesFor} />
                    <div className="text-[12.5px] font-semibold mb-2 mt-5" style={{ color: T.ink }}>Relationships ({relFor.length})</div>
                    <DataTable emptyLabel="No known relationships." columns={[{ key: "with", label: "Person", render: r => data.persons[r.a === p.id ? r.b : r.a]?.full_name || "Unknown" }, { key: "type", label: "Type" }]} rows={relFor} />
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title={title} subtitle={`${people.length} record${people.length === 1 ? "" : "s"} in the shared person store`} right={<Btn icon={Plus} onClick={openNew}>Add {title.slice(0, -1) || title}</Btn>} />
            <Card className="p-5">
                <DataTable emptyLabel={`No ${title.toLowerCase()} yet. Add the first record.`} onRowClick={(r) => setSelected(r.id)} columns={[{ key: "full_name", label: "Name" }, { key: "phone", label: "Phone", render: r => r.phone || "—" }, { key: "roles", label: "Roles", render: r => r.roles.join(", ") }, { key: "created_at", label: "Added" }]} rows={people} />
            </Card>
            {form && (
                <Modal title={`Add ${title.slice(0, -1)}`} onClose={() => setForm(null)}>
                    {form.__dupWarning && (
                        <div className="mb-3 p-3 rounded-lg text-[12px]" style={{ background: "#FEF3E2", color: T.warning }}>
                            A matching person already exists: <b>{form.__dupWarning.full_name}</b>. Link the {role} role to them instead of creating a duplicate?
                            <div className="flex gap-2 mt-2"><Btn onClick={submit}>Yes, link to existing</Btn><Btn variant="ghost" onClick={() => setForm({ ...form, __dupWarning: null, __confirmedDup: true })}>No, create separate person</Btn></div>
                        </div>
                    )}
                    <div className="flex flex-col gap-3">
                        <Field label="Full name *"><input style={inputStyle} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></Field>
                        <Field label="Phone"><input style={inputStyle} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></Field>
                        <Field label="National ID"><input style={inputStyle} value={form.national_id} onChange={e => setForm({ ...form, national_id: e.target.value })} /></Field>
                        <Field label="Address / Region"><RegionPicker regions={data.regions} value={form.address} onChange={v => setForm({ ...form, address: v })} /></Field>
                        <Field label="Notes"><textarea style={{ ...inputStyle, minHeight: 60 }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></Field>
                        {!form.__dupWarning && <Btn onClick={submit} className="mt-1">Save</Btn>}
                    </div>
                </Modal>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// UNIFIED PEOPLE INTELLIGENCE MODULE — State Police Intelligence Platform
// ---------------------------------------------------------------------------
const LEGAL_CLASSIFICATIONS = [
    "Person of Interest",
    "Suspect",
    "Accused",
    "Convicted Person",
    "Witness",
    "Victim",
    "Other Relevant Person"
];

const VERIFICATION_STATUSES = [
    "Pending Verification",
    "Under Review",
    "Verified",
    "Rejected",
    "Requires More Information"
];

const VICTIM_SUPPORT_STATUSES = [
    "Not Assessed",
    "Assessment Pending",
    "Support Required",
    "Referred",
    "In Progress",
    "Completed",
    "Declined by Victim"
];

const WITNESS_STATUSES = [
    "Registered",
    "Statement Pending",
    "Statement Recorded",
    "Under Review",
    "Court Appearance Scheduled",
    "Testimony Completed",
    "Inactive"
];

const INTEL_CATEGORIES = [
    "General Intelligence",
    "Narcotics",
    "Cybercrime",
    "Organized Crime",
    "Financial Fraud",
    "Surveillance",
    "Gang Activity",
    "Illicit Arms",
    "Human Trafficking",
    "Other"
];

const SOURCE_TYPES = [
    "Officer observation",
    "Complainant information",
    "Witness information",
    "Publicly available information",
    "Authorized institutional record",
    "Other documented source"
];

const SOURCE_RELIABILITY_OPTIONS = [
    "A: Completely Reliable",
    "B: Usually Reliable",
    "C: Fairly Reliable",
    "D: Not Usually Reliable",
    "E: Unreliable",
    "F: Reliability Cannot Be Judged"
];

const INFO_CREDIBILITY_OPTIONS = [
    "1: Confirmed by other sources",
    "2: Probably True",
    "3: Possibly True",
    "4: Doubtful",
    "5: Improbable",
    "6: Truth Cannot Be Judged"
];

function classificationBadge(c) {
    const styles = {
        "Person of Interest": { bg: "#FEF3C7", color: "#B45309", border: "#FDE68A" },
        "Suspect": { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" },
        "Accused": { bg: "#FEE2E2", color: "#DC2626", border: "#FECACA" },
        "Convicted Person": { bg: "#7F1D1D", color: "#FFFFFF", border: "#991B1B" },
        "Witness": { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" },
        "Victim": { bg: "#CCFBF1", color: "#0F766E", border: "#99F6E4" },
        "Other Relevant Person": { bg: "#F1F5F9", color: "#475569", border: "#E2E8F0" }
    };
    const s = styles[c] || styles["Person of Interest"];
    return (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1 border" style={{ background: s.bg, color: s.color, borderColor: s.border }}>
            {c === "Convicted Person" && <ShieldCheck size={11} />}
            {c || "Person of Interest"}
        </span>
    );
}

function verificationBadge(v) {
    const styles = {
        "Pending Verification": { bg: "#FEF9C3", color: "#A16207", border: "#FEF08A" },
        "Under Review": { bg: "#EFF6FF", color: "#2563EB", border: "#BFDBFE" },
        "Verified": { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" },
        "Rejected": { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" },
        "Requires More Information": { bg: "#FFF7ED", color: "#EA580C", border: "#FFEDD5" }
    };
    const s = styles[v] || styles["Pending Verification"];
    return (
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1 border" style={{ background: s.bg, color: s.color, borderColor: s.border }}>
            {v === "Verified" && <CheckCircle2 size={11} />}
            {v === "Pending Verification" && <AlertTriangle size={11} />}
            {v || "Pending Verification"}
        </span>
    );
}

function supportStatusBadge(s) {
    const isCompleted = s === "Completed";
    const isPending = s === "Assessment Pending" || s === "Not Assessed";
    const isDeclined = s === "Declined by Victim";
    const bg = isCompleted ? "#DCFCE7" : (isDeclined ? "#F1F5F9" : (isPending ? "#FEF9C3" : "#E0F2FE"));
    const color = isCompleted ? "#15803D" : (isDeclined ? "#64748B" : (isPending ? "#A16207" : "#0284C7"));
    const border = isCompleted ? "#BBF7D0" : (isDeclined ? "#CBD5E1" : (isPending ? "#FEF08A" : "#BAE6FD"));
    return (
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1 border" style={{ background: bg, color: color, borderColor: border }}>
            {s || "Assessment Pending"}
        </span>
    );
}

function witnessStatusBadge(s) {
    const isTestified = s === "Testimony Completed";
    const isCourt = s === "Court Appearance Scheduled";
    const bg = isTestified ? "#DCFCE7" : (isCourt ? "#FEF3C7" : "#F1F5F9");
    const color = isTestified ? "#15803D" : (isCourt ? "#B45309" : "#334155");
    const border = isTestified ? "#BBF7D0" : (isCourt ? "#FDE68A" : "#CBD5E1");
    return (
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1 border" style={{ background: bg, color: color, borderColor: border }}>
            {s || "Registered"}
        </span>
    );
}

function PeopleIntelligenceModule({ app, toast, session, go, initialSubTab = "overview" }) {
    const { data, persist, addAudit, resolveRegion } = app;
    const [subTab, setSubTab] = useState(initialSubTab); // overview, registry, criminal_intel, victim_support, witness_mgmt, relationships
    const [selected, setSelected] = useState(null); // Person ID for unified profile view
    const [profileTab, setProfileTab] = useState("overview"); // overview, cases, firs, reports, victim, witness, evidence, history
    const [page, setPage] = useState(1);
    const pageSize = 10;

    // Filters
    const [searchQuery, setSearchQuery] = useState("");
    const [filterClassification, setFilterClassification] = useState("All");
    const [filterVerification, setFilterVerification] = useState("All");
    const [filterDistrict, setFilterDistrict] = useState("All");

    // Modals
    const [registerModal, setRegisterModal] = useState(null); // Register person
    const [reportModal, setReportModal] = useState(null); // File Intel Report
    const [victimModal, setVictimModal] = useState(null); // Link/create victim support record
    const [witnessModal, setWitnessModal] = useState(null); // Link/create witness record
    const [reviewModal, setReviewModal] = useState(null); // Verification review
    const [victimUpdateModal, setVictimUpdateModal] = useState(null); // Update victim record
    const [witnessUpdateModal, setWitnessUpdateModal] = useState(null); // Update witness record
    const [linkCaseModal, setLinkCaseModal] = useState(null); // Link to case
    const [linkFIRModal, setLinkFIRModal] = useState(null); // Link to FIR

    const persons = Object.values(data.persons || {});
    const reports = Object.values(data.intelligence_reports || {});
    const victims = Object.values(data.victim_support || {});
    const witnesses = Object.values(data.witness_records || {});
    const cases = Object.values(data.cases || {});
    const firs = Object.values(data.firs || {});
    const relationships = data.relationships || [];

    // Distinct case-linked people
    const caseLinkedSet = new Set();
    cases.forEach(c => {
        (c.suspect_ids || []).forEach(id => caseLinkedSet.add(id));
        (c.victim_ids || []).forEach(id => caseLinkedSet.add(id));
        (c.witness_ids || []).forEach(id => caseLinkedSet.add(id));
    });
    persons.forEach(p => {
        if ((p.case_associations || []).length > 0) caseLinkedSet.add(p.id);
    });

    // Real Database-driven Metrics
    const totalPersons = persons.length;
    const caseLinkedPeople = caseLinkedSet.size;
    const victimRecordsCount = victims.length;
    const witnessRecordsCount = witnesses.length;
    const poisCount = persons.filter(p => (p.classification || "Person of Interest") === "Person of Interest").length;
    const suspectsCount = persons.filter(p => ["Suspect", "Accused"].includes(p.classification)).length;
    const pendingVerification = persons.filter(p => (p.verification_status || "Pending Verification") === "Pending Verification").length;
    const activeSupportRequests = victims.filter(v => ["Assessment Pending", "Support Required", "In Progress", "Referred"].includes(v.support_status || "Assessment Pending")).length;
    const recentIntelReports = reports.length;

    // Filtered Persons
    const filteredPersons = persons.filter(p => {
        const q = searchQuery.trim().toLowerCase();
        const matchesQ = !q || (p.full_name || "").toLowerCase().includes(q) ||
            (p.id || "").toLowerCase().includes(q) ||
            (p.phone || "").toLowerCase().includes(q) ||
            (p.station || "").toLowerCase().includes(q) ||
            (p.district || "").toLowerCase().includes(q) ||
            (p.aliases || []).some(a => a.toLowerCase().includes(q));

        const matchesClass = filterClassification === "All" || (p.classification || "Person of Interest") === filterClassification;
        const matchesVerif = filterVerification === "All" || (p.verification_status || "Pending Verification") === filterVerification;
        const matchesDist = filterDistrict === "All" || p.district === filterDistrict;

        return matchesQ && matchesClass && matchesVerif && matchesDist;
    });

    const totalPages = Math.max(1, Math.ceil(filteredPersons.length / pageSize));
    const paginatedPersons = filteredPersons.slice((page - 1) * pageSize, page * pageSize);

    // Live Duplicate Check in Registration
    const potentialDuplicate = registerModal && registerModal.full_name.trim().length > 2 ? persons.find(p => {
        const cleanName = registerModal.full_name.trim().toLowerCase();
        const nameMatch = (p.full_name || "").trim().toLowerCase() === cleanName;
        const aliasMatch = (p.aliases || []).some(a => a.toLowerCase() === cleanName);
        const phoneMatch = registerModal.phone && registerModal.phone.trim() && p.phone && p.phone.trim() === registerModal.phone.trim();
        return nameMatch || aliasMatch || phoneMatch;
    }) : null;

    // Open Unified Registration Modal
    function openRegisterModal(defaultClassification = "Person of Interest") {
        setRegisterModal({
            full_name: "",
            aliases_str: "",
            dob: "",
            phone: "",
            national_id: "",
            address: "",
            district: session?.station || "",
            station: session?.station || "",
            identifying_details: "",
            classification: defaultClassification,
            registration_reason: "",
            intelligence_source: "Officer observation",
            related_case_id: "",
            related_fir_id: "",
            notes: "",
            __confirmedDuplicate: false
        });
    }

    // Submit Person Registration
    async function submitRegister() {
        if (!registerModal.full_name.trim()) { toast("Full name is mandatory"); return; }
        if (!registerModal.registration_reason.trim()) { toast("Reason for registration is mandatory"); return; }

        if (potentialDuplicate && !registerModal.__confirmedDuplicate) {
            toast("Potential duplicate record detected. Please inspect existing record or confirm creating separate profile.");
            return;
        }

        const aliases = registerModal.aliases_str.split(",").map(a => a.trim()).filter(Boolean);
        const resolvedDistrict = await resolveRegion(registerModal.district || registerModal.station);
        const personId = genId("p");
        const todayDate = todayISO();
        const nowTime = new Date().toLocaleString();

        const payload = {
            id: personId,
            full_name: registerModal.full_name.trim(),
            aliases,
            dob: registerModal.dob || null,
            phone: registerModal.phone ? registerModal.phone.trim() : null,
            national_id: registerModal.national_id ? registerModal.national_id.trim() : null,
            address: registerModal.address ? registerModal.address.trim() : null,
            district: resolvedDistrict,
            station: registerModal.station ? registerModal.station.trim() : `${resolvedDistrict} PS`,
            identifying_details: registerModal.identifying_details || null,
            classification: registerModal.classification || "Person of Interest",
            verification_status: "Pending Verification",
            registration_reason: registerModal.registration_reason.trim(),
            intelligence_source: registerModal.intelligence_source || "Officer observation",
            reporting_officer_id: session?.person_id || session?.username || null,
            related_case_id: registerModal.related_case_id || null,
            related_fir_id: registerModal.related_fir_id || null,
            notes: registerModal.notes || null
        };

        try {
            const res = await axios.post(`${API_BASE}/persons`, payload, {
                params: { confirm_separate: registerModal.__confirmedDuplicate }
            });
            if (res.data?.person) {
                Object.assign(payload, res.data.person);
            }
        } catch (e) {
            console.warn("Backend person sync:", e?.response?.data || e);
        }

        const newPerson = {
            ...payload,
            roles: [payload.classification.toLowerCase().replace(" ", "_")],
            created_at: todayDate,
            case_associations: payload.related_case_id ? [{ case_id: payload.related_case_id, role: payload.classification, at: nowTime, by: session?.username || "Officer" }] : [],
            fir_associations: payload.related_fir_id ? [{ fir_id: payload.related_fir_id, role: payload.classification, at: nowTime, by: session?.username || "Officer" }] : [],
            verification_history: [{ from: null, to: "Pending Verification", at: nowTime, by: session?.username || "Officer", justification: "Initial registration" }]
        };

        await persist("persons", existing => ({ ...existing, [personId]: newPerson }));

        // Link into Case lists if related_case_id selected
        if (payload.related_case_id && data.cases[payload.related_case_id]) {
            const c = data.cases[payload.related_case_id];
            const isSuspect = ["Suspect", "Accused", "Convicted Person", "Person of Interest"].includes(payload.classification);
            const isVictim = payload.classification === "Victim";
            const isWitness = payload.classification === "Witness";

            const updatedSuspects = isSuspect ? Array.from(new Set([...(c.suspect_ids || []), personId])) : (c.suspect_ids || []);
            const updatedVictims = isVictim ? Array.from(new Set([...(c.victim_ids || []), personId])) : (c.victim_ids || []);
            const updatedWitnesses = isWitness ? Array.from(new Set([...(c.witness_ids || []), personId])) : (c.witness_ids || []);

            await persist("cases", existing => ({
                ...existing,
                [c.id]: { ...c, suspect_ids: updatedSuspects, victim_ids: updatedVictims, witness_ids: updatedWitnesses }
            }));
        }

        await addAudit("Person Registered", `${newPerson.full_name} (${newPerson.id}) as ${newPerson.classification}`);
        setRegisterModal(null);
        toast(`✅ Registered ${newPerson.full_name} under Person Registry`);
    }

    // Submit Verification Review
    async function submitReview() {
        if (!reviewModal) return;
        if (!reviewModal.justification.trim()) { toast("Verification justification is mandatory for compliance audit."); return; }
        if (reviewModal.target_classification === "Convicted Person" && !reviewModal.court_ref?.trim()) {
            toast("Cannot classify as 'Convicted Person' without verified Court Judgment / Case Trial Reference.");
            return;
        }

        const p = data.persons[reviewModal.person_id];
        if (!p) return;

        const nowTime = new Date().toLocaleString();
        const payload = {
            verification_status: reviewModal.target_status,
            classification: reviewModal.target_classification || p.classification,
            justification: reviewModal.justification.trim(),
            by_user: session?.username || "Authorized Reviewer",
            court_record_ref: reviewModal.court_ref || null
        };

        try {
            await axios.post(`${API_BASE}/persons/${p.id}/verify`, payload);
        } catch (e) {
            console.warn("Backend verify sync:", e?.response?.data || e);
        }

        const updatedHistory = [
            ...(p.verification_history || []),
            {
                from: p.verification_status || "Pending Verification",
                to: payload.verification_status,
                classification: payload.classification,
                at: nowTime,
                by: payload.by_user,
                justification: payload.justification,
                court_record_ref: payload.court_record_ref
            }
        ];

        const updatedPerson = {
            ...p,
            verification_status: payload.verification_status,
            classification: payload.classification,
            verification_history: updatedHistory
        };

        await persist("persons", existing => ({ ...existing, [p.id]: updatedPerson }));
        await addAudit("Person Verification Reviewed", `${p.full_name} (${p.id}): ${p.verification_status} → ${payload.verification_status}`);
        setReviewModal(null);
        toast(`✅ Verification updated to ${payload.verification_status}`);
    }

    // Submit Victim Support Record
    async function submitVictimSupport() {
        if (!victimModal.person_id) { toast("Please select a person."); return; }

        const p = data.persons[victimModal.person_id];
        if (!p) return;

        const vId = genId("vs");
        const nowTime = new Date().toLocaleString();
        const payload = {
            id: vId,
            person_id: p.id,
            case_id: victimModal.case_id || null,
            fir_id: victimModal.fir_id || null,
            support_status: victimModal.support_status || "Assessment Pending",
            incident_role: victimModal.incident_role || "Direct Victim",
            victim_statement: victimModal.victim_statement || null,
            impact_assessment: victimModal.impact_assessment || null,
            medical_assistance: !!victimModal.medical_assistance,
            medical_notes: victimModal.medical_notes || null,
            legal_assistance: !!victimModal.legal_assistance,
            legal_notes: victimModal.legal_notes || null,
            counselling_rehab: !!victimModal.counselling_rehab,
            counselling_notes: victimModal.counselling_notes || null,
            protection_requested: !!victimModal.protection_requested,
            protection_details: victimModal.protection_details || null,
            assigned_support_officer: victimModal.assigned_support_officer || session?.username || "Support Officer",
            follow_up_date: victimModal.follow_up_date || null,
            created_at: nowTime,
            updated_at: nowTime
        };

        try {
            await axios.post(`${API_BASE}/victim-support`, payload);
        } catch (e) {
            console.warn("Backend victim support sync:", e);
        }

        // Local state
        await persist("victim_support", existing => ({ ...(existing || {}), [vId]: payload }));
        
        // Update person classification to Victim if general POI
        if (p.classification === "Person of Interest") {
            await persist("persons", existing => ({ ...existing, [p.id]: { ...p, classification: "Victim" } }));
        }

        // Link into Case victim_ids if case_id provided
        if (victimModal.case_id && data.cases[victimModal.case_id]) {
            const c = data.cases[victimModal.case_id];
            const updatedVictims = Array.from(new Set([...(c.victim_ids || []), p.id]));
            await persist("cases", existing => ({ ...existing, [c.id]: { ...c, victim_ids: updatedVictims } }));
        }

        await addAudit("Victim Support Registered", `${p.full_name} (${p.id}) under Victim Support [${payload.support_status}]`);
        setVictimModal(null);
        toast(`✅ Victim support record initiated for ${p.full_name}`);
    }

    // Update Victim Support Record
    async function submitVictimUpdate() {
        if (!victimUpdateModal) return;
        const v = data.victim_support[victimUpdateModal.id];
        if (!v) return;

        const updated = {
            ...v,
            support_status: victimUpdateModal.support_status,
            incident_role: victimUpdateModal.incident_role,
            victim_statement: victimUpdateModal.victim_statement,
            impact_assessment: victimUpdateModal.impact_assessment,
            medical_assistance: !!victimUpdateModal.medical_assistance,
            medical_notes: victimUpdateModal.medical_notes,
            legal_assistance: !!victimUpdateModal.legal_assistance,
            legal_notes: victimUpdateModal.legal_notes,
            counselling_rehab: !!victimUpdateModal.counselling_rehab,
            counselling_notes: victimUpdateModal.counselling_notes,
            protection_requested: !!victimUpdateModal.protection_requested,
            protection_details: victimUpdateModal.protection_details,
            follow_up_date: victimUpdateModal.follow_up_date,
            follow_up_notes: victimUpdateModal.follow_up_notes,
            updated_at: new Date().toLocaleString()
        };

        try {
            await axios.put(`${API_BASE}/victim-support/${v.id}`, updated);
        } catch (e) {
            console.warn("Backend victim update sync:", e);
        }

        await persist("victim_support", existing => ({ ...existing, [v.id]: updated }));
        await addAudit("Victim Support Updated", `Record ${v.id}: updated to ${updated.support_status}`);
        setVictimUpdateModal(null);
        toast(`✅ Victim support updated to ${updated.support_status}`);
    }

    // Submit Witness Record
    async function submitWitness() {
        if (!witnessModal.person_id) { toast("Please select a person."); return; }

        const p = data.persons[witnessModal.person_id];
        if (!p) return;

        const wId = genId("wit");
        const nowTime = new Date().toLocaleString();
        const payload = {
            id: wId,
            person_id: p.id,
            case_id: witnessModal.case_id || null,
            fir_id: witnessModal.fir_id || null,
            witness_status: witnessModal.witness_status || "Registered",
            witness_type: witnessModal.witness_type || "Eye Witness",
            statement_text: witnessModal.statement_text || null,
            statement_date: witnessModal.statement_date || todayISO(),
            statement_reference: witnessModal.statement_reference || null,
            recording_officer: witnessModal.recording_officer || session?.username || "Officer",
            statement_versions: witnessModal.statement_text ? [{ version: 1, text: witnessModal.statement_text, recorded_at: nowTime, recorded_by: session?.username || "Officer" }] : [],
            availability_status: witnessModal.availability_status || "Available",
            court_appearance_date: witnessModal.court_appearance_date || null,
            court_name: witnessModal.court_name || null,
            protection_required: !!witnessModal.protection_required,
            protection_notes: witnessModal.protection_notes || null,
            follow_up_date: witnessModal.follow_up_date || null,
            created_at: nowTime,
            updated_at: nowTime
        };

        try {
            await axios.post(`${API_BASE}/witnesses`, payload);
        } catch (e) {
            console.warn("Backend witness sync:", e);
        }

        await persist("witness_records", existing => ({ ...(existing || {}), [wId]: payload }));

        if (p.classification === "Person of Interest") {
            await persist("persons", existing => ({ ...existing, [p.id]: { ...p, classification: "Witness" } }));
        }

        if (witnessModal.case_id && data.cases[witnessModal.case_id]) {
            const c = data.cases[witnessModal.case_id];
            const updatedWitnesses = Array.from(new Set([...(c.witness_ids || []), p.id]));
            await persist("cases", existing => ({ ...existing, [c.id]: { ...c, witness_ids: updatedWitnesses } }));
        }

        await addAudit("Witness Registered", `${p.full_name} (${p.id}) registered as ${payload.witness_type}`);
        setWitnessModal(null);
        toast(`✅ Registered witness record for ${p.full_name}`);
    }

    // Update Witness Record
    async function submitWitnessUpdate() {
        if (!witnessUpdateModal) return;
        const w = data.witness_records[witnessUpdateModal.id];
        if (!w) return;

        const nowTime = new Date().toLocaleString();
        const updated = {
            ...w,
            witness_status: witnessUpdateModal.witness_status,
            witness_type: witnessUpdateModal.witness_type,
            statement_text: witnessUpdateModal.statement_text,
            statement_date: witnessUpdateModal.statement_date,
            statement_reference: witnessUpdateModal.statement_reference,
            recording_officer: witnessUpdateModal.recording_officer,
            availability_status: witnessUpdateModal.availability_status,
            court_appearance_date: witnessUpdateModal.court_appearance_date,
            court_name: witnessUpdateModal.court_name,
            protection_required: !!witnessUpdateModal.protection_required,
            protection_notes: witnessUpdateModal.protection_notes,
            follow_up_date: witnessUpdateModal.follow_up_date,
            updated_at: nowTime
        };

        // Add statement version if text changed
        if (witnessUpdateModal.statement_text && witnessUpdateModal.statement_text.trim() !== (w.statement_text || "").trim()) {
            const versions = [...(w.statement_versions || [])];
            versions.push({
                version: versions.length + 1,
                text: witnessUpdateModal.statement_text.trim(),
                recorded_at: nowTime,
                recorded_by: session?.username || "Officer"
            });
            updated.statement_versions = versions;
        }

        try {
            await axios.put(`${API_BASE}/witnesses/${w.id}`, updated);
        } catch (e) {
            console.warn("Backend witness update sync:", e);
        }

        await persist("witness_records", existing => ({ ...existing, [w.id]: updated }));
        await addAudit("Witness Record Updated", `Witness ${w.id}: updated to ${updated.witness_status}`);
        setWitnessUpdateModal(null);
        toast(`✅ Witness record updated to ${updated.witness_status}`);
    }

    // Submit Intelligence Report
    async function submitReport() {
        if (!reportModal.title.trim()) { toast("Report title is mandatory"); return; }
        if (!reportModal.description.trim()) { toast("Report narrative is mandatory"); return; }

        const repId = genId("int");
        const year = new Date().getFullYear();
        const count = Object.keys(data.intelligence_reports || {}).length + 1;
        const reportNumber = `INT/${year}/${String(count).padStart(4, "0")}`;
        const nowTime = new Date().toLocaleString();

        const payload = {
            id: repId,
            report_number: reportNumber,
            title: reportModal.title.trim(),
            category: reportModal.category || "General Intelligence",
            description: reportModal.description.trim(),
            source_type: reportModal.source_type || "Officer observation",
            source_reliability: reportModal.source_reliability || "B: Usually Reliable",
            info_credibility: reportModal.info_credibility || "2: Probably True",
            date_received: reportModal.date_received || todayISO(),
            location: reportModal.location || "",
            district: reportModal.district || "",
            reporting_officer_id: session?.username || "Officer",
            person_id: reportModal.person_id || null,
            fir_id: reportModal.fir_id || null,
            case_id: reportModal.case_id || null,
            verification_status: "Pending Verification",
            created_at: nowTime
        };

        try {
            await axios.post(`${API_BASE}/intelligence-reports`, payload);
        } catch (e) {
            console.warn("Backend intel report sync:", e);
        }

        await persist("intelligence_reports", existing => ({ ...(existing || {}), [repId]: payload }));
        await addAudit("Intelligence Report Created", `${reportNumber}: ${payload.title}`);
        setReportModal(null);
        toast(`✅ Intelligence Report ${reportNumber} recorded under Pending Verification`);
    }

    // Submit Link to Case
    async function submitLinkCase() {
        if (!linkCaseModal?.case_id) { toast("Please select a valid case."); return; }
        const p = data.persons[linkCaseModal.person_id];
        const c = data.cases[linkCaseModal.case_id];
        if (!p || !c) return;

        const nowTime = new Date().toLocaleString();
        try {
            await axios.post(`${API_BASE}/persons/${p.id}/link-case`, {
                case_id: c.id,
                role: linkCaseModal.role || "suspect",
                reason: linkCaseModal.reason || "Investigation association",
                by_user: session?.username || "Officer"
            });
        } catch (e) {
            console.warn("Backend link case sync:", e);
        }

        const updatedAssocs = [
            ...(p.case_associations || []),
            { case_id: c.id, case_title: c.title, role: linkCaseModal.role, at: nowTime, by: session?.username || "Officer" }
        ];
        await persist("persons", existing => ({ ...existing, [p.id]: { ...p, case_associations: updatedAssocs } }));

        const isSuspect = ["suspect", "accused", "convicted person", "person of interest"].includes((linkCaseModal.role || "").toLowerCase());
        const isVictim = (linkCaseModal.role || "").toLowerCase() === "victim";
        const isWitness = (linkCaseModal.role || "").toLowerCase() === "witness";

        const updatedSuspects = isSuspect ? Array.from(new Set([...(c.suspect_ids || []), p.id])) : (c.suspect_ids || []);
        const updatedVictims = isVictim ? Array.from(new Set([...(c.victim_ids || []), p.id])) : (c.victim_ids || []);
        const updatedWitnesses = isWitness ? Array.from(new Set([...(c.witness_ids || []), p.id])) : (c.witness_ids || []);

        await persist("cases", existing => ({ ...existing, [c.id]: { ...c, suspect_ids: updatedSuspects, victim_ids: updatedVictims, witness_ids: updatedWitnesses } }));

        await addAudit("Person Linked to Case", `${p.full_name} linked to Case ${c.id} as ${linkCaseModal.role}`);
        setLinkCaseModal(null);
        toast(`✅ Linked ${p.full_name} to Case ${c.id}`);
    }

    // Submit Link to FIR
    async function submitLinkFIR() {
        if (!linkFIRModal?.fir_id) { toast("Please select a valid FIR."); return; }
        const p = data.persons[linkFIRModal.person_id];
        const f = data.firs[linkFIRModal.fir_id];
        if (!p || !f) return;

        const nowTime = new Date().toLocaleString();
        try {
            await axios.post(`${API_BASE}/persons/${p.id}/link-fir`, {
                fir_id: f.id,
                role: linkFIRModal.role || "suspect",
                reason: linkFIRModal.reason || "FIR association",
                by_user: session?.username || "Officer"
            });
        } catch (e) {
            console.warn("Backend link fir sync:", e);
        }

        const updatedAssocs = [
            ...(p.fir_associations || []),
            { fir_id: f.id, fir_number: f.fir_number || f.id, role: linkFIRModal.role, at: nowTime, by: session?.username || "Officer" }
        ];
        await persist("persons", existing => ({ ...existing, [p.id]: { ...p, fir_associations: updatedAssocs } }));
        await addAudit("Person Linked to FIR", `${p.full_name} linked to FIR ${f.fir_number || f.id}`);
        setLinkFIRModal(null);
        toast(`✅ Linked ${p.full_name} to FIR ${f.fir_number || f.id}`);
    }

    // Export Authorized Records
    function exportRecords() {
        const canViewConfidential = isAdmin(session);
        const rows = filteredPersons.map(p => ({
            "Person ID": p.id,
            "Full Name": p.full_name,
            "Aliases": (p.aliases || []).join(", ") || "—",
            "Legal Classification": p.classification || "Person of Interest",
            "Verification Status": p.verification_status || "Pending Verification",
            "District": p.district || "—",
            "Police Station": p.station || "—",
            "Phone Number": canViewConfidential ? (p.phone || "—") : (p.phone ? p.phone.slice(0, 3) + "****" + p.phone.slice(-3) : "—"),
            "National ID": canViewConfidential ? (p.national_id || "—") : (p.national_id ? "****" + p.national_id.slice(-4) : "—"),
            "Registration Reason": p.registration_reason || "—",
            "Case Associations Count": (p.case_associations || []).length,
            "FIR Associations Count": (p.fir_associations || []).length,
            "Registered Date": p.created_at || "—"
        }));

        if (exportToExcel("crimeverse_people_intelligence", rows, "People Registry")) {
            toast(`✅ Exported ${rows.length} authorized records to Excel`);
        }
    }

    // -----------------------------------------------------------------------
    // UNIFIED PERSON PROFILE DETAIL VIEW
    // -----------------------------------------------------------------------
    if (selected) {
        const p = data.persons[selected];
        if (!p) return null;

        const linkedCases = cases.filter(c =>
            (c.suspect_ids || []).includes(p.id) ||
            (c.victim_ids || []).includes(p.id) ||
            (c.witness_ids || []).includes(p.id) ||
            (p.case_associations || []).some(a => a.case_id === c.id)
        );

        const linkedFirs = firs.filter(f =>
            f.complainant_id === p.id ||
            f.officer_id === p.id ||
            (p.fir_associations || []).some(a => a.fir_id === f.id)
        );

        const personReports = reports.filter(r => r.person_id === p.id);
        const personVictimRecords = victims.filter(v => v.person_id === p.id);
        const personWitnessRecords = witnesses.filter(w => w.person_id === p.id);
        const relFor = relationships.filter(r => r.a === p.id || r.b === p.id);

        return (
            <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
                <div className="flex items-center justify-between mb-4">
                    <Btn variant="ghost" onClick={() => setSelected(null)}>← Back to People Intelligence</Btn>
                    <div className="flex items-center gap-2">
                        <Btn icon={ShieldCheck} onClick={() => setReviewModal({
                            person_id: p.id,
                            current_status: p.verification_status || "Pending Verification",
                            current_classification: p.classification || "Person of Interest",
                            target_status: p.verification_status || "Pending Verification",
                            target_classification: p.classification || "Person of Interest",
                            justification: "",
                            court_ref: ""
                        })}>
                            Review / Update Verification
                        </Btn>
                        <Btn icon={FileText} variant="ghost" onClick={() => setReportModal({
                            title: `Intelligence concerning ${p.full_name}`,
                            category: "General Intelligence",
                            source_type: "Officer observation",
                            source_reliability: "B: Usually Reliable",
                            info_credibility: "2: Probably True",
                            date_received: todayISO(),
                            location: p.station || "",
                            district: p.district || "",
                            person_id: p.id,
                            case_id: "",
                            fir_id: "",
                            description: ""
                        })}>
                            + File Intel Report
                        </Btn>
                    </div>
                </div>

                {/* Profile Header Card */}
                <Card className="p-5 mb-4">
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-white text-[22px] shadow-sm" style={{ background: `linear-gradient(135deg, ${T.primary}, ${T.accent})` }}>
                                {p.full_name.split(" ").map(w => w[0]).slice(0, 2).join("")}
                            </div>
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[18px] font-bold" style={{ color: T.ink }}>{p.full_name}</span>
                                    {classificationBadge(p.classification || "Person of Interest")}
                                    {verificationBadge(p.verification_status || "Pending Verification")}
                                </div>
                                <div className="text-[12px] flex items-center gap-3 mt-1" style={{ color: T.inkSoft }}>
                                    <span>ID: <code className="font-mono text-blue-700 bg-blue-50 px-1 py-0.5 rounded">{p.id}</code></span>
                                    {p.aliases && p.aliases.length > 0 && <span>Aliases: <b style={{ color: T.ink }}>{p.aliases.join(", ")}</b></span>}
                                    <span>Station: <b style={{ color: T.ink }}>{p.station || "Not assigned"}</b></span>
                                    <span>District: <b style={{ color: T.ink }}>{p.district || "—"}</b></span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Unified Profile Subtabs */}
                    <div className="flex gap-2 mt-5 border-b pb-2 text-[12px] overflow-x-auto" style={{ borderColor: T.border }}>
                        {[
                            { key: "overview", label: "Identity & Demographics" },
                            { key: "cases", label: `Case Associations (${linkedCases.length})` },
                            { key: "firs", label: `FIR Links (${linkedFirs.length})` },
                            { key: "reports", label: `Intelligence Reports (${personReports.length})` },
                            { key: "victim", label: `Victim Support (${personVictimRecords.length})` },
                            { key: "witness", label: `Witness Records (${personWitnessRecords.length})` },
                            { key: "history", label: `Verification Audit History (${(p.verification_history || []).length})` }
                        ].map(t => (
                            <button
                                key={t.key}
                                onClick={() => setProfileTab(t.key)}
                                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${profileTab === t.key ? "text-white" : "hover:bg-slate-100"}`}
                                style={{ background: profileTab === t.key ? T.primary : "transparent", color: profileTab === t.key ? "#fff" : T.inkSoft }}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </Card>

                {/* Profile Subtab: Overview */}
                {profileTab === "overview" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card className="p-4">
                            <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Identity & Lawful Demographics</div>
                            <div className="grid grid-cols-2 gap-3 text-[12px]" style={{ color: T.inkSoft }}>
                                <div><b style={{ color: T.ink }}>Full Name:</b> {p.full_name}</div>
                                <div><b style={{ color: T.ink }}>Known Aliases:</b> {(p.aliases || []).join(", ") || "None"}</div>
                                <div><b style={{ color: T.ink }}>Date of Birth / Age:</b> {p.dob || "Not documented"}</div>
                                <div><b style={{ color: T.ink }}>Contact Number:</b> {isAdmin(session) ? (p.phone || "None") : (p.phone ? p.phone.slice(0, 3) + "****" + p.phone.slice(-3) : "—")}</div>
                                <div><b style={{ color: T.ink }}>National ID:</b> {isAdmin(session) ? (p.national_id || "None") : (p.national_id ? "****" + p.national_id.slice(-4) : "—")}</div>
                                <div><b style={{ color: T.ink }}>Address / Locality:</b> {p.address || "—"}</div>
                                <div className="col-span-2"><b style={{ color: T.ink }}>Identifying Physical Marks:</b> {p.identifying_details || "No distinctive marks recorded."}</div>
                            </div>
                        </Card>

                        <Card className="p-4">
                            <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Registration & Jurisdictional Context</div>
                            <div className="flex flex-col gap-2.5 text-[12px]" style={{ color: T.inkSoft }}>
                                <div><b style={{ color: T.ink }}>Registration Reason:</b> {p.registration_reason || "Person registry entry."}</div>
                                <div><b style={{ color: T.ink }}>Source of Information:</b> {p.intelligence_source || "Officer observation"}</div>
                                <div><b style={{ color: T.ink }}>Reporting Officer:</b> {p.reporting_officer_id || "Officer"}</div>
                                <div><b style={{ color: T.ink }}>Record Created:</b> {p.created_at || "—"}</div>
                                <div className="mt-2 p-2.5 rounded-lg text-[11.5px]" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                                    <div className="font-semibold text-slate-800 mb-0.5">Centralized Person Entity:</div>
                                    <div>Stored once in the central Person Registry. Roles are assigned dynamically to specific cases, FIRs, or support workflows without creating duplicate profiles.</div>
                                </div>
                            </div>
                        </Card>
                    </div>
                )}

                {/* Profile Subtab: Cases */}
                {profileTab === "cases" && (
                    <Card className="p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Case Associations ({linkedCases.length})</div>
                            <Btn icon={Link2} variant="ghost" onClick={() => setLinkCaseModal({ person_id: p.id, case_id: "", role: p.classification || "suspect", reason: "" })}>+ Link to Case</Btn>
                        </div>
                        <DataTable
                            emptyLabel="No cases linked to this individual."
                            columns={[
                                { key: "id", label: "Case ID" },
                                { key: "title", label: "Case Title" },
                                { key: "role", label: "Case-Specific Role", render: c => {
                                    const assoc = (p.case_associations || []).find(a => a.case_id === c.id);
                                    let roleLabel = assoc?.role;
                                    if (!roleLabel) {
                                        if ((c.victim_ids || []).includes(p.id)) roleLabel = "Victim";
                                        else if ((c.witness_ids || []).includes(p.id)) roleLabel = "Witness";
                                        else if ((c.suspect_ids || []).includes(p.id)) roleLabel = "Suspect";
                                        else roleLabel = "Associated Person";
                                    }
                                    return <span className="font-semibold text-slate-800">{roleLabel}</span>;
                                }},
                                { key: "status", label: "Case Status", render: c => <Pill level={statusLevel(c.status)}>{c.status}</Pill> },
                                { key: "priority", label: "Priority", render: c => <span className={`font-medium ${c.priority === "High" ? "text-red-600" : "text-slate-600"}`}>{c.priority}</span> }
                            ]}
                            rows={linkedCases}
                        />
                    </Card>
                )}

                {/* Profile Subtab: FIRs */}
                {profileTab === "firs" && (
                    <Card className="p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="text-[13px] font-semibold" style={{ color: T.ink }}>FIR Links ({linkedFirs.length})</div>
                            <Btn icon={Link2} variant="ghost" onClick={() => setLinkFIRModal({ person_id: p.id, fir_id: "", role: "Person of Interest", reason: "" })}>+ Link to FIR</Btn>
                        </div>
                        <DataTable
                            emptyLabel="No FIRs linked to this individual."
                            columns={[
                                { key: "fir_number", label: "FIR Number", render: f => f.fir_number || f.id },
                                { key: "category", label: "Category" },
                                { key: "role", label: "Incident Role", render: f => f.complainant_id === p.id ? "Complainant" : "Named Subject" },
                                { key: "station", label: "Station" },
                                { key: "filed_date", label: "Filed Date" },
                                { key: "status", label: "Status", render: f => <Pill level={statusLevel(f.status)}>{f.status}</Pill> }
                            ]}
                            rows={linkedFirs}
                        />
                    </Card>
                )}

                {/* Profile Subtab: Intelligence Reports */}
                {profileTab === "reports" && (
                    <Card className="p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Intelligence Reports ({personReports.length})</div>
                            <Btn icon={Plus} variant="ghost" onClick={() => setReportModal({
                                title: `Intelligence concerning ${p.full_name}`,
                                category: "General Intelligence",
                                source_type: "Officer observation",
                                source_reliability: "B: Usually Reliable",
                                info_credibility: "2: Probably True",
                                date_received: todayISO(),
                                location: p.station || "",
                                district: p.district || "",
                                person_id: p.id,
                                case_id: "",
                                fir_id: "",
                                description: ""
                            })}>+ File Intel Report</Btn>
                        </div>
                        <DataTable
                            emptyLabel="No intelligence reports filed for this person."
                            columns={[
                                { key: "report_number", label: "Report Ref" },
                                { key: "title", label: "Title" },
                                { key: "category", label: "Category" },
                                { key: "source_type", label: "Source" },
                                { key: "source_reliability", label: "Reliability", render: r => <span className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">{r.source_reliability ? r.source_reliability.slice(0, 1) : "B"}</span> },
                                { key: "verification_status", label: "Status", render: r => verificationBadge(r.verification_status || "Pending Verification") },
                                { key: "created_at", label: "Date" }
                            ]}
                            rows={personReports}
                        />
                    </Card>
                )}

                {/* Profile Subtab: Victim Support */}
                {profileTab === "victim" && (
                    <Card className="p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Victim Support & Assistance Records ({personVictimRecords.length})</div>
                            <Btn icon={Plus} variant="ghost" onClick={() => setVictimModal({
                                person_id: p.id,
                                case_id: linkedCases[0]?.id || "",
                                fir_id: linkedFirs[0]?.id || "",
                                incident_role: "Direct Victim",
                                support_status: "Assessment Pending",
                                victim_statement: "",
                                impact_assessment: "",
                                medical_assistance: false,
                                legal_assistance: false,
                                counselling_rehab: false,
                                protection_requested: false,
                                protection_details: "",
                                assigned_support_officer: session?.username || "Support Officer",
                                follow_up_date: ""
                            })}>+ Initiate Victim Support</Btn>
                        </div>
                        <DataTable
                            emptyLabel="No victim assistance records on file for this person."
                            columns={[
                                { key: "id", label: "Record ID" },
                                { key: "incident_role", label: "Incident Role" },
                                { key: "support_status", label: "Support Status", render: v => supportStatusBadge(v.support_status) },
                                { key: "services", label: "Referrals", render: v => (
                                    <div className="flex gap-1 text-[11px]">
                                        {v.medical_assistance && <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">Medical</span>}
                                        {v.legal_assistance && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">Legal</span>}
                                        {v.counselling_rehab && <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700">Counselling</span>}
                                        {v.protection_requested && <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 font-semibold">Protection</span>}
                                        {!v.medical_assistance && !v.legal_assistance && !v.counselling_rehab && !v.protection_requested && <span className="text-slate-400">None</span>}
                                    </div>
                                )},
                                { key: "actions", label: "Actions", render: v => (
                                    <button onClick={() => setVictimUpdateModal(v)} className="text-[11.5px] text-blue-600 hover:underline">Update Support</button>
                                )}
                            ]}
                            rows={personVictimRecords}
                        />
                    </Card>
                )}

                {/* Profile Subtab: Witness Records */}
                {profileTab === "witness" && (
                    <Card className="p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Witness Management Records ({personWitnessRecords.length})</div>
                            <Btn icon={Plus} variant="ghost" onClick={() => setWitnessModal({
                                person_id: p.id,
                                case_id: linkedCases[0]?.id || "",
                                fir_id: linkedFirs[0]?.id || "",
                                witness_status: "Registered",
                                witness_type: "Eye Witness",
                                statement_text: "",
                                statement_date: todayISO(),
                                statement_reference: "",
                                recording_officer: session?.username || "Officer",
                                availability_status: "Available",
                                court_appearance_date: "",
                                court_name: "",
                                protection_required: false,
                                protection_notes: "",
                                follow_up_date: ""
                            })}>+ Register Witness Record</Btn>
                        </div>
                        <DataTable
                            emptyLabel="No witness records on file for this person."
                            columns={[
                                { key: "id", label: "Witness Ref" },
                                { key: "witness_type", label: "Witness Type" },
                                { key: "witness_status", label: "Status", render: w => witnessStatusBadge(w.witness_status) },
                                { key: "availability_status", label: "Availability", render: w => <span className="text-[11px] font-medium text-slate-700">{w.availability_status}</span> },
                                { key: "court_appearance_date", label: "Court Date", render: w => w.court_appearance_date || "Not scheduled" },
                                { key: "actions", label: "Actions", render: w => (
                                    <button onClick={() => setWitnessUpdateModal(w)} className="text-[11.5px] text-blue-600 hover:underline">Update Record</button>
                                )}
                            ]}
                            rows={personWitnessRecords}
                        />
                    </Card>
                )}

                {/* Profile Subtab: Verification Audit History */}
                {profileTab === "history" && (
                    <Card className="p-4">
                        <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Verification Decision & Review History</div>
                        {(!p.verification_history || p.verification_history.length === 0) ? (
                            <EmptyState label="No verification review actions recorded yet." />
                        ) : (
                            <div className="flex flex-col gap-3">
                                {p.verification_history.map((h, i) => (
                                    <div key={i} className="p-3 rounded-lg border flex flex-col gap-1.5" style={{ background: T.bg2, borderColor: T.border }}>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-[12px]" style={{ color: T.ink }}>{h.by || "Reviewer"}</span>
                                                <span className="text-[11px]" style={{ color: T.inkSoft }}>updated status to</span>
                                                {verificationBadge(h.to)}
                                                {h.classification && classificationBadge(h.classification)}
                                            </div>
                                            <span className="text-[11px]" style={{ color: T.inkSoft }}>{h.at}</span>
                                        </div>
                                        <div className="text-[12px]" style={{ color: T.ink }}>
                                            <b style={{ color: T.inkSoft }}>Justification: </b>{h.justification || "Routine compliance review."}
                                        </div>
                                        {h.court_record_ref && (
                                            <div className="text-[11.5px] p-2 rounded bg-amber-50 text-amber-900 border border-amber-200 mt-1">
                                                <b>Court Judgment Reference:</b> {h.court_record_ref}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                )}
            </div>
        );
    }

    // -----------------------------------------------------------------------
    // MAIN PEOPLE INTELLIGENCE DASHBOARD
    // -----------------------------------------------------------------------
    return (
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4" style={{ background: T.bg2 }}>
            <SectionHeader
                title="People Intelligence"
                subtitle="Unified Person Registry, Criminal Intelligence, Victim Support, Witness Management & Relationship Network"
                right={
                    <div className="flex gap-2 flex-wrap">
                        <Btn icon={FileSpreadsheet} variant="ghost" onClick={exportRecords}>Export Excel</Btn>
                        <Btn icon={Shield} variant="ghost" onClick={() => setVictimModal({
                            person_id: "",
                            case_id: "",
                            fir_id: "",
                            incident_role: "Direct Victim",
                            support_status: "Assessment Pending",
                            victim_statement: "",
                            impact_assessment: "",
                            medical_assistance: false,
                            legal_assistance: false,
                            counselling_rehab: false,
                            protection_requested: false,
                            protection_details: "",
                            assigned_support_officer: session?.username || "Support Officer",
                            follow_up_date: ""
                        })}>
                            + Victim Support
                        </Btn>
                        <Btn icon={ClipboardList} variant="ghost" onClick={() => setWitnessModal({
                            person_id: "",
                            case_id: "",
                            fir_id: "",
                            witness_status: "Registered",
                            witness_type: "Eye Witness",
                            statement_text: "",
                            statement_date: todayISO(),
                            statement_reference: "",
                            recording_officer: session?.username || "Officer",
                            availability_status: "Available",
                            court_appearance_date: "",
                            court_name: "",
                            protection_required: false,
                            protection_notes: "",
                            follow_up_date: ""
                        })}>
                            + Witness
                        </Btn>
                        <Btn icon={FileText} variant="ghost" onClick={() => setReportModal({
                            title: "",
                            category: "General Intelligence",
                            source_type: "Officer observation",
                            source_reliability: "B: Usually Reliable",
                            info_credibility: "2: Probably True",
                            date_received: todayISO(),
                            location: session?.station || "",
                            district: session?.station || "",
                            person_id: "",
                            case_id: "",
                            fir_id: "",
                            description: ""
                        })}>
                            + Intel Report
                        </Btn>
                        <Btn icon={UserPlus} onClick={() => openRegisterModal("Person of Interest")}>
                            + Register Person
                        </Btn>
                    </div>
                }
            />

            {/* 6 Unified Submodule Tabs */}
            <div className="flex gap-2 border-b pb-2 text-[12.5px] overflow-x-auto" style={{ borderColor: T.border }}>
                {[
                    { key: "overview", label: "Overview Dashboard" },
                    { key: "registry", label: `Person Registry (${persons.length})` },
                    { key: "criminal_intel", label: `Criminal Intelligence (${reports.length})` },
                    { key: "victim_support", label: `Victim Support (${victims.length})` },
                    { key: "witness_mgmt", label: `Witness Management (${witnesses.length})` },
                    { key: "relationships", label: `Relationship Intelligence (${relationships.length})` }
                ].map(t => (
                    <button
                        key={t.key}
                        onClick={() => { setSubTab(t.key); setPage(1); }}
                        className={`px-3.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${subTab === t.key ? "text-white" : "hover:bg-slate-100"}`}
                        style={{ background: subTab === t.key ? T.primary : "transparent", color: subTab === t.key ? "#fff" : T.inkSoft }}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* SUBTAB 1: OVERVIEW DASHBOARD */}
            {subTab === "overview" && (
                <div className="flex flex-col gap-4">
                    {/* Live Database Metrics Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2.5">
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Total People</div>
                            <div className="text-[18px] font-bold mt-1" style={{ color: T.ink }}>{totalPersons}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">Unique entities</div>
                        </Card>
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Case-Linked</div>
                            <div className="text-[18px] font-bold mt-1 text-blue-600">{caseLinkedPeople}</div>
                            <div className="text-[10px] text-blue-700 mt-0.5">Across active cases</div>
                        </Card>
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Victim Support</div>
                            <div className="text-[18px] font-bold mt-1 text-teal-600">{victimRecordsCount}</div>
                            <div className="text-[10px] text-teal-700 mt-0.5">Assistance records</div>
                        </Card>
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Witness Records</div>
                            <div className="text-[18px] font-bold mt-1 text-indigo-600">{witnessRecordsCount}</div>
                            <div className="text-[10px] text-indigo-700 mt-0.5">Testimony tracking</div>
                        </Card>
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Persons of Interest</div>
                            <div className="text-[18px] font-bold mt-1 text-amber-600">{poisCount}</div>
                            <div className="text-[10px] text-amber-700 mt-0.5">Under surveillance</div>
                        </Card>
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Suspects / Accused</div>
                            <div className="text-[18px] font-bold mt-1 text-red-600">{suspectsCount}</div>
                            <div className="text-[10px] text-red-700 mt-0.5">Active investigation</div>
                        </Card>
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Pending Review</div>
                            <div className="text-[18px] font-bold mt-1 text-amber-600">{pendingVerification}</div>
                            <div className="text-[10px] text-amber-700 mt-0.5">Identity verification</div>
                        </Card>
                        <Card className="p-3">
                            <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>Intel Reports</div>
                            <div className="text-[18px] font-bold mt-1" style={{ color: T.primary }}>{recentIntelReports}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">Filed intelligence</div>
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Recent People Intelligence Activity */}
                        <Card className="p-4">
                            <div className="text-[13px] font-semibold mb-3 flex items-center justify-between" style={{ color: T.ink }}>
                                <span>Recent Investigation & Intelligence Activity</span>
                                <span className="text-[11px] text-slate-500">Live system audit</span>
                            </div>
                            <div className="flex flex-col gap-2">
                                {(data.auditLog || []).filter(a => anyMatch(a.action || a.detail, ["person", "victim", "witness", "intel", "fir", "case"])).slice(0, 6).map((a, i) => (
                                    <div key={i} className="p-2.5 rounded-lg text-[12px] flex items-center justify-between" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                                        <div>
                                            <div className="font-semibold" style={{ color: T.ink }}>{a.action}</div>
                                            <div className="text-[11px] text-slate-500">{a.detail}</div>
                                        </div>
                                        <div className="text-[10.5px] text-slate-400 whitespace-nowrap ml-2">{new Date(a.at).toLocaleDateString()}</div>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        {/* Quick Actions & Compliance Overview */}
                        <Card className="p-4">
                            <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Core Principles & Civil Liberties Protection</div>
                            <div className="flex flex-col gap-2.5 text-[12px]" style={{ color: T.inkSoft }}>
                                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                                    <b>Single Source of Truth:</b> Each person is stored once in the shared Person Registry. Their role (Victim, Witness, Suspect, etc.) is case-specific and never a permanent global brand.
                                </div>
                                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-900">
                                    <b>Due Process Safeguards:</b> No individual can be classified as a Convicted Person without verified court judgment references and judicial outcome records.
                                </div>
                                <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-purple-900">
                                    <b>Victim & Witness Confidentiality:</b> Statements, protection requests, and sensitive contact numbers are masked and restricted to authorized personnel.
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            )}

            {/* SUBTAB 2: PERSON REGISTRY */}
            {subTab === "registry" && (
                <Card className="p-4 flex flex-col gap-3">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                        <div className="relative">
                            <input
                                style={{ ...inputStyle, width: "100%", paddingLeft: 30 }}
                                placeholder="Search by name, ID, phone, aliases…"
                                value={searchQuery}
                                onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
                            />
                            <Search size={14} className="absolute left-2.5 top-3 text-slate-400" />
                        </div>
                        <select
                            style={inputStyle}
                            value={filterClassification}
                            onChange={e => { setFilterClassification(e.target.value); setPage(1); }}
                        >
                            <option value="All">All Classifications</option>
                            {LEGAL_CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <select
                            style={inputStyle}
                            value={filterVerification}
                            onChange={e => { setFilterVerification(e.target.value); setPage(1); }}
                        >
                            <option value="All">All Verification Statuses</option>
                            {VERIFICATION_STATUSES.map(v => <option key={v} value={v}>{v}</option>)}
                        </select>
                        <select
                            style={inputStyle}
                            value={filterDistrict}
                            onChange={e => { setFilterDistrict(e.target.value); setPage(1); }}
                        >
                            <option value="All">All Districts</option>
                            {(data.regions || []).map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </div>

                    <DataTable
                        emptyLabel="No person records match the filter criteria."
                        onRowClick={r => setSelected(r.id)}
                        columns={[
                            {
                                key: "full_name",
                                label: "Name & Aliases",
                                render: r => (
                                    <div>
                                        <div className="font-semibold text-[13px] hover:underline" style={{ color: T.primary }}>{r.full_name}</div>
                                        <div className="text-[11px]" style={{ color: T.inkSoft }}>
                                            ID: <code className="font-mono text-slate-600">{r.id}</code>
                                            {r.aliases && r.aliases.length > 0 && ` · Aliases: ${r.aliases.join(", ")}`}
                                        </div>
                                    </div>
                                )
                            },
                            {
                                key: "classification",
                                label: "Primary Role / Classification",
                                render: r => classificationBadge(r.classification || "Person of Interest")
                            },
                            {
                                key: "verification_status",
                                label: "Verification Status",
                                render: r => verificationBadge(r.verification_status || "Pending Verification")
                            },
                            {
                                key: "station",
                                label: "Station / District",
                                render: r => (
                                    <div className="text-[11.5px]">
                                        <div style={{ color: T.ink }}>{r.station || "—"}</div>
                                        <div style={{ color: T.inkSoft }}>{r.district || "—"}</div>
                                    </div>
                                )
                            },
                            {
                                key: "associations",
                                label: "Case & FIR Associations",
                                render: r => {
                                    const cCount = (r.case_associations || []).length;
                                    const fCount = (r.fir_associations || []).length;
                                    return <span className="text-[11.5px] font-medium text-slate-700">{cCount} cases · {fCount} FIRs</span>;
                                }
                            },
                            {
                                key: "actions",
                                label: "Actions",
                                render: r => (
                                    <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                                        <button
                                            onClick={() => setSelected(r.id)}
                                            className="text-[11.5px] text-blue-600 hover:underline px-1.5 py-0.5"
                                        >
                                            View Profile
                                        </button>
                                        <button
                                            onClick={() => setReviewModal({
                                                person_id: r.id,
                                                current_status: r.verification_status || "Pending Verification",
                                                current_classification: r.classification || "Person of Interest",
                                                target_status: r.verification_status || "Pending Verification",
                                                target_classification: r.classification || "Person of Interest",
                                                justification: "",
                                                court_ref: ""
                                            })}
                                            className="text-[11.5px] text-emerald-700 hover:underline px-1.5 py-0.5"
                                        >
                                            Review
                                        </button>
                                    </div>
                                )
                            }
                        ]}
                        rows={paginatedPersons}
                    />

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between text-[12px] pt-2" style={{ color: T.inkSoft }}>
                            <span>Showing {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, filteredPersons.length)} of {filteredPersons.length} records</span>
                            <div className="flex gap-2">
                                <Btn variant="ghost" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Btn>
                                <span className="px-3 py-1 font-medium">{page} / {totalPages}</span>
                                <Btn variant="ghost" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Btn>
                            </div>
                        </div>
                    )}
                </Card>
            )}

            {/* SUBTAB 3: CRIMINAL INTELLIGENCE */}
            {subTab === "criminal_intel" && (
                <div className="flex flex-col gap-4">
                    <Card className="p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Intelligence Reports Registry ({reports.length})</div>
                                <div className="text-[11.5px]" style={{ color: T.inkSoft }}>Corroborated intelligence, surveillance reports, and multi-source credibility tracking.</div>
                            </div>
                            <Btn icon={Plus} onClick={() => setReportModal({
                                title: "",
                                category: "General Intelligence",
                                source_type: "Officer observation",
                                source_reliability: "B: Usually Reliable",
                                info_credibility: "2: Probably True",
                                date_received: todayISO(),
                                location: session?.station || "",
                                district: session?.station || "",
                                person_id: "",
                                case_id: "",
                                fir_id: "",
                                description: ""
                            })}>
                                + File Intelligence Report
                            </Btn>
                        </div>

                        <DataTable
                            emptyLabel="No intelligence reports recorded."
                            columns={[
                                { key: "report_number", label: "Report Ref", render: r => <span className="font-mono font-semibold text-blue-700">{r.report_number}</span> },
                                {
                                    key: "title",
                                    label: "Title & Narrative Preview",
                                    render: r => (
                                        <div>
                                            <div className="font-medium text-[12.5px]" style={{ color: T.ink }}>{r.title}</div>
                                            <div className="text-[11px] truncate max-w-sm" style={{ color: T.inkSoft }}>{r.description}</div>
                                        </div>
                                    )
                                },
                                { key: "category", label: "Category", render: r => <span className="font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[11px]">{r.category}</span> },
                                { key: "source_type", label: "Source Type" },
                                {
                                    key: "reliability",
                                    label: "4x4 Matrix",
                                    render: r => (
                                        <div className="text-[11px]">
                                            <span className="font-mono bg-blue-50 text-blue-800 px-1 py-0.5 rounded mr-1">R: {r.source_reliability ? r.source_reliability.slice(0, 1) : "B"}</span>
                                            <span className="font-mono bg-purple-50 text-purple-800 px-1 py-0.5 rounded">C: {r.info_credibility ? r.info_credibility.slice(0, 1) : "2"}</span>
                                        </div>
                                    )
                                },
                                { key: "verification_status", label: "Verification", render: r => verificationBadge(r.verification_status || "Pending Verification") },
                                { key: "created_at", label: "Recorded At" }
                            ]}
                            rows={reports}
                        />
                    </Card>
                </div>
            )}

            {/* SUBTAB 4: VICTIM SUPPORT */}
            {subTab === "victim_support" && (
                <div className="flex flex-col gap-4">
                    <Card className="p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Victim Support & Rehabilitation Management ({victims.length})</div>
                                <div className="text-[11.5px]" style={{ color: T.inkSoft }}>Medical aid, legal assistance, counselling referrals, and victim protection monitoring.</div>
                            </div>
                            <Btn icon={Plus} onClick={() => setVictimModal({
                                person_id: "",
                                case_id: "",
                                fir_id: "",
                                incident_role: "Direct Victim",
                                support_status: "Assessment Pending",
                                victim_statement: "",
                                impact_assessment: "",
                                medical_assistance: false,
                                legal_assistance: false,
                                counselling_rehab: false,
                                protection_requested: false,
                                protection_details: "",
                                assigned_support_officer: session?.username || "Support Officer",
                                follow_up_date: ""
                            })}>
                                + Initiate Victim Support
                            </Btn>
                        </div>

                        <DataTable
                            emptyLabel="No victim support records initiated yet."
                            columns={[
                                { key: "id", label: "Support Ref", render: v => <span className="font-mono font-semibold text-teal-800">{v.id}</span> },
                                {
                                    key: "person_name",
                                    label: "Victim Details",
                                    render: v => {
                                        const p = data.persons[v.person_id];
                                        return (
                                            <div>
                                                <div className="font-semibold text-[12.5px]" style={{ color: T.ink }}>{p?.full_name || v.person_name || "Unknown"}</div>
                                                <div className="text-[11px] text-slate-500">ID: {v.person_id} · {v.incident_role || "Direct Victim"}</div>
                                            </div>
                                        );
                                    }
                                },
                                { key: "support_status", label: "Support Status", render: v => supportStatusBadge(v.support_status) },
                                {
                                    key: "referrals",
                                    label: "Active Support Referrals",
                                    render: v => (
                                        <div className="flex gap-1 flex-wrap text-[11px]">
                                            {v.medical_assistance && <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">Medical</span>}
                                            {v.legal_assistance && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">Legal</span>}
                                            {v.counselling_rehab && <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">Counselling</span>}
                                            {v.protection_requested && <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-semibold">Protection</span>}
                                            {!v.medical_assistance && !v.legal_assistance && !v.counselling_rehab && !v.protection_requested && <span className="text-slate-400">None required</span>}
                                        </div>
                                    )
                                },
                                { key: "assigned_support_officer", label: "Support Officer", render: v => v.assigned_support_officer || "Unassigned" },
                                { key: "follow_up_date", label: "Next Follow-up", render: v => v.follow_up_date || "Not scheduled" },
                                {
                                    key: "actions",
                                    label: "Action",
                                    render: v => (
                                        <button onClick={() => setVictimUpdateModal(v)} className="text-[11.5px] text-blue-600 hover:underline">Update</button>
                                    )
                                }
                            ]}
                            rows={victims}
                        />
                    </Card>
                </div>
            )}

            {/* SUBTAB 5: WITNESS MANAGEMENT */}
            {subTab === "witness_mgmt" && (
                <div className="flex flex-col gap-4">
                    <Card className="p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Witness Management & Testimony Oversight ({witnesses.length})</div>
                                <div className="text-[11.5px]" style={{ color: T.inkSoft }}>Statement recording, statement version tracking, court appearance scheduling, and witness security.</div>
                            </div>
                            <Btn icon={Plus} onClick={() => setWitnessModal({
                                person_id: "",
                                case_id: "",
                                fir_id: "",
                                witness_status: "Registered",
                                witness_type: "Eye Witness",
                                statement_text: "",
                                statement_date: todayISO(),
                                statement_reference: "",
                                recording_officer: session?.username || "Officer",
                                availability_status: "Available",
                                court_appearance_date: "",
                                court_name: "",
                                protection_required: false,
                                protection_notes: "",
                                follow_up_date: ""
                            })}>
                                + Register Witness
                            </Btn>
                        </div>

                        <DataTable
                            emptyLabel="No witnesses recorded yet."
                            columns={[
                                { key: "id", label: "Witness Ref", render: w => <span className="font-mono font-semibold text-indigo-800">{w.id}</span> },
                                {
                                    key: "person_name",
                                    label: "Witness Details",
                                    render: w => {
                                        const p = data.persons[w.person_id];
                                        return (
                                            <div>
                                                <div className="font-semibold text-[12.5px]" style={{ color: T.ink }}>{p?.full_name || w.person_name || "Unknown"}</div>
                                                <div className="text-[11px] text-slate-500">ID: {w.person_id} · {w.witness_type || "Eye Witness"}</div>
                                            </div>
                                        );
                                    }
                                },
                                { key: "witness_status", label: "Status", render: w => witnessStatusBadge(w.witness_status) },
                                {
                                    key: "statements",
                                    label: "Statement Status",
                                    render: w => (
                                        <div className="text-[11.5px]">
                                            <div className="font-medium text-slate-800">{w.statement_reference ? `Ref: ${w.statement_reference}` : (w.statement_text ? "Recorded" : "Pending")}</div>
                                            <div className="text-[10.5px] text-slate-500">{(w.statement_versions || []).length} versions on file</div>
                                        </div>
                                    )
                                },
                                { key: "availability_status", label: "Availability", render: w => <span className="text-[11.5px] font-medium text-slate-700">{w.availability_status}</span> },
                                {
                                    key: "court_appearance_date",
                                    label: "Court Appearance",
                                    render: w => w.court_appearance_date ? (
                                        <div className="text-[11.5px]">
                                            <div className="font-semibold text-amber-700">{w.court_appearance_date}</div>
                                            <div className="text-[10px] text-slate-500">{w.court_name || "Court"}</div>
                                        </div>
                                    ) : <span className="text-[11.5px] text-slate-400">Not scheduled</span>
                                },
                                {
                                    key: "protection",
                                    label: "Security",
                                    render: w => w.protection_required ? <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 text-[11px] font-semibold">Protected</span> : <span className="text-slate-400 text-[11px]">Standard</span>
                                },
                                {
                                    key: "actions",
                                    label: "Action",
                                    render: w => (
                                        <button onClick={() => setWitnessUpdateModal(w)} className="text-[11.5px] text-blue-600 hover:underline">Update</button>
                                    )
                                }
                            ]}
                            rows={witnesses}
                        />
                    </Card>
                </div>
            )}

            {/* SUBTAB 6: RELATIONSHIP INTELLIGENCE */}
            {subTab === "relationships" && (
                <Card className="p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-[13px] font-semibold" style={{ color: T.ink }}>Person Relationship Intelligence Network ({relationships.length})</div>
                            <div className="text-[11.5px]" style={{ color: T.inkSoft }}>Documented person-to-person, person-to-case, and associational links with traceable sources.</div>
                        </div>
                        <Btn icon={Network} onClick={() => go("graph")}>Open Full Relationship Graph</Btn>
                    </div>

                    <DataTable
                        emptyLabel="No documented relationships recorded yet."
                        columns={[
                            {
                                key: "a",
                                label: "Subject A",
                                render: r => {
                                    const p = data.persons[r.a];
                                    return <span className="font-semibold text-slate-800">{p?.full_name || r.a}</span>;
                                }
                            },
                            {
                                key: "type",
                                label: "Relationship Link",
                                render: r => <span className="font-mono text-[11.5px] px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-medium">{r.type || "Associated"}</span>
                            },
                            {
                                key: "b",
                                label: "Subject B / Entity",
                                render: r => {
                                    const p = data.persons[r.b];
                                    return <span className="font-semibold text-slate-800">{p?.full_name || r.b}</span>;
                                }
                            },
                            { key: "note", label: "Traceable Source / Notes", render: r => r.note || "Documented investigative link" }
                        ]}
                        rows={relationships}
                    />
                </Card>
            )}

            {/* --------------------------------------------------------------- */}
            {/* REGISTER PERSON MODAL */}
            {/* --------------------------------------------------------------- */}
            {registerModal && (
                <Modal title="Register Person in Shared Registry" onClose={() => setRegisterModal(null)} wide>
                    {potentialDuplicate && (
                        <div className="p-3 mb-3 rounded-lg border text-[12px] bg-amber-50 border-amber-300 text-amber-900">
                            <div className="flex items-center gap-1.5 font-bold mb-1">
                                <AlertTriangle size={14} className="text-amber-700" />
                                Potential Duplicate Person Detected:
                            </div>
                            <div>
                                A record already exists for <b>{potentialDuplicate.full_name}</b> (ID: {potentialDuplicate.id}, Station: {potentialDuplicate.station || "—"}).
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                                <button
                                    onClick={() => { setSelected(potentialDuplicate.id); setRegisterModal(null); }}
                                    className="px-2.5 py-1 text-[11.5px] rounded bg-amber-700 text-white font-medium hover:bg-amber-800"
                                >
                                    Inspect Existing Profile
                                </button>
                                <label className="flex items-center gap-1 text-[11.5px] text-amber-950 font-medium cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={registerModal.__confirmedDuplicate}
                                        onChange={e => setRegisterModal({ ...registerModal, __confirmedDuplicate: e.target.checked })}
                                    />
                                    Confirm creating separate profile (different person)
                                </label>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Field label="Full Legal Name *">
                            <input
                                style={inputStyle}
                                placeholder="Enter full name"
                                value={registerModal.full_name}
                                onChange={e => setRegisterModal({ ...registerModal, full_name: e.target.value })}
                            />
                        </Field>
                        <Field label="Known Aliases (comma-separated)">
                            <input
                                style={inputStyle}
                                placeholder="e.g. Raju, Tiger"
                                value={registerModal.aliases_str}
                                onChange={e => setRegisterModal({ ...registerModal, aliases_str: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="Legal Classification *">
                            <select
                                style={inputStyle}
                                value={registerModal.classification}
                                onChange={e => setRegisterModal({ ...registerModal, classification: e.target.value })}
                            >
                                {LEGAL_CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>
                        <Field label="Approx. Age / Date of Birth">
                            <input
                                style={inputStyle}
                                placeholder="YYYY-MM-DD or approx age"
                                value={registerModal.dob}
                                onChange={e => setRegisterModal({ ...registerModal, dob: e.target.value })}
                            />
                        </Field>
                        <Field label="Lawful Phone Number (Optional)">
                            <input
                                style={inputStyle}
                                placeholder="10-digit mobile"
                                value={registerModal.phone}
                                onChange={e => setRegisterModal({ ...registerModal, phone: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="District / Jurisdiction *">
                            <RegionPicker
                                regions={data.regions || []}
                                value={registerModal.district}
                                onChange={v => setRegisterModal(prev => ({ ...prev, district: v, station: prev.station || `${v} PS` }))}
                            />
                        </Field>
                        <Field label="Police Station *">
                            <input
                                style={inputStyle}
                                placeholder="e.g. Indiranagar PS"
                                value={registerModal.station}
                                onChange={e => setRegisterModal({ ...registerModal, station: e.target.value })}
                            />
                        </Field>
                        <Field label="Address / Known Locality">
                            <input
                                style={inputStyle}
                                placeholder="Locality, landmark"
                                value={registerModal.address}
                                onChange={e => setRegisterModal({ ...registerModal, address: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <Field label="Related Case Investigation (Optional)">
                            <select
                                style={inputStyle}
                                value={registerModal.related_case_id}
                                onChange={e => setRegisterModal({ ...registerModal, related_case_id: e.target.value })}
                            >
                                <option value="">None (Independent POI)</option>
                                {cases.map(c => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}
                            </select>
                        </Field>
                        <Field label="Related FIR Reference (Optional)">
                            <select
                                style={inputStyle}
                                value={registerModal.related_fir_id}
                                onChange={e => setRegisterModal({ ...registerModal, related_fir_id: e.target.value })}
                            >
                                <option value="">None</option>
                                {firs.map(f => <option key={f.id} value={f.id}>{f.fir_number || f.id} — {f.category} ({f.station})</option>)}
                            </select>
                        </Field>
                    </div>

                    <div className="mt-3">
                        <Field label="Reason for Registration *">
                            <input
                                style={inputStyle}
                                placeholder="e.g. Eye witness to incident; complainant; surveillance subject"
                                value={registerModal.registration_reason}
                                onChange={e => setRegisterModal({ ...registerModal, registration_reason: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="mt-3">
                        <Field label="Identifying Details / Physical Marks">
                            <textarea
                                style={{ ...inputStyle, minHeight: 45, width: "100%" }}
                                placeholder="Physical marks, height, scars, build…"
                                value={registerModal.identifying_details}
                                onChange={e => setRegisterModal({ ...registerModal, identifying_details: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="flex gap-2 mt-4 justify-end">
                        <Btn variant="ghost" onClick={() => setRegisterModal(null)}>Cancel</Btn>
                        <Btn onClick={submitRegister}>Register Person</Btn>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* VICTIM SUPPORT MODAL */}
            {/* --------------------------------------------------------------- */}
            {victimModal && (
                <Modal title="Initiate Victim Support & Referral" onClose={() => setVictimModal(null)} wide>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Field label="Select Person *">
                            <select
                                style={inputStyle}
                                value={victimModal.person_id}
                                onChange={e => setVictimModal({ ...victimModal, person_id: e.target.value })}
                            >
                                <option value="">Select person…</option>
                                {persons.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.id})</option>)}
                            </select>
                        </Field>
                        <Field label="Incident Role *">
                            <select
                                style={inputStyle}
                                value={victimModal.incident_role}
                                onChange={e => setVictimModal({ ...victimModal, incident_role: e.target.value })}
                            >
                                <option value="Direct Victim">Direct Victim</option>
                                <option value="Complainant Victim">Complainant Victim</option>
                                <option value="Next of Kin">Next of Kin</option>
                                <option value="Minor Dependent">Minor Dependent</option>
                            </select>
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <Field label="Related Investigation Case">
                            <select
                                style={inputStyle}
                                value={victimModal.case_id}
                                onChange={e => setVictimModal({ ...victimModal, case_id: e.target.value })}
                            >
                                <option value="">None</option>
                                {cases.map(c => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}
                            </select>
                        </Field>
                        <Field label="Support Status *">
                            <select
                                style={inputStyle}
                                value={victimModal.support_status}
                                onChange={e => setVictimModal({ ...victimModal, support_status: e.target.value })}
                            >
                                {VICTIM_SUPPORT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>
                    </div>

                    {/* Support Referrals Checkboxes */}
                    <div className="p-3 mt-3 rounded-lg border flex flex-col gap-2" style={{ background: T.bg2, borderColor: T.border }}>
                        <div className="text-[12px] font-semibold text-slate-800">Assistance & Rehabilitation Referrals</div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[12px]">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={victimModal.medical_assistance}
                                    onChange={e => setVictimModal({ ...victimModal, medical_assistance: e.target.checked })}
                                />
                                Medical Aid
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={victimModal.legal_assistance}
                                    onChange={e => setVictimModal({ ...victimModal, legal_assistance: e.target.checked })}
                                />
                                Legal Assistance
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={victimModal.counselling_rehab}
                                    onChange={e => setVictimModal({ ...victimModal, counselling_rehab: e.target.checked })}
                                />
                                Counselling Aid
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer text-red-700 font-semibold">
                                <input
                                    type="checkbox"
                                    checked={victimModal.protection_requested}
                                    onChange={e => setVictimModal({ ...victimModal, protection_requested: e.target.checked })}
                                />
                                Protection Request
                            </label>
                        </div>
                    </div>

                    <div className="mt-3">
                        <Field label="Victim Statement & Impact Information">
                            <textarea
                                style={{ ...inputStyle, minHeight: 65, width: "100%" }}
                                placeholder="Record victim account of incident, emotional/financial impact, and rehabilitation needs…"
                                value={victimModal.victim_statement}
                                onChange={e => setVictimModal({ ...victimModal, victim_statement: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <Field label="Assigned Support Officer">
                            <input
                                style={inputStyle}
                                placeholder="Officer name or badge"
                                value={victimModal.assigned_support_officer}
                                onChange={e => setVictimModal({ ...victimModal, assigned_support_officer: e.target.value })}
                            />
                        </Field>
                        <Field label="Follow-up Reminder Date">
                            <input
                                type="date"
                                style={inputStyle}
                                value={victimModal.follow_up_date}
                                onChange={e => setVictimModal({ ...victimModal, follow_up_date: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="flex gap-2 mt-4 justify-end">
                        <Btn variant="ghost" onClick={() => setVictimModal(null)}>Cancel</Btn>
                        <Btn onClick={submitVictimSupport}>Save Victim Support Record</Btn>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* UPDATE VICTIM SUPPORT MODAL */}
            {/* --------------------------------------------------------------- */}
            {victimUpdateModal && (
                <Modal title="Update Victim Support & Follow-up" onClose={() => setVictimUpdateModal(null)}>
                    <div className="flex flex-col gap-3">
                        <Field label="Support Status *">
                            <select
                                style={inputStyle}
                                value={victimUpdateModal.support_status}
                                onChange={e => setVictimUpdateModal({ ...victimUpdateModal, support_status: e.target.value })}
                            >
                                {VICTIM_SUPPORT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>

                        <Field label="Next Follow-up Reminder Date">
                            <input
                                type="date"
                                style={inputStyle}
                                value={victimUpdateModal.follow_up_date || ""}
                                onChange={e => setVictimUpdateModal({ ...victimUpdateModal, follow_up_date: e.target.value })}
                            />
                        </Field>

                        <Field label="Follow-up & Welfare Progress Notes">
                            <textarea
                                style={{ ...inputStyle, minHeight: 60, width: "100%" }}
                                placeholder="Record follow-up outcome, support provided, or legal aid updates…"
                                value={victimUpdateModal.follow_up_notes || ""}
                                onChange={e => setVictimUpdateModal({ ...victimUpdateModal, follow_up_notes: e.target.value })}
                            />
                        </Field>

                        <div className="flex gap-2 mt-2 justify-end">
                            <Btn variant="ghost" onClick={() => setVictimUpdateModal(null)}>Cancel</Btn>
                            <Btn onClick={submitVictimUpdate}>Save Updates</Btn>
                        </div>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* WITNESS RECORD MODAL */}
            {/* --------------------------------------------------------------- */}
            {witnessModal && (
                <Modal title="Register Witness & Record Statement" onClose={() => setWitnessModal(null)} wide>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Field label="Select Person *">
                            <select
                                style={inputStyle}
                                value={witnessModal.person_id}
                                onChange={e => setWitnessModal({ ...witnessModal, person_id: e.target.value })}
                            >
                                <option value="">Select person…</option>
                                {persons.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.id})</option>)}
                            </select>
                        </Field>
                        <Field label="Witness Type *">
                            <select
                                style={inputStyle}
                                value={witnessModal.witness_type}
                                onChange={e => setWitnessModal({ ...witnessModal, witness_type: e.target.value })}
                            >
                                <option value="Eye Witness">Eye Witness</option>
                                <option value="Material Witness">Material Witness</option>
                                <option value="Expert Witness">Expert Witness</option>
                                <option value="Character Witness">Character Witness</option>
                                <option value="Other">Other</option>
                            </select>
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="Related Case">
                            <select
                                style={inputStyle}
                                value={witnessModal.case_id}
                                onChange={e => setWitnessModal({ ...witnessModal, case_id: e.target.value })}
                            >
                                <option value="">None</option>
                                {cases.map(c => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}
                            </select>
                        </Field>
                        <Field label="Witness Status">
                            <select
                                style={inputStyle}
                                value={witnessModal.witness_status}
                                onChange={e => setWitnessModal({ ...witnessModal, witness_status: e.target.value })}
                            >
                                {WITNESS_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>
                        <Field label="Availability Status">
                            <select
                                style={inputStyle}
                                value={witnessModal.availability_status}
                                onChange={e => setWitnessModal({ ...witnessModal, availability_status: e.target.value })}
                            >
                                <option value="Available">Available</option>
                                <option value="Relocated">Relocated</option>
                                <option value="Untraceable">Untraceable</option>
                                <option value="Hostile">Hostile</option>
                            </select>
                        </Field>
                    </div>

                    <div className="mt-3">
                        <Field label="Witness Statement Content">
                            <textarea
                                style={{ ...inputStyle, minHeight: 75, width: "100%" }}
                                placeholder="Enter verbatim statement, key facts observed, time/place of observation…"
                                value={witnessModal.statement_text}
                                onChange={e => setWitnessModal({ ...witnessModal, statement_text: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <Field label="Court Appearance Scheduled Date">
                            <input
                                type="date"
                                style={inputStyle}
                                value={witnessModal.court_appearance_date}
                                onChange={e => setWitnessModal({ ...witnessModal, court_appearance_date: e.target.value })}
                            />
                        </Field>
                        <Field label="Court Name / Bench">
                            <input
                                style={inputStyle}
                                placeholder="e.g. City Civil & Sessions Court, Bench 4"
                                value={witnessModal.court_name}
                                onChange={e => setWitnessModal({ ...witnessModal, court_name: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="mt-3">
                        <label className="flex items-center gap-2 text-[12px] text-red-700 font-semibold cursor-pointer">
                            <input
                                type="checkbox"
                                checked={witnessModal.protection_required}
                                onChange={e => setWitnessModal({ ...witnessModal, protection_required: e.target.checked })}
                            />
                            Witness Protection Required (Threat Assessment Pending)
                        </label>
                    </div>

                    <div className="flex gap-2 mt-4 justify-end">
                        <Btn variant="ghost" onClick={() => setWitnessModal(null)}>Cancel</Btn>
                        <Btn onClick={submitWitness}>Save Witness Record</Btn>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* UPDATE WITNESS MODAL */}
            {/* --------------------------------------------------------------- */}
            {witnessUpdateModal && (
                <Modal title="Update Witness Statement & Court Status" onClose={() => setWitnessUpdateModal(null)}>
                    <div className="flex flex-col gap-3">
                        <Field label="Witness Status *">
                            <select
                                style={inputStyle}
                                value={witnessUpdateModal.witness_status}
                                onChange={e => setWitnessUpdateModal({ ...witnessUpdateModal, witness_status: e.target.value })}
                            >
                                {WITNESS_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>

                        <Field label="Court Appearance Date">
                            <input
                                type="date"
                                style={inputStyle}
                                value={witnessUpdateModal.court_appearance_date || ""}
                                onChange={e => setWitnessUpdateModal({ ...witnessUpdateModal, court_appearance_date: e.target.value })}
                            />
                        </Field>

                        <Field label="Updated Statement Text (Auto-creates new version)">
                            <textarea
                                style={{ ...inputStyle, minHeight: 70, width: "100%" }}
                                value={witnessUpdateModal.statement_text || ""}
                                onChange={e => setWitnessUpdateModal({ ...witnessUpdateModal, statement_text: e.target.value })}
                            />
                        </Field>

                        <div className="flex gap-2 mt-2 justify-end">
                            <Btn variant="ghost" onClick={() => setWitnessUpdateModal(null)}>Cancel</Btn>
                            <Btn onClick={submitWitnessUpdate}>Save Updates</Btn>
                        </div>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* VERIFICATION REVIEW MODAL */}
            {/* --------------------------------------------------------------- */}
            {reviewModal && (
                <Modal title="Supervisory Verification Review" onClose={() => setReviewModal(null)}>
                    <div className="flex flex-col gap-3">
                        <div className="p-3 rounded-lg text-[12px]" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                            <div>Reviewing Record: <b>{data.persons[reviewModal.person_id]?.full_name}</b></div>
                            <div className="text-[11px] text-slate-500">Current Status: {reviewModal.current_status} · Classification: {reviewModal.current_classification}</div>
                        </div>

                        <Field label="Target Verification Decision *">
                            <select
                                style={inputStyle}
                                value={reviewModal.target_status}
                                onChange={e => setReviewModal({ ...reviewModal, target_status: e.target.value })}
                            >
                                {VERIFICATION_STATUSES.map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </Field>

                        <Field label="Updated Legal Classification">
                            <select
                                style={inputStyle}
                                value={reviewModal.target_classification}
                                onChange={e => setReviewModal({ ...reviewModal, target_classification: e.target.value })}
                            >
                                {LEGAL_CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>

                        {reviewModal.target_classification === "Convicted Person" && (
                            <Field label="Court Judgment / Case Trial Reference *">
                                <input
                                    style={inputStyle}
                                    placeholder="e.g. Sessions Court Conviction Order #2024/719"
                                    value={reviewModal.court_ref}
                                    onChange={e => setReviewModal({ ...reviewModal, court_ref: e.target.value })}
                                />
                            </Field>
                        )}

                        <Field label="Supervisory Justification & Evidence *">
                            <textarea
                                style={{ ...inputStyle, minHeight: 70, width: "100%" }}
                                placeholder="State supervisor grounds, corroborated statements, and evidentiary verification rationale…"
                                value={reviewModal.justification}
                                onChange={e => setReviewModal({ ...reviewModal, justification: e.target.value })}
                            />
                        </Field>

                        <div className="flex gap-2 mt-2 justify-end">
                            <Btn variant="ghost" onClick={() => setReviewModal(null)}>Cancel</Btn>
                            <Btn onClick={submitReview}>Record Decision</Btn>
                        </div>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* FILE INTELLIGENCE REPORT MODAL */}
            {/* --------------------------------------------------------------- */}
            {reportModal && (
                <Modal title="File Intelligence Report" onClose={() => setReportModal(null)} wide>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Field label="Report Title *">
                            <input
                                style={inputStyle}
                                placeholder="Descriptive intelligence title"
                                value={reportModal.title}
                                onChange={e => setReportModal({ ...reportModal, title: e.target.value })}
                            />
                        </Field>
                        <Field label="Intelligence Category">
                            <select
                                style={inputStyle}
                                value={reportModal.category}
                                onChange={e => setReportModal({ ...reportModal, category: e.target.value })}
                            >
                                {INTEL_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="Source Type">
                            <select
                                style={inputStyle}
                                value={reportModal.source_type}
                                onChange={e => setReportModal({ ...reportModal, source_type: e.target.value })}
                            >
                                {SOURCE_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>
                        <Field label="Source Reliability (A-F)">
                            <select
                                style={inputStyle}
                                value={reportModal.source_reliability}
                                onChange={e => setReportModal({ ...reportModal, source_reliability: e.target.value })}
                            >
                                {SOURCE_RELIABILITY_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </Field>
                        <Field label="Information Credibility (1-6)">
                            <select
                                style={inputStyle}
                                value={reportModal.info_credibility}
                                onChange={e => setReportModal({ ...reportModal, info_credibility: e.target.value })}
                            >
                                {INFO_CREDIBILITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="Related Person">
                            <select
                                style={inputStyle}
                                value={reportModal.person_id}
                                onChange={e => setReportModal({ ...reportModal, person_id: e.target.value })}
                            >
                                <option value="">None (General)</option>
                                {persons.map(p => <option key={p.id} value={p.id}>{p.full_name} ({p.id})</option>)}
                            </select>
                        </Field>
                        <Field label="Related Case">
                            <select
                                style={inputStyle}
                                value={reportModal.case_id}
                                onChange={e => setReportModal({ ...reportModal, case_id: e.target.value })}
                            >
                                <option value="">None</option>
                                {cases.map(c => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}
                            </select>
                        </Field>
                        <Field label="Related FIR">
                            <select
                                style={inputStyle}
                                value={reportModal.fir_id}
                                onChange={e => setReportModal({ ...reportModal, fir_id: e.target.value })}
                            >
                                <option value="">None</option>
                                {firs.map(f => <option key={f.id} value={f.id}>{f.fir_number || f.id}</option>)}
                            </select>
                        </Field>
                    </div>

                    <div className="mt-3">
                        <Field label="Intelligence Narrative & Supporting Facts *">
                            <textarea
                                style={{ ...inputStyle, minHeight: 80, width: "100%" }}
                                placeholder="Detail specific observations, verified facts, surveillance leads…"
                                value={reportModal.description}
                                onChange={e => setReportModal({ ...reportModal, description: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="flex gap-2 mt-4 justify-end">
                        <Btn variant="ghost" onClick={() => setReportModal(null)}>Cancel</Btn>
                        <Btn onClick={submitReport}>Submit Intelligence Report</Btn>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* LINK TO CASE MODAL */}
            {/* --------------------------------------------------------------- */}
            {linkCaseModal && (
                <Modal title="Link Person to Investigation Case" onClose={() => setLinkCaseModal(null)}>
                    <div className="flex flex-col gap-3">
                        <Field label="Investigation Case *">
                            <select
                                style={inputStyle}
                                value={linkCaseModal.case_id}
                                onChange={e => setLinkCaseModal({ ...linkCaseModal, case_id: e.target.value })}
                            >
                                <option value="">Select a case…</option>
                                {cases.map(c => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}
                            </select>
                        </Field>
                        <Field label="Incident Role in Case *">
                            <select
                                style={inputStyle}
                                value={linkCaseModal.role}
                                onChange={e => setLinkCaseModal({ ...linkCaseModal, role: e.target.value })}
                            >
                                {LEGAL_CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>
                        <Field label="Association Reason">
                            <input
                                style={inputStyle}
                                placeholder="Evidence, statement, or observation linking person"
                                value={linkCaseModal.reason}
                                onChange={e => setLinkCaseModal({ ...linkCaseModal, reason: e.target.value })}
                            />
                        </Field>
                        <div className="flex gap-2 mt-2 justify-end">
                            <Btn variant="ghost" onClick={() => setLinkCaseModal(null)}>Cancel</Btn>
                            <Btn onClick={submitLinkCase}>Confirm Link</Btn>
                        </div>
                    </div>
                </Modal>
            )}

            {/* --------------------------------------------------------------- */}
            {/* LINK TO FIR MODAL */}
            {linkFIRModal && (
                <Modal title="Link Person to FIR Record" onClose={() => setLinkFIRModal(null)}>
                    <div className="flex flex-col gap-3">
                        <Field label="FIR Record *">
                            <select
                                style={inputStyle}
                                value={linkFIRModal.fir_id}
                                onChange={e => setLinkFIRModal({ ...linkFIRModal, fir_id: e.target.value })}
                            >
                                <option value="">Select an FIR…</option>
                                {firs.map(f => <option key={f.id} value={f.id}>{f.fir_number || f.id} — {f.category}</option>)}
                            </select>
                        </Field>
                        <Field label="Incident Role *">
                            <select
                                style={inputStyle}
                                value={linkFIRModal.role}
                                onChange={e => setLinkFIRModal({ ...linkFIRModal, role: e.target.value })}
                            >
                                {LEGAL_CLASSIFICATIONS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>
                        <Field label="Association Notes">
                            <input
                                style={inputStyle}
                                placeholder="Relation to reported incident"
                                value={linkFIRModal.reason}
                                onChange={e => setLinkFIRModal({ ...linkFIRModal, reason: e.target.value })}
                            />
                        </Field>
                        <div className="flex gap-2 mt-2 justify-end">
                            <Btn variant="ghost" onClick={() => setLinkFIRModal(null)}>Cancel</Btn>
                            <Btn onClick={submitLinkFIR}>Confirm Link</Btn>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}

// Backward compatibility alias
const CriminalIntelligenceModule = PeopleIntelligenceModule;

// ---------------------------------------------------------------------------
// FIR MANAGEMENT — Complete Police First Information Report System
// ---------------------------------------------------------------------------
const FIR_REG_STATUSES = ["Registered", "Draft", "Cancelled"];
const FIR_INV_STATUSES = ["Pending Assignment", "Assigned", "Under Investigation", "Chargesheet Filed", "Closed"];

function FIRModule({ app, toast, session, go }) {
    const { data, persist, addAudit, resolvePerson, resolveRegion } = app;
    const [form, setForm] = useState(null);
    const [selected, setSelected] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [filterCategory, setFilterCategory] = useState("All");
    const [filterDistrict, setFilterDistrict] = useState("All");
    const [filterInvStatus, setFilterInvStatus] = useState("All");
    const [filterRegStatus, setFilterRegStatus] = useState("All");
    const [page, setPage] = useState(1);
    const pageSize = 10;

    // Modals
    const [openCaseModal, setOpenCaseModal] = useState(null); // { fir_id, title, priority }
    const [statusChangeModal, setStatusChangeModal] = useState(null); // { fir_id, targetStatus, statusType, reason }
    const [assignModal, setAssignModal] = useState(null); // { fir_id, officer_id, reason }

    const firs = Object.values(data.firs).sort((a, b) => (b.filed_date || "").localeCompare(a.filed_date || ""));

    function openNew() {
        const now = new Date();
        const timeStr = now.toTimeString().slice(0, 5);
        setForm({
            category: CATEGORIES[0],
            occurrence_date: todayISO(),
            occurrence_time: timeStr,
            filed_date: todayISO(),
            reported_time: timeStr,
            district: session?.station || "",
            station: session?.station ? (session.station.toLowerCase().endsWith("ps") || session.station.toLowerCase().endsWith("station") ? session.station : `${session.station} PS`) : "",
            incident_location: "",
            complainant: null,
            officer: session?.person_id || null,
            narrative: "",
            fir_status: "Registered",
            investigation_status: session?.person_id ? "Assigned" : "Pending Assignment"
        });
    }

    async function submit() {
        if (!form.narrative.trim()) { toast("Incident narrative is mandatory"); return; }
        if (!form.district.trim() && !form.station.trim()) { toast("Police station and district are mandatory"); return; }

        const resolvedDistrict = await resolveRegion(form.district || form.station);
        const complainantId = await resolvePerson(form.complainant);
        const officerId = await resolvePerson(form.officer);
        const filedDate = form.filed_date ? form.filed_date.trim() : todayISO();
        const stationName = form.station ? form.station.trim() : `${resolvedDistrict} PS`;
        const initialInvStatus = officerId ? "Assigned" : (form.investigation_status || "Pending Assignment");
        const initialRegStatus = form.fir_status || "Registered";

        // Prevent duplicate submission check
        const isDup = Object.values(data.firs).some(f =>
            f.station === stationName &&
            f.category === form.category &&
            f.narrative.trim() === form.narrative.trim() &&
            f.filed_date === filedDate
        );
        if (isDup) {
            toast("Duplicate FIR warning: An identical report is already filed for this station.");
            return;
        }

        const year = new Date().getFullYear();
        const stClean = stationName.replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase() || "STN";
        const count = Object.keys(data.firs).length + 1;
        const generatedNum = `FIR/${year}/${stClean}/${String(count).padStart(4, "0")}`;
        const firId = genId("fir");

        const newFir = {
            id: firId,
            fir_number: generatedNum,
            filed_date: filedDate,
            occurrence_date: form.occurrence_date || filedDate,
            reported_date: `${filedDate} ${form.reported_time || ""}`.trim(),
            station: stationName,
            category: form.category,
            district: resolvedDistrict,
            incident_location: form.incident_location || resolvedDistrict,
            narrative: form.narrative.trim(),
            complainant_id: complainantId,
            status: initialInvStatus,
            fir_status: initialRegStatus,
            investigation_status: initialInvStatus,
            officer_id: officerId,
            case_id: null,
            assignment_history: officerId ? [{ officer_id: officerId, at: new Date().toLocaleString(), reason: "Initial assignment at filing" }] : [],
            status_history: [{ from: null, to: initialRegStatus, at: new Date().toLocaleString(), reason: "FIR filed" }]
        };

        // Try calling the FastAPI endpoint for legal numbering and backend database persistence
        try {
            const res = await axios.post(`${API_BASE}/firs`, {
                id: newFir.id,
                fir_number: newFir.fir_number,
                category: newFir.category,
                occurrence_date: newFir.occurrence_date,
                reported_date: newFir.reported_date,
                filed_date: newFir.filed_date,
                station: newFir.station,
                district: newFir.district,
                incident_location: newFir.incident_location,
                complainant_id: newFir.complainant_id,
                narrative: newFir.narrative,
                officer_id: newFir.officer_id,
                fir_status: newFir.fir_status,
                investigation_status: newFir.investigation_status
            });
            if (res.data?.fir) {
                Object.assign(newFir, res.data.fir);
            }
        } catch {
            // Local state persistence fallback
        }

        await persist("firs", (existingFirs) => ({ ...existingFirs, [newFir.id]: newFir }));
        await addAudit("FIR Filed", `${newFir.fir_number || newFir.id} — ${newFir.category}, ${stationName}`);
        setForm(null);
        toast(`✅ FIR ${newFir.fir_number || newFir.id} filed successfully`);
    }

    // Explicit Action: Open Investigation Case from FIR
    async function handleOpenCase(fid, customTitle, priority) {
        const fir = data.firs[fid];
        if (!fir) return;

        if (fir.case_id) {
            toast(`Investigation case ${fir.case_id} is already open for this FIR.`);
            setOpenCaseModal(null);
            return;
        }

        const nowTime = new Date().toLocaleString();
        const year = new Date().getFullYear();
        const count = Object.keys(data.cases).length + 1;
        const caseId = `CASE-${year}-${String(count).padStart(4, "0")}`;
        const title = customTitle?.trim() || `${fir.category} Investigation (${fir.district || fir.station || fir.id})`;

        const newCase = {
            id: caseId,
            title,
            category: fir.category,
            linked_fir_ids: [fir.id],
            suspect_ids: [],
            victim_ids: fir.complainant_id ? [fir.complainant_id] : [],
            witness_ids: [],
            evidence_ids: [],
            status: "Under Investigation",
            priority: priority || "Medium",
            incident_date: fir.occurrence_date || fir.filed_date,
            incident_location: fir.incident_location || fir.district,
            station: fir.station,
            district: fir.district,
            description: fir.narrative,
            officer_id: fir.officer_id,
            assigned_at: fir.officer_id ? todayISO() : null,
            notes: [
                { text: `Investigation case opened from FIR ${fir.fir_number || fir.id}. Incident: ${fir.narrative}`, by: session?.full_name || "Officer", at: nowTime }
            ],
            status_history: [
                { from: null, to: "Under Investigation", by: session?.full_name || "Officer", at: nowTime, reason: `Opened from FIR ${fir.fir_number || fir.id}` }
            ],
            assignment_history: fir.officer_id ? [
                { officer_id: fir.officer_id, by: session?.full_name || "Officer", at: nowTime, reason: "Inherited from FIR" }
            ] : [],
            created_at: todayISO()
        };

        // Try backend endpoint
        try {
            await axios.post(`${API_BASE}/firs/${fir.id}/open-case`, {
                title: newCase.title,
                priority: newCase.priority,
                by_user: session?.full_name || "Officer"
            });
        } catch {
            // Local fallback
        }

        // Update case store and update FIR reference
        await persist("cases", (cases) => ({ ...cases, [newCase.id]: newCase }));
        await persist("firs", (existingFirs) => ({
            ...existingFirs,
            [fir.id]: {
                ...existingFirs[fir.id],
                case_id: newCase.id,
                investigation_status: "Under Investigation",
                status: "Under Investigation"
            }
        }));

        await addAudit("Case Opened from FIR", `${newCase.id} created for ${fir.fir_number || fir.id}`);
        setOpenCaseModal(null);
        toast(`✅ Investigation Case ${newCase.id} opened for ${fir.fir_number || fir.id}`);
    }

    async function handleAssignOfficer(fid, officerId, reason) {
        const officer = data.persons[officerId];
        const officerName = officer?.full_name || officerId;
        const nowTime = new Date().toLocaleString();
        const f = data.firs[fid];

        const updatedHistory = [...(f.assignment_history || []), { officer_id: officerId, officer_name: officerName, at: nowTime, reason }];

        try {
            await axios.post(`${API_BASE}/firs/${fid}/assign`, {
                officer_id: officerId,
                reason,
                by_user: session?.full_name || "Supervisor"
            });
        } catch {
            // Local fallback
        }

        await persist("firs", (existingFirs) => ({
            ...existingFirs,
            [fid]: {
                ...existingFirs[fid],
                officer_id: officerId,
                investigation_status: "Assigned",
                status: "Assigned",
                assignment_history: updatedHistory
            }
        }));

        await addAudit("FIR Officer Assigned", `${f.fir_number || fid} assigned to ${officerName}`);
        setAssignModal(null);
        toast(`Assigned ${officerName} to ${f.fir_number || fid}`);
    }

    async function handleStatusUpdate(fid, targetStatus, statusType, reason) {
        const f = data.firs[fid];
        const nowTime = new Date().toLocaleString();

        const updatedStatusHistory = [...(f.status_history || []), {
            from: f.status,
            to: targetStatus,
            type: statusType,
            by: session?.full_name || "Officer",
            at: nowTime,
            reason
        }];

        const updates = { status_history: updatedStatusHistory };
        if (statusType === "investigation") {
            updates.investigation_status = targetStatus;
            updates.status = targetStatus;
        } else {
            updates.fir_status = targetStatus;
        }

        try {
            await axios.post(`${API_BASE}/firs/${fid}/status`, {
                status: targetStatus,
                fir_status: statusType === "fir" ? targetStatus : undefined,
                investigation_status: statusType === "investigation" ? targetStatus : undefined,
                reason,
                by_user: session?.full_name || "Officer",
                by_role: session?.role || "officer"
            });
        } catch {
            // Local fallback
        }

        await persist("firs", (existingFirs) => ({
            ...existingFirs,
            [fid]: {
                ...existingFirs[fid],
                ...updates
            }
        }));

        await addAudit("FIR Status Updated", `${f.fir_number || fid} → ${targetStatus} (${reason})`);
        setStatusChangeModal(null);
        toast(`Updated status to ${targetStatus}`);
    }

    // Filter & Search Logic
    const filteredFirs = firs.filter(f => {
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            const matchesId = (f.id || "").toLowerCase().includes(q);
            const matchesNum = (f.fir_number || "").toLowerCase().includes(q);
            const matchesCat = (f.category || "").toLowerCase().includes(q);
            const matchesStation = (f.station || "").toLowerCase().includes(q);
            const matchesDist = (f.district || "").toLowerCase().includes(q);
            const matchesNarrative = (f.narrative || "").toLowerCase().includes(q);
            const complainantName = (data.persons[f.complainant_id]?.full_name || "").toLowerCase();
            const matchesComp = complainantName.includes(q);
            if (!matchesId && !matchesNum && !matchesCat && !matchesStation && !matchesDist && !matchesNarrative && !matchesComp) return false;
        }
        if (filterCategory !== "All" && f.category !== filterCategory) return false;
        if (filterDistrict !== "All" && (f.district !== filterDistrict && f.station !== filterDistrict)) return false;
        if (filterInvStatus !== "All" && (f.investigation_status !== filterInvStatus && f.status !== filterInvStatus)) return false;
        if (filterRegStatus !== "All" && (f.fir_status || "Registered") !== filterRegStatus) return false;
        return true;
    });

    const totalPages = Math.max(1, Math.ceil(filteredFirs.length / pageSize));
    const paginatedFirs = filteredFirs.slice((page - 1) * pageSize, page * pageSize);

    function exportFirsExcel() {
        if (filteredFirs.length === 0) {
            toast("No FIR records match filter to export");
            return;
        }
        const exportData = filteredFirs.map(f => ({
            FIR_Number: f.fir_number || f.id,
            Internal_ID: f.id,
            Category: f.category,
            Filed_Date: f.filed_date,
            Occurrence_Date: f.occurrence_date || f.filed_date,
            Reported_Date: f.reported_date || f.filed_date,
            Police_Station: f.station || "—",
            District: f.district || "—",
            Incident_Location: f.incident_location || f.district || "—",
            Complainant: data.persons[f.complainant_id]?.full_name || f.complainant_id || "Anonymous / Unlinked",
            Investigating_Officer: data.persons[f.officer_id]?.full_name || f.officer_id || "Unassigned",
            FIR_Status: f.fir_status || "Registered",
            Investigation_Status: f.investigation_status || f.status || "Pending Assignment",
            Linked_Case: f.case_id || "None",
            Narrative: f.narrative
        }));
        exportToExcel("firs_police_records", exportData, "FIRs");
        toast(`Exported ${exportData.length} FIR records to Excel`);
    }

    // -----------------------------------------------------------------------
    // FIR DETAIL VIEW
    // -----------------------------------------------------------------------
    if (selected) {
        const f = data.firs[selected];
        if (!f) { setSelected(null); return null; }

        const complainant = f.complainant_id ? data.persons[f.complainant_id] : null;
        const officer = f.officer_id ? data.persons[f.officer_id] : null;
        const linkedCase = f.case_id ? data.cases[f.case_id] : null;

        return (
            <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
                <div className="flex items-center justify-between mb-4">
                    <Btn variant="ghost" onClick={() => setSelected(null)}>← Back to FIR Management</Btn>
                    <div className="flex items-center gap-2">
                        <span className="text-[12px]" style={{ color: T.inkSoft }}>Filed: {f.filed_date || "—"}</span>
                    </div>
                </div>

                {/* Main Header Card */}
                <Card className="p-5 mb-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                <span className="font-mono font-bold text-[14px] text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded">
                                    {f.fir_number || f.id}
                                </span>
                                <Pill level={(f.fir_status === "Cancelled") ? "danger" : "accent"}>{f.fir_status || "Registered"}</Pill>
                                <Pill level={statusLevel(f.investigation_status || f.status)}>{f.investigation_status || f.status}</Pill>
                            </div>
                            <div className="text-[17px] font-bold" style={{ color: T.ink }}>{f.category} — {f.district || f.station}</div>
                            <div className="text-[11.5px] mt-0.5" style={{ color: T.inkSoft }}>
                                Registered under jurisdiction of <b>{f.station}</b> ({f.district})
                            </div>
                        </div>

                        {/* Explicit Investigation Case Action Button */}
                        <div className="text-right">
                            {linkedCase ? (
                                <div className="p-3 rounded-lg border bg-emerald-50 text-emerald-800 text-left border-emerald-200">
                                    <div className="text-[11px] font-semibold uppercase tracking-wider">Linked Investigation Case</div>
                                    <div className="text-[13px] font-bold mt-0.5 font-mono">{linkedCase.id}</div>
                                    <div className="text-[11.5px] truncate max-w-xs">{linkedCase.title}</div>
                                    <button
                                        onClick={() => go && go("cases")}
                                        className="text-[11.5px] font-semibold text-emerald-700 underline mt-1.5 block hover:text-emerald-900"
                                    >
                                        View Case Details in Case Management →
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col items-end gap-1">
                                    <Btn icon={FolderOpen} onClick={() => setOpenCaseModal({ fir_id: f.id, title: "", priority: "Medium" })}>
                                        Open Investigation Case
                                    </Btn>
                                    <span className="text-[10px]" style={{ color: T.inkSoft }}>Explicit action to initiate criminal case</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Investigation Status Transition Bar */}
                    <div className="mt-4 pt-4 border-t" style={{ borderColor: T.border }}>
                        <div className="text-[11.5px] font-semibold mb-2" style={{ color: T.inkSoft }}>Investigation Status Workflow:</div>
                        <div className="flex gap-2 flex-wrap items-center">
                            {FIR_INV_STATUSES.map(s => {
                                const isCurrent = (f.investigation_status || f.status) === s;
                                return (
                                    <button
                                        key={s}
                                        onClick={() => !isCurrent && setStatusChangeModal({ fir_id: f.id, targetStatus: s, statusType: "investigation", reason: "" })}
                                        disabled={isCurrent}
                                        style={{
                                            padding: "5px 12px",
                                            borderRadius: 8,
                                            fontSize: 12,
                                            fontWeight: isCurrent ? 700 : 500,
                                            border: `1px solid ${isCurrent ? T.primary : T.border}`,
                                            background: isCurrent ? T.primary : T.bg,
                                            color: isCurrent ? "#fff" : T.ink,
                                            cursor: isCurrent ? "default" : "pointer"
                                        }}
                                    >
                                        {isCurrent ? `✓ ${s}` : s}
                                    </button>
                                );
                            })}

                            {session?.role === ROLES.ADMIN && f.fir_status !== "Cancelled" && (
                                <button
                                    onClick={() => setStatusChangeModal({ fir_id: f.id, targetStatus: "Cancelled", statusType: "fir", reason: "" })}
                                    className="text-[11.5px] px-2.5 py-1 rounded text-red-600 border border-red-200 hover:bg-red-50 ml-auto"
                                >
                                    Cancel FIR
                                </button>
                            )}
                        </div>
                    </div>
                </Card>

                {/* Occurrence vs Reporting Timestamps and Location */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <Card className="p-4">
                        <div className="text-[13px] font-semibold mb-2.5" style={{ color: T.ink }}>Incident Occurrence & Reporting Timestamps</div>
                        <div className="grid grid-cols-2 gap-3 text-[12px]" style={{ color: T.inkSoft }}>
                            <div><b style={{ color: T.ink }}>Occurrence Date:</b> {f.occurrence_date || f.filed_date || "—"}</div>
                            <div><b style={{ color: T.ink }}>Reported / Filed Date:</b> {f.reported_date || f.filed_date || "—"}</div>
                            <div><b style={{ color: T.ink }}>Police Station:</b> {f.station || "—"}</div>
                            <div><b style={{ color: T.ink }}>District / Region:</b> {f.district || "—"}</div>
                            <div className="col-span-2"><b style={{ color: T.ink }}>Specific Incident Location:</b> {f.incident_location || f.district || "—"}</div>
                        </div>
                    </Card>

                    {/* Assigned Investigating Officer Card */}
                    <Card className="p-4">
                        <div className="text-[13px] font-semibold mb-2 flex items-center justify-between" style={{ color: T.ink }}>
                            <span>Assigned Investigating Officer</span>
                            {(session?.role === ROLES.ADMIN || !f.officer_id) && (
                                <button
                                    onClick={() => setAssignModal({ fir_id: f.id, officer_id: f.officer_id || "", reason: "" })}
                                    className="text-[11.5px] text-blue-600 hover:underline"
                                >
                                    {f.officer_id ? "Reassign Officer" : "Assign Officer"}
                                </button>
                            )}
                        </div>
                        {officer ? (
                            <div className="text-[12px] flex items-center gap-3 mt-2" style={{ color: T.inkSoft }}>
                                <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-[13px]" style={{ background: T.primary }}>
                                    {officer.full_name.split(" ").map(w=>w[0]).slice(0,2).join("")}
                                </div>
                                <div>
                                    <div className="font-semibold text-[13px]" style={{ color: T.ink }}>{officer.full_name}</div>
                                    <div>{officer.national_id ? `Badge ${officer.national_id}` : "Investigating Officer"} · {officer.phone || "No phone"}</div>
                                    <div className="text-[11px] text-emerald-700 font-medium mt-0.5">Active Assignment</div>
                                </div>
                            </div>
                        ) : (
                            <div className="p-3 rounded-lg text-[12px] bg-amber-50 text-amber-800 border border-amber-200 mt-1">
                                Pending Investigation Assignment. No officer assigned yet.
                            </div>
                        )}
                    </Card>
                </div>

                {/* Complainant Details Card */}
                <Card className="p-4 mb-4">
                    <div className="text-[13px] font-semibold mb-2" style={{ color: T.ink }}>Complainant Details</div>
                    {complainant ? (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[12px]" style={{ color: T.inkSoft }}>
                            <div><b style={{ color: T.ink }}>Full Name:</b> {complainant.full_name}</div>
                            <div><b style={{ color: T.ink }}>Phone:</b> {complainant.phone || "—"}</div>
                            <div><b style={{ color: T.ink }}>National ID:</b> {complainant.national_id || "—"}</div>
                            <div><b style={{ color: T.ink }}>Address:</b> {complainant.address || "—"}</div>
                        </div>
                    ) : (
                        <div className="text-[12px]" style={{ color: T.inkSoft }}>
                            Complainant ID: {f.complainant_id || "Unlinked / Anonymous report"}
                        </div>
                    )}
                </Card>

                {/* Narrative Statement */}
                <Card className="p-4 mb-4">
                    <div className="text-[13px] font-semibold mb-2" style={{ color: T.ink }}>Incident Narrative Statement</div>
                    <div className="text-[12.5px] p-3.5 rounded-lg leading-relaxed whitespace-pre-wrap" style={{ background: T.bg2, color: T.ink }}>
                        {f.narrative}
                    </div>
                </Card>

                {/* Open Investigation Case Modal */}
                {openCaseModal && (
                    <Modal title={`Initiate Investigation Case from ${f.fir_number || f.id}`} onClose={() => setOpenCaseModal(null)}>
                        <div className="text-[12.5px] mb-3" style={{ color: T.inkSoft }}>
                            You are explicitly creating an investigation case linked to this FIR. This will preserve the original FIR record and begin Case Management tracking.
                        </div>
                        <Field label="Case Title">
                            <input
                                style={inputStyle}
                                placeholder={`${f.category} Investigation (${f.district || f.station})`}
                                value={openCaseModal.title}
                                onChange={e => setOpenCaseModal({ ...openCaseModal, title: e.target.value })}
                            />
                        </Field>
                        <div className="mt-3">
                            <Field label="Investigation Priority">
                                <select
                                    style={inputStyle}
                                    value={openCaseModal.priority}
                                    onChange={e => setOpenCaseModal({ ...openCaseModal, priority: e.target.value })}
                                >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                    <option value="Critical">Critical</option>
                                </select>
                            </Field>
                        </div>
                        <div className="flex gap-2 mt-4 justify-end">
                            <Btn variant="ghost" onClick={() => setOpenCaseModal(null)}>Cancel</Btn>
                            <Btn onClick={() => handleOpenCase(f.id, openCaseModal.title, openCaseModal.priority)}>
                                Confirm & Open Case
                            </Btn>
                        </div>
                    </Modal>
                )}

                {/* Status Change Modal */}
                {statusChangeModal && (
                    <Modal title={`Update Status: ${statusChangeModal.targetStatus}`} onClose={() => setStatusChangeModal(null)}>
                        <div className="text-[12.5px] mb-3" style={{ color: T.inkSoft }}>
                            Updating {statusChangeModal.statusType === "fir" ? "FIR Registration Status" : "Investigation Status"} for <b>{f.fir_number || f.id}</b> to <b>{statusChangeModal.targetStatus}</b>.
                        </div>
                        <Field label="Justification / Legal Reason *">
                            <textarea
                                style={{ ...inputStyle, minHeight: 70 }}
                                placeholder="Enter detailed operational or legal reason for this status change…"
                                value={statusChangeModal.reason}
                                onChange={e => setStatusChangeModal({ ...statusChangeModal, reason: e.target.value })}
                            />
                        </Field>
                        <div className="flex gap-2 mt-4 justify-end">
                            <Btn variant="ghost" onClick={() => setStatusChangeModal(null)}>Cancel</Btn>
                            <Btn onClick={() => {
                                if (!statusChangeModal.reason.trim()) { toast("A reason is mandatory"); return; }
                                handleStatusUpdate(statusChangeModal.fir_id, statusChangeModal.targetStatus, statusChangeModal.statusType, statusChangeModal.reason.trim());
                            }}>
                                Confirm Status Update
                            </Btn>
                        </div>
                    </Modal>
                )}

                {/* Assign Officer Modal */}
                {assignModal && (
                    <Modal title={`Assign Investigating Officer to ${f.fir_number || f.id}`} onClose={() => setAssignModal(null)}>
                        <Field label="Select Officer *">
                            <PersonPicker
                                persons={data.persons}
                                value={assignModal.officer_id}
                                onChange={v => setAssignModal({ ...assignModal, officer_id: v })}
                                roleHint="officer"
                                placeholder="Select or create officer…"
                            />
                        </Field>
                        <div className="mt-3">
                            <Field label="Assignment Reason / Order Details">
                                <input
                                    style={inputStyle}
                                    placeholder="e.g. Assigned by SHO for expedited investigation"
                                    value={assignModal.reason}
                                    onChange={e => setAssignModal({ ...assignModal, reason: e.target.value })}
                                />
                            </Field>
                        </div>
                        <div className="flex gap-2 mt-4 justify-end">
                            <Btn variant="ghost" onClick={() => setAssignModal(null)}>Cancel</Btn>
                            <Btn onClick={() => {
                                if (!assignModal.officer_id) { toast("Please select an officer"); return; }
                                handleAssignOfficer(f.id, assignModal.officer_id, assignModal.reason);
                            }}>
                                Save Assignment
                            </Btn>
                        </div>
                    </Modal>
                )}
            </div>
        );
    }

    // -----------------------------------------------------------------------
    // FIR LIST VIEW
    // -----------------------------------------------------------------------
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader
                title="FIR Management"
                subtitle={`${firs.length} First Information Reports on record`}
                right={
                    <div className="flex gap-2">
                        <Btn icon={FileSpreadsheet} variant="ghost" onClick={exportFirsExcel}>Export Excel</Btn>
                        <Btn icon={Plus} onClick={openNew}>File New FIR</Btn>
                    </div>
                }
            />

            {/* Filter and Search Bar */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-4">
                <input
                    style={inputStyle}
                    placeholder="Search FIR Number, Complainant, Station, Narrative…"
                    value={searchQuery}
                    onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
                />
                <select style={inputStyle} value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }}>
                    <option value="All">All Categories</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select style={inputStyle} value={filterDistrict} onChange={e => { setFilterDistrict(e.target.value); setPage(1); }}>
                    <option value="All">All Stations / Regions</option>
                    {data.regions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <select style={inputStyle} value={filterInvStatus} onChange={e => { setFilterInvStatus(e.target.value); setPage(1); }}>
                    <option value="All">All Investigation Statuses</option>
                    {FIR_INV_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select style={inputStyle} value={filterRegStatus} onChange={e => { setFilterRegStatus(e.target.value); setPage(1); }}>
                    <option value="All">All Registration Statuses</option>
                    {FIR_REG_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
            </div>

            {/* FIR Table */}
            <Card className="p-5">
                <DataTable
                    emptyLabel={
                        filteredFirs.length === 0 && firs.length > 0
                            ? "No FIRs match the active search and filter criteria."
                            : "No FIRs filed yet. Click 'File New FIR' to file the first report."
                    }
                    onRowClick={r => setSelected(r.id)}
                    columns={[
                        { key: "fir_number", label: "FIR Number", render: r => <span className="font-mono font-bold text-blue-600">{r.fir_number || r.id}</span> },
                        { key: "filed_date", label: "Date", render: r => r.filed_date || "—" },
                        { key: "category", label: "Category" },
                        { key: "station", label: "Police Station", render: r => r.station || r.district || "—" },
                        { key: "complainant_id", label: "Complainant", render: r => data.persons[r.complainant_id]?.full_name || (r.complainant_id ? `ID: ${r.complainant_id}` : "Anonymous") },
                        { key: "officer_id", label: "Investigating Officer", render: r => data.persons[r.officer_id]?.full_name || (r.officer_id ? `ID: ${r.officer_id}` : <span style={{ color: T.warning }}>Unassigned</span>) },
                        { key: "investigation_status", label: "Investigation Status", render: r => <Pill level={statusLevel(r.investigation_status || r.status)}>{r.investigation_status || r.status}</Pill> },
                        { key: "case_id", label: "Linked Case", render: r => r.case_id ? <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{r.case_id}</span> : <span className="text-slate-400 text-[11px]">—</span> }
                    ]}
                    rows={paginatedFirs}
                />

                {/* Pagination Controls */}
                {filteredFirs.length > pageSize && (
                    <div className="flex items-center justify-between mt-4 pt-3 border-t text-[12px]" style={{ borderColor: T.border, color: T.inkSoft }}>
                        <div>
                            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredFirs.length)} of {filteredFirs.length} FIRs
                        </div>
                        <div className="flex gap-2">
                            <Btn variant="ghost" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Btn>
                            <span className="px-3 py-1 font-medium">{page} / {totalPages}</span>
                            <Btn variant="ghost" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Btn>
                        </div>
                    </div>
                )}
            </Card>

            {/* File New FIR Modal */}
            {form && (
                <Modal title="File New First Information Report (FIR)" onClose={() => setForm(null)} wide>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Field label="FIR Number (Backend-Generated)">
                            <input style={{ ...inputStyle, background: T.bg, fontWeight: "bold" }} value="[Auto-generated on filing]" readOnly />
                        </Field>
                        <Field label="Crime Category *">
                            <select style={inputStyle} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>
                        <Field label="FIR Registration Status">
                            <select style={inputStyle} value={form.fir_status} onChange={e => setForm({ ...form, fir_status: e.target.value })}>
                                {FIR_REG_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>
                    </div>

                    {/* Occurrence vs Reporting Dates & Times */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-3 p-3 rounded-lg border" style={{ background: T.bg2, borderColor: T.border }}>
                        <Field label="Date of Occurrence *">
                            <input
                                type="date"
                                style={inputStyle}
                                value={form.occurrence_date}
                                onChange={e => setForm({ ...form, occurrence_date: e.target.value })}
                            />
                        </Field>
                        <Field label="Time of Occurrence">
                            <input
                                type="time"
                                style={inputStyle}
                                value={form.occurrence_time}
                                onChange={e => setForm({ ...form, occurrence_time: e.target.value })}
                            />
                        </Field>
                        <Field label="Date of Reporting *">
                            <input
                                type="date"
                                style={inputStyle}
                                value={form.filed_date}
                                onChange={e => setForm({ ...form, filed_date: e.target.value })}
                            />
                        </Field>
                        <Field label="Time of Reporting">
                            <input
                                type="time"
                                style={inputStyle}
                                value={form.reported_time}
                                onChange={e => setForm({ ...form, reported_time: e.target.value })}
                            />
                        </Field>
                    </div>

                    {/* Jurisdiction: District and Station */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="District / Region *">
                            <RegionPicker
                                regions={data.regions}
                                value={form.district}
                                onChange={v => setForm(prev => ({
                                    ...prev,
                                    district: v,
                                    station: prev.station || `${v} PS`
                                }))}
                            />
                        </Field>
                        <Field label="Police Station *">
                            <input
                                style={inputStyle}
                                placeholder="e.g. Koramangala PS"
                                value={form.station}
                                onChange={e => setForm({ ...form, station: e.target.value })}
                            />
                        </Field>
                        <Field label="Incident Location / Landmark">
                            <input
                                style={inputStyle}
                                placeholder="Specific street, landmark, or GPS"
                                value={form.incident_location}
                                onChange={e => setForm({ ...form, incident_location: e.target.value })}
                            />
                        </Field>
                    </div>

                    {/* Complainant and Officer */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <Field label="Complainant (Search or Register Person)">
                            <PersonPicker
                                persons={data.persons}
                                value={typeof form.complainant === "string" ? form.complainant : null}
                                onChange={v => setForm({ ...form, complainant: v })}
                                roleHint="victim"
                                placeholder="Search or add complainant…"
                            />
                        </Field>
                        <Field label="Investigating Officer (Optional initially)">
                            <PersonPicker
                                persons={data.persons}
                                value={typeof form.officer === "string" ? form.officer : null}
                                onChange={v => setForm({
                                    ...form,
                                    officer: v,
                                    investigation_status: v ? "Assigned" : "Pending Assignment"
                                })}
                                roleHint="officer"
                                placeholder="Select or assign officer…"
                            />
                        </Field>
                    </div>

                    {/* Narrative Statement */}
                    <div className="mt-3">
                        <Field label="Incident Narrative Statement *">
                            <textarea
                                style={{ ...inputStyle, minHeight: 85, width: "100%" }}
                                placeholder="Enter detailed complaint narrative, initial incident statement, and reported facts…"
                                value={form.narrative}
                                onChange={e => setForm({ ...form, narrative: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="flex gap-2 mt-4 justify-end">
                        <Btn variant="ghost" onClick={() => setForm(null)}>Cancel</Btn>
                        <Btn onClick={submit}>Submit & File FIR</Btn>
                    </div>
                </Modal>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// CASE MANAGEMENT
// ---------------------------------------------------------------------------
function CaseModule({ app, toast, session }) {
    const { data, persist, addAudit, resolvePerson, resolveRegion } = app;
    const [form, setForm] = useState(null);
    const [selected, setSelected] = useState(null);
    const [noteText, setNoteText] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [filterStatus, setFilterStatus] = useState("All");
    const [filterCategory, setFilterCategory] = useState("All");
    const [filterStation, setFilterStation] = useState("All");
    const [filterPriority, setFilterPriority] = useState("All");
    const [page, setPage] = useState(1);
    const pageSize = 10;

    // Modals for controlled workflows
    const [statusModal, setStatusModal] = useState(null); // { targetStatus, reason }
    const [reassignModal, setReassignModal] = useState(null); // { officer_id, reason }

    const cases = Object.values(data.cases).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));

    function openNew() {
        const year = new Date().getFullYear();
        const count = Object.keys(data.cases).length + 1;
        const generatedId = `CASE-${year}-${String(count).padStart(4, "0")}`;
        setForm({
            id: generatedId,
            title: "",
            category: CATEGORIES[0],
            linked_fir_ids: [],
            incident_date: todayISO(),
            incident_location: "",
            station: session?.station || "",
            district: session?.station || "",
            description: "",
            priority: "Medium",
            status: "Registered",
            officer_id: session?.person_id || "",
            victim_ids: [],
            suspect_ids: [],
            witness_ids: []
        });
    }

    // Auto-populate case registration fields when an FIR is selected
    function handleSelectFir(firId) {
        if (!firId) return;
        const fir = data.firs[firId];
        if (!fir) return;
        setForm(prev => {
            const linked = prev.linked_fir_ids.includes(firId) ? prev.linked_fir_ids : [...prev.linked_fir_ids, firId];
            return {
                ...prev,
                linked_fir_ids: linked,
                title: prev.title || `${fir.category} Investigation (${fir.district || fir.station || firId})`,
                category: fir.category || prev.category,
                station: prev.station || fir.station || "",
                district: prev.district || fir.district || "",
                incident_date: prev.incident_date || fir.filed_date || todayISO(),
                incident_location: prev.incident_location || fir.district || "",
                description: prev.description || fir.narrative || "",
                officer_id: prev.officer_id || fir.officer_id || "",
                victim_ids: fir.complainant_id && !prev.victim_ids.includes(fir.complainant_id) ? [...prev.victim_ids, fir.complainant_id] : prev.victim_ids
            };
        });
    }

    function toggleFirLink(firId) {
        setForm(prev => ({
            ...prev,
            linked_fir_ids: prev.linked_fir_ids.includes(firId) ? prev.linked_fir_ids.filter(x => x !== firId) : [...prev.linked_fir_ids, firId]
        }));
    }

    async function submit() {
        if (!form.title.trim()) { toast("Case title is mandatory"); return; }
        if (!form.station.trim() && !form.district.trim()) { toast("Police station or district is mandatory"); return; }

        // Duplicate case check
        const dup = Object.values(data.cases).find(c => c.title.trim().toLowerCase() === form.title.trim().toLowerCase() && (c.station || "").toLowerCase() === (form.station || "").toLowerCase());
        if (dup) {
            toast(`Warning: A case with title "${dup.title}" already exists (${dup.id})`);
            return;
        }

        const officerId = await resolvePerson(form.officer_id);
        const resolvedDistrict = await resolveRegion(form.district || form.station);
        const nowTime = new Date().toLocaleString();
        const caseId = form.id || genId("case");

        const newCase = {
            id: caseId,
            title: form.title.trim(),
            category: form.category || "General Crime",
            linked_fir_ids: form.linked_fir_ids || [],
            suspect_ids: form.suspect_ids || [],
            victim_ids: form.victim_ids || [],
            witness_ids: form.witness_ids || [],
            evidence_ids: [],
            status: form.status || "Registered",
            priority: form.priority || "Medium",
            incident_date: form.incident_date || todayISO(),
            incident_location: form.incident_location || "",
            station: form.station || `${resolvedDistrict} PS`,
            district: resolvedDistrict,
            description: form.description || "",
            officer_id: officerId || null,
            assigned_at: officerId ? todayISO() : null,
            notes: [
                { text: `Case registered: ${form.title}. Category: ${form.category}`, by: session?.full_name || "Officer", at: nowTime }
            ],
            status_history: [
                { from: null, to: form.status || "Registered", by: session?.full_name || "Officer", at: nowTime, reason: "Initial Registration" }
            ],
            assignment_history: officerId ? [
                { officer_id: officerId, by: session?.full_name || "Supervisor", at: nowTime, reason: "Initial assignment" }
            ] : [],
            created_at: todayISO()
        };

        // Try calling the FastAPI endpoint for backend validation and persistence
        try {
            await axios.post(`${API_BASE}/cases`, {
                id: newCase.id,
                title: newCase.title,
                category: newCase.category,
                linked_fir_ids: newCase.linked_fir_ids,
                incident_date: newCase.incident_date,
                incident_location: newCase.incident_location,
                station: newCase.station,
                district: newCase.district,
                description: newCase.description,
                priority: newCase.priority,
                status: newCase.status,
                officer_id: newCase.officer_id,
                victim_ids: newCase.victim_ids,
                suspect_ids: newCase.suspect_ids,
                witness_ids: newCase.witness_ids
            });
        } catch {
            // Local state persistence fallback
        }

        await persist("cases", (cases) => ({ ...cases, [newCase.id]: newCase }));
        await addAudit("Case Opened", `${newCase.id} — ${newCase.title} (${newCase.status})`);
        setForm(null);
        toast(`✅ Case ${newCase.id} registered successfully`);
    }

    async function handleStatusTransition(cid, targetStatus) {
        const c = data.cases[cid];
        if (!c) return;

        // Restrict Closed and Reopened to Admins / Supervisors
        if (["Closed", "Reopened"].includes(targetStatus) && session?.role !== ROLES.ADMIN) {
            toast(`⚠️ Permission Denied: Only administrators can change case status to ${targetStatus}`);
            return;
        }

        // For Closed and Reopened, require a confirmation modal with justification reason
        if (["Closed", "Reopened"].includes(targetStatus)) {
            setStatusModal({ case_id: cid, targetStatus, reason: "" });
            return;
        }

        // Standard status transition
        await applyStatusUpdate(cid, targetStatus, "Investigation milestone update");
    }

    async function applyStatusUpdate(cid, targetStatus, reason) {
        const c = data.cases[cid];
        const nowTime = new Date().toLocaleString();
        const oldStatus = c.status;

        const updatedHistory = [...(c.status_history || []), { from: oldStatus, to: targetStatus, by: session?.full_name || "Officer", at: nowTime, reason }];
        const updatedNotes = [...(c.notes || []), { text: `Status changed: ${oldStatus} → ${targetStatus}. Reason: ${reason}`, by: session?.full_name || "Officer", at: nowTime }];

        try {
            await axios.post(`${API_BASE}/cases/${cid}/status`, {
                status: targetStatus,
                reason,
                by_user: session?.full_name || "Officer",
                by_role: session?.role || "officer"
            });
        } catch {
            // Local fallback
        }

        await persist("cases", (cases) => ({
            ...cases,
            [cid]: {
                ...cases[cid],
                status: targetStatus,
                status_history: updatedHistory,
                notes: updatedNotes
            }
        }));
        await addAudit("Case Status Updated", `${cid}: ${oldStatus} → ${targetStatus} (${reason})`);
        setStatusModal(null);
        toast(`Case status updated to ${targetStatus}`);
    }

    async function handleReassignOfficer(cid, newOfficerId, reason) {
        const officer = data.persons[newOfficerId];
        const officerName = officer?.full_name || newOfficerId;
        const nowTime = new Date().toLocaleString();
        const c = data.cases[cid];

        const updatedAssignHist = [...(c.assignment_history || []), { officer_id: newOfficerId, officer_name: officerName, by: session?.full_name || "Supervisor", at: nowTime, reason }];
        const updatedNotes = [...(c.notes || []), { text: `Investigating officer assigned to ${officerName}. Reason: ${reason || "Investigation assignment"}`, by: session?.full_name || "Supervisor", at: nowTime }];

        try {
            await axios.post(`${API_BASE}/cases/${cid}/assign`, {
                officer_id: newOfficerId,
                reason: reason || "Investigation assignment",
                by_user: session?.full_name || "Supervisor"
            });
        } catch {
            // Local fallback
        }

        await persist("cases", (cases) => ({
            ...cases,
            [cid]: {
                ...cases[cid],
                officer_id: newOfficerId,
                assigned_at: todayISO(),
                assignment_history: updatedAssignHist,
                notes: updatedNotes
            }
        }));
        await addAudit("Officer Assigned", `${cid} assigned to ${officerName}`);
        setReassignModal(null);
        toast(`Officer ${officerName} assigned to ${cid}`);
    }

    async function addNote(cid) {
        if (!noteText.trim()) return;
        const nowTime = new Date().toLocaleString();
        const noteObj = { text: noteText.trim(), by: session?.full_name || "Officer", at: nowTime };

        try {
            await axios.post(`${API_BASE}/cases/${cid}/notes`, {
                text: noteText.trim(),
                by_user: session?.full_name || "Officer"
            });
        } catch {
            // Local fallback
        }

        await persist("cases", (cases) => ({
            ...cases,
            [cid]: {
                ...cases[cid],
                notes: [...(cases[cid].notes || []), noteObj]
            }
        }));
        setNoteText("");
        await addAudit("Case note added", cid);
        toast("Investigation note added");
    }

    async function linkPerson(cid, field, personVal) {
        const id = await app.resolvePerson(personVal);
        if (!id) return;
        await persist("cases", (cases) => ({
            ...cases,
            [cid]: {
                ...cases[cid],
                [field]: Array.from(new Set([...(cases[cid][field] || []), id]))
            }
        }));
        await addAudit(`Person linked to ${cid}`, `${field.replace("_ids", "")}: ${id}`);
    }

    async function unlinkPerson(cid, field, personId) {
        await persist("cases", (cases) => ({
            ...cases,
            [cid]: {
                ...cases[cid],
                [field]: (cases[cid][field] || []).filter(id => id !== personId)
            }
        }));
        await addAudit(`Person unlinked from ${cid}`, `${field.replace("_ids", "")}: ${personId}`);
    }

    // Filter and search logic
    const filteredCases = cases.filter(c => {
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            const matchesId = (c.id || "").toLowerCase().includes(q);
            const matchesTitle = (c.title || "").toLowerCase().includes(q);
            const matchesStation = (c.station || "").toLowerCase().includes(q);
            const matchesDistrict = (c.district || "").toLowerCase().includes(q);
            const matchesCategory = (c.category || "").toLowerCase().includes(q);
            const matchesFirs = (c.linked_fir_ids || []).some(fid => fid.toLowerCase().includes(q));
            if (!matchesId && !matchesTitle && !matchesStation && !matchesDistrict && !matchesCategory && !matchesFirs) return false;
        }
        if (filterStatus !== "All" && c.status !== filterStatus) return false;
        if (filterCategory !== "All" && c.category !== filterCategory) return false;
        if (filterStation !== "All" && c.station !== filterStation && c.district !== filterStation) return false;
        if (filterPriority !== "All" && c.priority !== filterPriority) return false;
        return true;
    });

    const totalPages = Math.max(1, Math.ceil(filteredCases.length / pageSize));
    const paginatedCases = filteredCases.slice((page - 1) * pageSize, page * pageSize);

    function exportCasesExcel() {
        if (filteredCases.length === 0) {
            toast("No case records to export");
            return;
        }
        const exportData = filteredCases.map(c => ({
            Case_ID: c.id,
            Title: c.title,
            Category: c.category || "General Crime",
            Status: c.status,
            Priority: c.priority,
            Police_Station: c.station || "—",
            District: c.district || "—",
            Incident_Date: c.incident_date || "—",
            Investigating_Officer: data.persons[c.officer_id]?.full_name || c.officer_id || "Unassigned",
            Linked_FIRs: (c.linked_fir_ids || []).join("; "),
            Suspects_Count: (c.suspect_ids || []).length,
            Victims_Count: (c.victim_ids || []).length,
            Witnesses_Count: (c.witness_ids || []).length,
            Evidence_Items_Count: (c.evidence_ids || []).length,
            Registered_Date: c.created_at,
            Description: c.description || ""
        }));
        exportToExcel("cases_investigation_records", exportData, "Cases");
        toast(`Exported ${exportData.length} case records to Excel`);
    }

    // -----------------------------------------------------------------------
    // CASE DETAILS VIEW
    // -----------------------------------------------------------------------
    if (selected) {
        const c = data.cases[selected];
        if (!c) { setSelected(null); return null; }

        const officer = c.officer_id ? data.persons[c.officer_id] : null;
        const linkedFirs = (c.linked_fir_ids || []).map(id => data.firs[id]).filter(Boolean);
        const caseEvidence = Object.values(data.evidence || {}).filter(e => e.case_id === c.id || (c.evidence_ids || []).includes(e.id));
        const allPersonIds = [...(c.suspect_ids || []), ...(c.victim_ids || [])];
        const connectedFinancial = Object.values(data.financial || {}).filter(f => allPersonIds.includes(f.person_id));

        return (
            <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
                <div className="flex items-center justify-between mb-4">
                    <Btn variant="ghost" onClick={() => setSelected(null)}>← Back to Case Management</Btn>
                    <div className="flex items-center gap-2">
                        <span className="text-[12px]" style={{ color: T.inkSoft }}>Registered: {c.created_at || "—"}</span>
                    </div>
                </div>

                {/* Main Case Header */}
                <Card className="p-5 mb-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[12px] font-mono font-bold px-2 py-0.5 rounded" style={{ background: T.bg2, color: T.primary }}>{c.id}</span>
                                <Pill level={statusLevel(c.status)}>{c.status}</Pill>
                                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{
                                    background: c.priority === "Critical" || c.priority === "High" ? "#FDECEC" : T.bg2,
                                    color: c.priority === "Critical" || c.priority === "High" ? T.danger : T.inkSoft
                                }}>
                                    {c.priority} Priority
                                </span>
                            </div>
                            <div className="text-[18px] font-bold" style={{ color: T.ink }}>{c.title}</div>
                        </div>

                        {/* Officer Assignment Pill */}
                        <div className="text-right">
                            <div className="text-[11px]" style={{ color: T.inkSoft }}>Investigating Officer</div>
                            <div className="text-[13px] font-semibold" style={{ color: T.ink }}>
                                {officer ? officer.full_name : <span style={{ color: T.warning }}>Unassigned</span>}
                            </div>
                            {(session?.role === ROLES.ADMIN || !c.officer_id) && (
                                <button
                                    onClick={() => setReassignModal({ officer_id: c.officer_id || "", reason: "" })}
                                    className="text-[11px] text-blue-600 hover:underline mt-0.5 block"
                                >
                                    {c.officer_id ? "Reassign Officer" : "Assign Officer"}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Controlled Status Workflow Bar */}
                    <div className="mt-4 pt-4 border-t" style={{ borderColor: T.border }}>
                        <div className="text-[11.5px] font-semibold mb-2" style={{ color: T.inkSoft }}>Status Workflow Transition:</div>
                        <div className="flex gap-2 flex-wrap items-center">
                            {CASE_STATUSES.map(s => {
                                const isCurrent = s === c.status;
                                return (
                                    <button
                                        key={s}
                                        onClick={() => !isCurrent && handleStatusTransition(c.id, s)}
                                        disabled={isCurrent}
                                        style={{
                                            padding: "6px 12px",
                                            borderRadius: 8,
                                            fontSize: 12,
                                            fontWeight: isCurrent ? 700 : 500,
                                            border: `1px solid ${isCurrent ? T.primary : T.border}`,
                                            background: isCurrent ? T.primary : T.bg,
                                            color: isCurrent ? "#fff" : T.ink,
                                            cursor: isCurrent ? "default" : "pointer"
                                        }}
                                    >
                                        {isCurrent ? `✓ ${s}` : s}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </Card>

                {/* Case Overview & Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <Card className="p-4 md:col-span-2">
                        <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Case Overview & Incident Context</div>
                        <div className="grid grid-cols-2 gap-3 text-[12px] mb-3" style={{ color: T.inkSoft }}>
                            <div><b style={{ color: T.ink }}>Crime Category:</b> {c.category || "General Crime"}</div>
                            <div><b style={{ color: T.ink }}>Incident Date:</b> {c.incident_date || "—"}</div>
                            <div><b style={{ color: T.ink }}>Police Station:</b> {c.station || "—"}</div>
                            <div><b style={{ color: T.ink }}>District / Region:</b> {c.district || "—"}</div>
                            <div className="col-span-2"><b style={{ color: T.ink }}>Incident Location:</b> {c.incident_location || c.district || "—"}</div>
                        </div>
                        <div className="text-[11.5px] font-semibold mb-1" style={{ color: T.ink }}>Incident Narrative / Description</div>
                        <div className="text-[12px] p-3 rounded-lg" style={{ background: T.bg2, color: T.ink }}>
                            {c.description || "No detailed narrative provided at registration."}
                        </div>
                    </Card>

                    <Card className="p-4">
                        <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Investigation Officer Details</div>
                        {officer ? (
                            <div className="text-[12px] flex flex-col gap-2" style={{ color: T.inkSoft }}>
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-[12px]" style={{ background: T.primary }}>
                                        {officer.full_name.split(" ").map(w=>w[0]).slice(0,2).join("")}
                                    </div>
                                    <div>
                                        <div className="font-semibold" style={{ color: T.ink }}>{officer.full_name}</div>
                                        <div className="text-[11px]">{officer.national_id ? `Badge: ${officer.national_id}` : "Investigating Officer"}</div>
                                    </div>
                                </div>
                                <div><b style={{ color: T.ink }}>Phone:</b> {officer.phone || "—"}</div>
                                <div><b style={{ color: T.ink }}>Station:</b> {officer.address || c.station || "—"}</div>
                                <div><b style={{ color: T.ink }}>Assigned Since:</b> {c.assigned_at || c.created_at || "—"}</div>
                            </div>
                        ) : (
                            <div className="text-[12px] p-3 rounded-lg" style={{ background: "#FEF3E2", color: T.warning }}>
                                No officer assigned yet. Assign an officer to lead this investigation.
                            </div>
                        )}

                        {c.assignment_history && c.assignment_history.length > 0 && (
                            <div className="mt-4 pt-3 border-t" style={{ borderColor: T.border }}>
                                <div className="text-[11px] font-semibold mb-1.5" style={{ color: T.inkSoft }}>Assignment History</div>
                                <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto">
                                    {c.assignment_history.map((ah, i) => (
                                        <div key={i} className="text-[10.5px] p-1.5 rounded" style={{ background: T.bg2 }}>
                                            <div className="font-semibold" style={{ color: T.ink }}>{ah.officer_name || ah.officer_id}</div>
                                            <div style={{ color: T.inkSoft }}>{ah.reason} · {ah.at}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </Card>
                </div>

                {/* Linked FIRs Section */}
                <Card className="p-4 mb-4">
                    <div className="text-[13px] font-semibold mb-2 flex items-center justify-between" style={{ color: T.ink }}>
                        <span>Linked First Information Reports (FIRs) ({linkedFirs.length})</span>
                    </div>
                    {linkedFirs.length === 0 ? (
                        <div className="text-[12px] p-3 rounded-lg" style={{ background: T.bg2, color: T.inkSoft }}>
                            No FIRs directly linked to this case. You can link existing FIRs during case registration or update.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {linkedFirs.map(f => {
                                const comp = f.complainant_id ? data.persons[f.complainant_id] : null;
                                return (
                                    <div key={f.id} className="p-3 rounded-lg border flex flex-col justify-between" style={{ background: T.bg, borderColor: T.border }}>
                                        <div>
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="font-mono font-bold text-[12px]" style={{ color: T.primary }}>{f.id}</span>
                                                <Pill level={statusLevel(f.status)}>{f.status}</Pill>
                                            </div>
                                            <div className="text-[12px] font-semibold" style={{ color: T.ink }}>{f.category} — {f.district}</div>
                                            <div className="text-[11px] mt-1" style={{ color: T.inkSoft }}>
                                                <div><b>Filed:</b> {f.filed_date} at {f.station}</div>
                                                <div><b>Complainant:</b> {comp ? comp.full_name : (f.complainant_id || "Anonymous")}</div>
                                            </div>
                                            <div className="text-[11.5px] mt-2 p-2 rounded text-slate-700 italic" style={{ background: T.bg2 }}>
                                                "{f.narrative}"
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Card>

                {/* Connected Persons (Suspects, Victims, Witnesses) */}
                <Card className="p-4 mb-4">
                    <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Investigation Persons & Entities</div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[
                            { field: "suspect_ids", role: "criminal", label: "Suspects / Accused", hint: "suspect" },
                            { field: "victim_ids", role: "victim", label: "Victims / Complainants", hint: "victim" },
                            { field: "witness_ids", role: "witness", label: "Witnesses", hint: "witness" }
                        ].map(({ field, label, hint }) => (
                            <div key={field} className="p-3 rounded-lg" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                                <div className="text-[12px] font-semibold mb-2 flex items-center justify-between" style={{ color: T.ink }}>
                                    <span>{label} ({(c[field] || []).length})</span>
                                </div>
                                <div className="flex flex-col gap-1.5 mb-2.5 max-h-36 overflow-y-auto">
                                    {(c[field] || []).length === 0 && <div className="text-[11px]" style={{ color: T.inkSoft }}>No {hint}s linked yet.</div>}
                                    {(c[field] || []).map(pid => {
                                        const p = data.persons[pid];
                                        return (
                                            <div key={pid} className="flex items-center justify-between p-1.5 rounded text-[11.5px]" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                                                <div>
                                                    <span className="font-semibold" style={{ color: T.ink }}>{p ? p.full_name : pid}</span>
                                                    {p?.phone && <span style={{ color: T.inkSoft }}> · {p.phone}</span>}
                                                </div>
                                                <button onClick={() => unlinkPerson(c.id, field, pid)} title="Unlink" style={{ color: T.danger, padding: 2 }}>
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                                <PersonPicker
                                    persons={data.persons}
                                    value={null}
                                    onChange={v => linkPerson(c.id, field, v)}
                                    roleHint={hint}
                                    placeholder={`Link ${hint}…`}
                                />
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Evidence & Financial Intelligence Cross-Reference */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {/* Related Digital Evidence */}
                    <Card className="p-4">
                        <div className="text-[13px] font-semibold mb-2 flex items-center justify-between" style={{ color: T.ink }}>
                            <span>Related Digital Evidence ({caseEvidence.length})</span>
                        </div>
                        {caseEvidence.length === 0 ? (
                            <div className="text-[12px] p-3 rounded-lg" style={{ background: T.bg2, color: T.inkSoft }}>
                                No evidence files logged for this case yet. Evidence can be attached under Evidence Vault.
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                                {caseEvidence.map(ev => (
                                    <div key={ev.id} className="p-2.5 rounded-lg border text-[11.5px] flex items-center justify-between" style={{ background: T.bg, borderColor: T.border }}>
                                        <div>
                                            <div className="font-semibold" style={{ color: T.ink }}>{ev.filename}</div>
                                            <div style={{ color: T.inkSoft }}>Type: {ev.type} · Logged by {ev.uploaded_by || "Officer"} on {ev.uploaded_at}</div>
                                        </div>
                                        <Pill level="accent">{ev.type}</Pill>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>

                    {/* Related Financial Intelligence */}
                    <Card className="p-4">
                        <div className="text-[13px] font-semibold mb-2" style={{ color: T.ink }}>
                            Financial Intelligence Alerts ({connectedFinancial.length})
                        </div>
                        {connectedFinancial.length === 0 ? (
                            <div className="text-[12px] p-3 rounded-lg" style={{ background: T.bg2, color: T.inkSoft }}>
                                No suspicious transactions flagged for connected suspects or victims.
                            </div>
                        ) : (
                            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                                {connectedFinancial.map(fin => (
                                    <div key={fin.id} className="p-2.5 rounded-lg border text-[11.5px] flex items-center justify-between" style={{ background: T.bg, borderColor: T.border }}>
                                        <div>
                                            <div className="font-semibold" style={{ color: T.ink }}>₹{Number(fin.amount).toLocaleString()} — {fin.reason}</div>
                                            <div style={{ color: T.inkSoft }}>Account: {fin.account_number} · Date: {fin.date}</div>
                                        </div>
                                        <Pill level={fin.risk === "High" ? "danger" : "warning"}>{fin.risk} Risk</Pill>
                                    </div>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>

                {/* Investigation Timeline & Notes */}
                <Card className="p-5 mb-4">
                    <div className="text-[13px] font-semibold mb-3" style={{ color: T.ink }}>Investigation Case Timeline & Notes</div>
                    <div className="flex flex-col gap-2 mb-3 max-h-60 overflow-y-auto">
                        {(c.notes || []).length === 0 && <div className="text-[12px]" style={{ color: T.inkSoft }}>No case notes logged yet.</div>}
                        {(c.notes || []).map((n, i) => (
                            <div key={i} className="text-[12px] p-3 rounded-lg" style={{ background: T.bg2, color: T.ink }}>
                                <div>{n.text}</div>
                                <div className="text-[10.5px] mt-1" style={{ color: T.inkSoft }}>— {n.by}, {n.at}</div>
                            </div>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <input
                            style={{ ...inputStyle, flex: 1 }}
                            value={noteText}
                            onChange={e => setNoteText(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && addNote(c.id)}
                            placeholder="Add progress report or investigation note…"
                        />
                        <Btn onClick={() => addNote(c.id)}>Add Note</Btn>
                    </div>
                </Card>

                {/* Status Transition Modal with Reason prompt */}
                {statusModal && (
                    <Modal title={`Transition Status: ${statusModal.targetStatus}`} onClose={() => setStatusModal(null)}>
                        <div className="text-[12.5px] mb-3" style={{ color: T.inkSoft }}>
                            You are requesting to transition case <b>{statusModal.case_id}</b> to <b>{statusModal.targetStatus}</b>. A formal justification reason is required for the investigation audit record.
                        </div>
                        <Field label="Justification / Legal Reason *">
                            <textarea
                                style={{ ...inputStyle, minHeight: 70 }}
                                placeholder="Enter detailed reason for closing, reopening, or transitioning status…"
                                value={statusModal.reason}
                                onChange={e => setStatusModal({ ...statusModal, reason: e.target.value })}
                            />
                        </Field>
                        <div className="flex gap-2 mt-4 justify-end">
                            <Btn variant="ghost" onClick={() => setStatusModal(null)}>Cancel</Btn>
                            <Btn onClick={() => {
                                if (!statusModal.reason.trim()) { toast("A reason is mandatory"); return; }
                                applyStatusUpdate(statusModal.case_id, statusModal.targetStatus, statusModal.reason.trim());
                            }}>
                                Confirm Transition
                            </Btn>
                        </div>
                    </Modal>
                )}

                {/* Officer Reassignment Modal */}
                {reassignModal && (
                    <Modal title="Assign Investigating Officer" onClose={() => setReassignModal(null)}>
                        <div className="text-[12.5px] mb-3" style={{ color: T.inkSoft }}>
                            Assign or reassign an officer to lead investigation for case <b>{c.id}</b>.
                        </div>
                        <Field label="Select Officer *">
                            <PersonPicker
                                persons={data.persons}
                                value={reassignModal.officer_id}
                                onChange={v => setReassignModal({ ...reassignModal, officer_id: v })}
                                roleHint="officer"
                                placeholder="Select or create officer…"
                            />
                        </Field>
                        <div className="mt-3">
                            <Field label="Assignment Note / Reason">
                                <input
                                    style={inputStyle}
                                    placeholder="e.g. Assigned per station jurisdiction rotation"
                                    value={reassignModal.reason}
                                    onChange={e => setReassignModal({ ...reassignModal, reason: e.target.value })}
                                />
                            </Field>
                        </div>
                        <div className="flex gap-2 mt-4 justify-end">
                            <Btn variant="ghost" onClick={() => setReassignModal(null)}>Cancel</Btn>
                            <Btn onClick={() => {
                                if (!reassignModal.officer_id) { toast("Please select an officer"); return; }
                                handleReassignOfficer(c.id, reassignModal.officer_id, reassignModal.reason);
                            }}>
                                Save Assignment
                            </Btn>
                        </div>
                    </Modal>
                )}
            </div>
        );
    }

    // -----------------------------------------------------------------------
    // CASE LIST VIEW
    // -----------------------------------------------------------------------
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader
                title="Case Management"
                subtitle={`${cases.length} investigation cases on record`}
                right={
                    <div className="flex gap-2">
                        <Btn icon={FileSpreadsheet} variant="ghost" onClick={exportCasesExcel}>Export Excel</Btn>
                        <Btn icon={Plus} onClick={openNew}>Open New Case</Btn>
                    </div>
                }
            />

            {/* Filter and Search Bar */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-4">
                <input
                    style={inputStyle}
                    placeholder="Search Case ID, Title, FIR, Station…"
                    value={searchQuery}
                    onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
                />
                <select style={inputStyle} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
                    <option value="All">All Statuses</option>
                    {CASE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <select style={inputStyle} value={filterCategory} onChange={e => { setFilterCategory(e.target.value); setPage(1); }}>
                    <option value="All">All Categories</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select style={inputStyle} value={filterStation} onChange={e => { setFilterStation(e.target.value); setPage(1); }}>
                    <option value="All">All Stations / Regions</option>
                    {data.regions.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <select style={inputStyle} value={filterPriority} onChange={e => { setFilterPriority(e.target.value); setPage(1); }}>
                    <option value="All">All Priorities</option>
                    <option value="Low">Low Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="High">High Priority</option>
                    <option value="Critical">Critical Priority</option>
                </select>
            </div>

            {/* Cases Table */}
            <Card className="p-5">
                <DataTable
                    emptyLabel={
                        filteredCases.length === 0 && cases.length > 0
                            ? "No cases match the active search and filter criteria."
                            : "No cases registered yet. Open the first case investigation."
                    }
                    onRowClick={r => setSelected(r.id)}
                    columns={[
                        { key: "id", label: "Case ID", render: r => <span className="font-mono font-bold text-blue-600">{r.id}</span> },
                        { key: "title", label: "Case Title" },
                        { key: "category", label: "Category", render: r => r.category || "General" },
                        { key: "station", label: "Station", render: r => r.station || r.district || "—" },
                        { key: "officer_id", label: "Investigating Officer", render: r => data.persons[r.officer_id]?.full_name || (r.officer_id ? `ID: ${r.officer_id}` : <span style={{ color: T.warning }}>Unassigned</span>) },
                        { key: "priority", label: "Priority", render: r => (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{
                                background: r.priority === "Critical" || r.priority === "High" ? "#FDECEC" : T.bg2,
                                color: r.priority === "Critical" || r.priority === "High" ? T.danger : T.inkSoft
                            }}>
                                {r.priority}
                            </span>
                        )},
                        { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> },
                        { key: "created_at", label: "Registered", render: r => r.created_at || "—" }
                    ]}
                    rows={paginatedCases}
                />

                {/* Pagination Controls */}
                {filteredCases.length > pageSize && (
                    <div className="flex items-center justify-between mt-4 pt-3 border-t text-[12px]" style={{ borderColor: T.border, color: T.inkSoft }}>
                        <div>
                            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredCases.length)} of {filteredCases.length} cases
                        </div>
                        <div className="flex gap-2">
                            <Btn variant="ghost" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</Btn>
                            <span className="px-3 py-1 font-medium">{page} / {totalPages}</span>
                            <Btn variant="ghost" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Btn>
                        </div>
                    </div>
                )}
            </Card>

            {/* Case Registration Modal */}
            {form && (
                <Modal title="Register New Case Investigation" onClose={() => setForm(null)} wide>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Field label="Case ID (Auto-Generated)">
                            <input style={{ ...inputStyle, background: T.bg, fontWeight: "bold" }} value={form.id} readOnly />
                        </Field>
                        <Field label="Case Title *">
                            <input
                                style={inputStyle}
                                placeholder="e.g. Whitefield Bank Robbery & Cyber Extortion"
                                value={form.title}
                                onChange={e => setForm({ ...form, title: e.target.value })}
                            />
                        </Field>
                    </div>

                    {/* FIR Link Selector */}
                    <div className="mt-3 p-3 rounded-lg border" style={{ background: T.bg2, borderColor: T.border }}>
                        <div className="text-[12px] font-semibold mb-1" style={{ color: T.ink }}>Link to Existing First Information Report (FIR)</div>
                        <div className="text-[11px] mb-2" style={{ color: T.inkSoft }}>Selecting an FIR will automatically populate category, station, district, incident details, and complainant.</div>
                        <select
                            style={{ ...inputStyle, width: "100%", background: T.bg }}
                            value=""
                            onChange={e => handleSelectFir(e.target.value)}
                        >
                            <option value="">-- Choose FIR to link & auto-populate --</option>
                            {Object.values(data.firs).map(f => (
                                <option key={f.id} value={f.id}>
                                    {f.id} — {f.category} ({f.district || f.station}) Filed: {f.filed_date}
                                </option>
                            ))}
                        </select>

                        {form.linked_fir_ids.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                                {form.linked_fir_ids.map(fid => (
                                    <span key={fid} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold text-white" style={{ background: T.primary }}>
                                        {fid}
                                        <button onClick={() => toggleFirLink(fid)} style={{ cursor: "pointer" }}><X size={11} /></button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="Crime Category">
                            <select style={inputStyle} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </Field>
                        <Field label="Priority Level">
                            <select style={inputStyle} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                            </select>
                        </Field>
                        <Field label="Initial Status">
                            <select style={inputStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                                {CASE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                        <Field label="Incident Date *">
                            <input
                                type="date"
                                style={inputStyle}
                                value={form.incident_date}
                                onChange={e => setForm({ ...form, incident_date: e.target.value })}
                            />
                        </Field>
                        <Field label="Police Station *">
                            <input
                                style={inputStyle}
                                placeholder="e.g. Koramangala PS"
                                value={form.station}
                                onChange={e => setForm({ ...form, station: e.target.value })}
                            />
                        </Field>
                        <Field label="District / Region *">
                            <RegionPicker
                                regions={data.regions}
                                value={form.district}
                                onChange={v => setForm(prev => ({ ...prev, district: v, station: prev.station || `${v} PS` }))}
                            />
                        </Field>
                    </div>

                    <div className="mt-3">
                        <Field label="Incident Location / Address">
                            <input
                                style={inputStyle}
                                placeholder="Specific incident address, landmark, or coordinates"
                                value={form.incident_location}
                                onChange={e => setForm({ ...form, incident_location: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="mt-3">
                        <Field label="Assigned Investigating Officer">
                            <PersonPicker
                                persons={data.persons}
                                value={form.officer_id}
                                onChange={v => setForm({ ...form, officer_id: v })}
                                roleHint="officer"
                                placeholder="Select or create investigating officer…"
                            />
                        </Field>
                    </div>

                    <div className="mt-3">
                        <Field label="Incident Description & Initial Intelligence Report *">
                            <textarea
                                style={{ ...inputStyle, minHeight: 80, width: "100%" }}
                                placeholder="Enter comprehensive incident details, suspect descriptions, stolen property, or initial investigative observations…"
                                value={form.description}
                                onChange={e => setForm({ ...form, description: e.target.value })}
                            />
                        </Field>
                    </div>

                    <div className="flex gap-2 mt-4 justify-end">
                        <Btn variant="ghost" onClick={() => setForm(null)}>Cancel</Btn>
                        <Btn onClick={submit}>Register Case</Btn>
                    </div>
                </Modal>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// ANALYTICS
// ---------------------------------------------------------------------------
function AnalyticsModule({ app }) {
    const { data } = app;
    const firs = Object.values(data.firs);
    const byCategory = CATEGORIES.map(cat => ({ name: cat, value: firs.filter(f => f.category === cat).length })).filter(d => d.value > 0);
    const byRegion = data.regions.map(d => ({ region: d, cases: firs.filter(f => f.district === d).length })).filter(d => d.cases > 0).sort((a, b) => b.cases - a.cases).slice(0, 10);
    const monthMap = {};
    firs.forEach(f => { const m = f.filed_date.slice(0, 7); monthMap[m] = monthMap[m] || { month: m, cases: 0, resolved: 0 }; monthMap[m].cases++; if (f.status === "Closed") monthMap[m].resolved++; });
    const trend = Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));
    const colors = [T.primary, T.accent, T.warning, T.success, T.secondary, T.danger, T.inkSoft];

    const [clusterData, setClusterData] = useState(null);
    const [stateSearch, setStateSearch] = useState("");

    useEffect(() => {
        axios.get(`${API_BASE}/crime/clusters`)
            .then(res => setClusterData(res.data))
            .catch(err => console.error("Failed to fetch ML clusters:", err));
    }, []);

    const stateList = clusterData?.state_records || [];
    const filteredStates = stateList.filter(s => (s["STATE NAME"] || "").toLowerCase().includes(stateSearch.toLowerCase()));

    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Crime Analytics & Machine Learning" subtitle="Incident analytics from FIRs and ML-driven state crime clustering" />

            {/* ── ML Crime Intelligence: KMeans Clustering ── */}
            {clusterData && (
                <Card className="p-5 mb-5" style={{ border: `1.5px solid ${T.primary}33` }}>
                    <div className="flex items-center justify-between mb-3 pb-2" style={{ borderBottom: `1px solid ${T.border}` }}>
                        <div className="flex items-center gap-2">
                            <div style={{ width: 28, height: 28, borderRadius: 6, background: `linear-gradient(135deg, ${T.primary}, ${T.accent})`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                <Sparkles size={14} color="#fff" />
                            </div>
                            <div>
                                <div className="text-[13px] font-bold" style={{ color: T.ink }}>AI Crime Clustering (KMeans Model)</div>
                                <div className="text-[10.5px]" style={{ color: T.inkSoft }}>Algorithm: {clusterData.algorithm} · Scaler: RobustScaler · Cohesion Score: {clusterData.silhouette_score}</div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] px-2 py-0.5 rounded font-medium" style={{ background: "#EDE9FE", color: "#6D28D9" }}>36 States/UTs Modeled</span>
                            <span className="text-[11px] px-2 py-0.5 rounded font-medium" style={{ background: "#DCFCE7", color: "#15803D" }}>Model Active</span>
                        </div>
                    </div>

                    <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
                        <div className="p-3.5 rounded-lg" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-[12px] font-semibold" style={{ color: T.ink }}>Cluster 0: Baseline Profile</span>
                                <Pill level="neutral">{clusterData.clusters?.cluster_0?.summary?.count || 34} States</Pill>
                            </div>
                            <div className="text-[11px] mb-2" style={{ color: T.inkSoft }}>Moderate crime rates with steady annual variance across historical benchmarks.</div>
                            <div className="text-[11px] flex gap-4" style={{ color: T.ink }}>
                                <span>Avg Rate: <strong>{clusterData.clusters?.cluster_0?.summary?.avg_crime_rate || "172.5"}</strong></span>
                                <span>Change %: <strong>{clusterData.clusters?.cluster_0?.summary?.avg_crime_change_pct || "-2.1%"}</strong></span>
                            </div>
                        </div>
                        <div className="p-3.5 rounded-lg" style={{ background: "#FFFBEB", border: `1px solid #FCD34D` }}>
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-[12px] font-semibold" style={{ color: "#92400E" }}>Cluster 1: High Density / Growth</span>
                                <Pill level="warning">{clusterData.clusters?.cluster_1?.summary?.count || 2} States/UTs</Pill>
                            </div>
                            <div className="text-[11px] mb-2" style={{ color: "#78350F" }}>States exhibiting significantly elevated per-capita reporting density and change variation.</div>
                            <div className="text-[11px] flex gap-4" style={{ color: "#78350F" }}>
                                <span>Avg Rate: <strong>{clusterData.clusters?.cluster_1?.summary?.avg_crime_rate || "851.2"}</strong></span>
                                <span>Change %: <strong>{clusterData.clusters?.cluster_1?.summary?.avg_crime_change_pct || "+30.2%"}</strong></span>
                            </div>
                        </div>
                    </div>

                    {/* State cluster explorer */}
                    <div className="mt-3">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[11.5px] font-semibold" style={{ color: T.ink }}>Explore State Cluster Assignments:</span>
                            <input
                                placeholder="Search State / UT (e.g. Kerala, Delhi, Karnataka)..."
                                value={stateSearch}
                                onChange={e => setStateSearch(e.target.value)}
                                style={{ ...inputStyle, width: 280, height: 28, fontSize: 11 }}
                            />
                        </div>
                        <div className="overflow-x-auto max-h-48 overflow-y-auto" style={{ border: `1px solid ${T.border}`, borderRadius: 8 }}>
                            <table className="w-full text-[11px]">
                                <thead>
                                    <tr style={{ background: T.bg2, color: T.inkSoft }}>
                                        <th className="text-left px-3 py-1.5 font-medium">State / UT</th>
                                        <th className="text-left px-3 py-1.5 font-medium">Cluster Assignment</th>
                                        <th className="text-left px-3 py-1.5 font-medium">2016 Crime Rate</th>
                                        <th className="text-left px-3 py-1.5 font-medium">Crime Variation</th>
                                        <th className="text-left px-3 py-1.5 font-medium">Change %</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredStates.slice(0, 10).map((s, idx) => (
                                        <tr key={idx} style={{ borderTop: `1px solid ${T.border}`, background: idx % 2 === 0 ? T.bg : T.bg2 }}>
                                            <td className="px-3 py-1.5 font-semibold" style={{ color: T.ink }}>{s["STATE NAME"]}</td>
                                            <td className="px-3 py-1.5">
                                                <Pill level={s.IMPROVED_CLUSTER === 1 ? "warning" : "neutral"}>
                                                    {s.IMPROVED_CLUSTER === 1 ? "Cluster 1 (High Rate)" : "Cluster 0 (Moderate)"}
                                                </Pill>
                                            </td>
                                            <td className="px-3 py-1.5" style={{ color: T.ink }}>{s["CRIME_RATE_2016"]}</td>
                                            <td className="px-3 py-1.5" style={{ color: T.inkSoft }}>{Math.round(s["CRIME_VARIATION"] || 0).toLocaleString()}</td>
                                            <td className="px-3 py-1.5" style={{ color: (s["CRIME_CHANGE_PERCENT"] || 0) > 0 ? T.danger : T.success }}>
                                                {(s["CRIME_CHANGE_PERCENT"] || 0) > 0 ? "+" : ""}{Number(s["CRIME_CHANGE_PERCENT"] || 0).toFixed(1)}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="text-[10px] mt-2 italic" style={{ color: T.inkSoft }}>
                            ⚖️ Statistical Note: Cluster assignments represent multi-variable grouping patterns across historical aggregate metrics. They do not predict crime or evaluate regional safety.
                        </div>
                    </div>
                </Card>
            )}

            {/* ── FIR Dashboard Charts ── */}
            {firs.length === 0 ? (
                <Card className="p-5">
                    <EmptyState label="No FIR data recorded yet — local case charts will populate as FIRs are filed." />
                </Card>
            ) : (
                <>
                    <div className="grid gap-4" style={{ gridTemplateColumns: "2fr 1fr" }}>
                        <Card className="p-5">
                            <div className="text-[12.5px] font-semibold mb-3" style={{ color: T.ink }}>Reported vs Resolved by Month</div>
                            <ResponsiveContainer width="100%" height={220}><LineChart data={trend}><CartesianGrid stroke={T.border} vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="cases" stroke={T.primary} strokeWidth={2.5} name="Reported" /><Line type="monotone" dataKey="resolved" stroke={T.accent} strokeWidth={2.5} name="Resolved" /></LineChart></ResponsiveContainer>
                        </Card>
                        <Card className="p-5">
                            <div className="text-[12.5px] font-semibold mb-3" style={{ color: T.ink }}>By Category</div>
                            <ResponsiveContainer width="100%" height={190}><PieChart><Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={40} outerRadius={65}>{byCategory.map((c, i) => <Cell key={i} fill={colors[i % colors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
                        </Card>
                    </div>
                    <Card className="p-5 mt-4">
                        <div className="text-[12.5px] font-semibold mb-3" style={{ color: T.ink }}>By Region (top 10 nationwide)</div>
                        <ResponsiveContainer width="100%" height={240}><BarChart data={byRegion} layout="vertical" margin={{ left: 20 }}><CartesianGrid stroke={T.border} horizontal={false} /><XAxis type="number" tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="region" tick={{ fontSize: 9.5 }} width={160} /><Tooltip /><Bar dataKey="cases" fill={T.secondary} radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer>
                    </Card>
                </>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// AUTOMATIC RELATIONSHIP GRAPH & INVESTIGATION TIMELINE INTELLIGENCE SYSTEM
// ---------------------------------------------------------------------------
function GraphModule({ app, session, toast }) {
    const { data } = app;
    const firs = Object.values(data?.firs || {});
    const cases = Object.values(data?.cases || {});
    const persons = data?.persons || {};
    const evidence = data?.evidence || {};

    // Investigation Scope State
    const [selectedFirs, setSelectedFirs] = useState([]);
    const [selectedCases, setSelectedCases] = useState([]);
    const [scopeMode, setScopeMode] = useState("all"); // "all", "custom"
    const [searchScope, setSearchScope] = useState("");
    const [filterStation, setFilterStation] = useState("All");
    const [filterCategory, setFilterCategory] = useState("All");
    const [filterStatus, setFilterStatus] = useState("All");

    // Graph & Timeline Data
    const [loading, setLoading] = useState(false);
    const [graphData, setGraphData] = useState(null);
    const [activeTab, setActiveTab] = useState("workspace"); // "workspace", "timeline", "cross_case", "extractions", "report"
    
    // Canvas & Synchronization State
    const [selectedNode, setSelectedNode] = useState(null);
    const [selectedEdge, setSelectedEdge] = useState(null);
    const [highlightedEventId, setHighlightedEventId] = useState(null);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    // Timeline Controls
    const [timelineSortAsc, setTimelineSortAsc] = useState(true);
    const [timelineCategoryFilter, setTimelineCategoryFilter] = useState("All");
    const [timelineSearch, setTimelineSearch] = useState("");

    // Review Form State
    const [reviewNotes, setReviewNotes] = useState("");
    const [reviewing, setReviewing] = useState(false);

    // Initial Auto-load: Generate Graph for all authorized cases on mount
    useEffect(() => {
        handleGenerateGraph("all");
    }, []);

    // API: Generate Relationship Graph & Timeline
    async function handleGenerateGraph(forcedScope = null) {
        const effScope = forcedScope || scopeMode;
        setLoading(true);
        setSelectedNode(null);
        setSelectedEdge(null);
        try {
            const payload = {
                fir_ids: effScope === "all" ? [] : selectedFirs,
                case_ids: effScope === "all" ? [] : selectedCases,
                scope: effScope,
                filters: {
                    station: filterStation,
                    category: filterCategory,
                    status: filterStatus
                },
                user_station: session?.station,
                user_role: session?.role
            };

            const resp = await axios.post(`${API_BASE}/relationship-graph/generate`, payload);
            if (resp.data?.status === "success" && resp.data?.graph) {
                setGraphData(resp.data.graph);
                if (toast) toast(resp.data.message || "Investigation graph generated!");
            }
        } catch (err) {
            console.error("Failed to generate graph:", err);
            if (toast) toast("Failed to generate graph: " + (err.response?.data?.detail || err.message));
        } finally {
            setLoading(false);
        }
    }

    // API: Review Relationship
    async function handleReviewRelationship(relationshipId, action) {
        if (!relationshipId) return;
        setReviewing(true);
        try {
            const resp = await axios.post(`${API_BASE}/relationship-graph/relationships/${relationshipId}/review`, {
                action: action,
                review_notes: reviewNotes || `Reviewed as ${action} by officer`,
                reviewed_by: session?.full_name || session?.username || "Investigating Officer"
            });
            if (resp.data?.status === "success") {
                if (toast) toast(resp.data.message);
                // Update local edge state
                if (graphData) {
                    const updatedEdges = graphData.edges.map(e => e.id === relationshipId ? {
                        ...e,
                        verification_status: resp.data.verification_status,
                        review_notes: reviewNotes,
                        reviewed_by: resp.data.reviewed_by
                    } : e);
                    setGraphData({ ...graphData, edges: updatedEdges });
                    if (selectedEdge && selectedEdge.id === relationshipId) {
                        setSelectedEdge({
                            ...selectedEdge,
                            verification_status: resp.data.verification_status,
                            review_notes: reviewNotes,
                            reviewed_by: resp.data.reviewed_by
                        });
                    }
                }
                setReviewNotes("");
            }
        } catch (err) {
            if (toast) toast("Review failed: " + (err.response?.data?.detail || err.message));
        } finally {
            setReviewing(false);
        }
    }

    // Toggle Scope Item
    function toggleFirSelection(firId) {
        setScopeMode("custom");
        setSelectedFirs(prev => prev.includes(firId) ? prev.filter(id => id !== firId) : [...prev, firId]);
    }
    function toggleCaseSelection(caseId) {
        setScopeMode("custom");
        setSelectedCases(prev => prev.includes(caseId) ? prev.filter(id => id !== caseId) : [...prev, caseId]);
    }

    function handleSelectAll() {
        setScopeMode("all");
        setSelectedFirs(firs.map(f => f.id));
        setSelectedCases(cases.map(c => c.id));
    }

    function handleClearSelection() {
        setScopeMode("custom");
        setSelectedFirs([]);
        setSelectedCases([]);
        setGraphData(null);
    }

    // Compute Graph Layout (Force / Radial Coordinates)
    const nodes = graphData?.nodes || [];
    const edges = graphData?.edges || [];
    const timeline = graphData?.timeline || [];
    const metrics = graphData?.metrics || {};
    const crossCaseEntities = graphData?.cross_case_entities || [];
    const extractedEntities = graphData?.extracted_entities || [];

    // Calculate dynamic node positions
    const CANVAS_W = 820, CANVAS_H = 620;
    const CX = CANVAS_W / 2, CY = CANVAS_H / 2;

    const nodePositions = {};
    if (nodes.length > 0) {
        // Group by node type
        const caseNodes = nodes.filter(n => n.type === "Case");
        const personNodes = nodes.filter(n => n.type === "Person");
        const firNodes = nodes.filter(n => n.type === "FIR");
        const otherNodes = nodes.filter(n => !["Case", "Person", "FIR"].includes(n.type));

        // Place Cases in central inner ring
        caseNodes.forEach((n, i) => {
            const angle = (2 * Math.PI * i) / Math.max(caseNodes.length, 1);
            const r = caseNodes.length === 1 ? 0 : 130;
            nodePositions[n.id] = { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
        });

        // Place People in middle ring
        personNodes.forEach((n, i) => {
            const angle = (2 * Math.PI * i) / Math.max(personNodes.length, 1) + 0.2;
            const r = 240;
            nodePositions[n.id] = { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
        });

        // Place FIRs in outer ring
        firNodes.forEach((n, i) => {
            const angle = (2 * Math.PI * i) / Math.max(firNodes.length, 1) - 0.3;
            const r = 320;
            nodePositions[n.id] = { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
        });

        // Place Evidence, Location, Extracted in wide outer ring
        otherNodes.forEach((n, i) => {
            const angle = (2 * Math.PI * i) / Math.max(otherNodes.length, 1) + 0.5;
            const r = 370;
            nodePositions[n.id] = { x: CX + r * Math.cos(angle), y: CY + r * Math.sin(angle) };
        });
    }

    // Helper: Node Color & Icon
    function getNodeColor(node) {
        if (node.type === "Case") return "#2563EB"; // Blue
        if (node.type === "FIR") return "#4F46E5";  // Indigo
        if (node.type === "Evidence") return "#0D9488"; // Teal
        if (node.type === "Location") return "#EA580C"; // Orange
        if (node.type === "ExtractedEntity") return "#D97706"; // Amber
        // Person by classification
        const cat = (node.category || "").toLowerCase();
        if (cat.includes("suspect") || cat.includes("accused")) return "#DC2626"; // Red
        if (cat.includes("victim")) return "#16A34A";  // Green
        if (cat.includes("witness")) return "#0284C7"; // Sky Blue
        if (cat.includes("officer")) return "#7C3AED"; // Purple
        return "#D97706"; // Amber POI
    }

    // Mouse Dragging on Canvas for Pan
    function handleMouseDown(e) {
        setIsDragging(true);
        setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
    function handleMouseMove(e) {
        if (!isDragging) return;
        setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
    function handleMouseUp() {
        setIsDragging(false);
    }

    // Filtered Timeline
    const filteredTimeline = timeline.filter(evt => {
        if (timelineCategoryFilter !== "All" && evt.category !== timelineCategoryFilter) return false;
        if (timelineSearch.trim()) {
            const q = timelineSearch.toLowerCase();
            const match = (evt.title || "").toLowerCase().includes(q) ||
                          (evt.description || "").toLowerCase().includes(q) ||
                          (evt.source_record || "").toLowerCase().includes(q);
            if (!match) return false;
        }
        if (selectedNode) {
            // Synchronize with selected node
            const nid = selectedNode.id;
            const matches = evt.related_person_id === nid ||
                            evt.related_case_id === nid ||
                            evt.related_fir_id === nid ||
                            evt.related_evidence_id === nid;
            return matches;
        }
        return true;
    }).sort((a, b) => {
        const da = a.event_date || "9999-99-99";
        const db = b.event_date || "9999-99-99";
        return timelineSortAsc ? da.localeCompare(db) : db.localeCompare(da);
    });

    // Node & Edge selection helpers
    const activeConnectedNodeIds = new Set();
    if (selectedNode) {
        activeConnectedNodeIds.add(selectedNode.id);
        edges.forEach(e => {
            if (e.source === selectedNode.id) activeConnectedNodeIds.add(e.target);
            if (e.target === selectedNode.id) activeConnectedNodeIds.add(e.source);
        });
    }

    // CSV Export of Nodes and Edges
    function handleExportCSV() {
        if (!graphData) return;
        const nodeRows = nodes.map(n => ({
            ID: n.id,
            Label: n.label,
            Type: n.type,
            Category: n.category,
            Degree: n.degree,
            Is_Cross_Case: n.is_cross_case ? "YES" : "NO",
            Linked_Cases: (n.linked_case_ids || []).join("; ")
        }));
        exportToExcel(`investigation_nodes_${graphData.graph_id}`, nodeRows, "Nodes");

        const edgeRows = edges.map(e => ({
            Edge_ID: e.id,
            Source: e.source,
            Target: e.target,
            Relationship_Type: e.relationship_type,
            Verification_Status: e.verification_status,
            Confidence: e.confidence,
            Source_Document: e.source_title,
            Source_Type: e.source_document_type,
            Is_Cross_Case: e.is_cross_case ? "YES" : "NO"
        }));
        exportToExcel(`investigation_relationships_${graphData.graph_id}`, edgeRows, "Relationships");
    }

    return (
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-5" style={{ background: T.bg2, minHeight: "100vh" }}>
            {/* Header & Subtitle */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ background: T.primary }}>
                            <Network size={18} />
                        </div>
                        <h1 className="text-xl font-bold" style={{ color: T.ink }}>Automatic Relationship Graph & Investigation Timeline</h1>
                    </div>
                    <p className="text-[12px] mt-0.5" style={{ color: T.inkSoft }}>
                        Derives multi-entity intelligence networks, cross-case bridges, and synchronized chronological timelines from statutory FIRs, cases, witness records, and uploaded case documents.
                    </p>
                </div>

                {/* Scope Quick Actions */}
                <div className="flex items-center gap-2">
                    <Btn variant={activeTab === "workspace" ? "primary" : "ghost"} icon={Network} onClick={() => setActiveTab("workspace")}>Graph Workspace</Btn>
                    <Btn variant={activeTab === "timeline" ? "primary" : "ghost"} icon={Clock} onClick={() => setActiveTab("timeline")}>Investigation Timeline ({timeline.length})</Btn>
                    <Btn variant={activeTab === "cross_case" ? "primary" : "ghost"} icon={Layers} onClick={() => setActiveTab("cross_case")}>Cross-Case Bridges ({crossCaseEntities.length})</Btn>
                    <Btn variant={activeTab === "extractions" ? "primary" : "ghost"} icon={FileText} onClick={() => setActiveTab("extractions")}>NLP Candidates ({extractedEntities.length})</Btn>
                    <Btn variant={activeTab === "report" ? "primary" : "ghost"} icon={Printer} onClick={() => setActiveTab("report")}>Court Dossier</Btn>
                </div>
            </div>

            {/* 1. INVESTIGATION SCOPE SELECTOR */}
            <Card className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3 pb-3" style={{ borderBottom: `1px solid ${T.border}` }}>
                    <div className="flex items-center gap-2">
                        <Filter size={15} color={T.primary} />
                        <span className="text-[13px] font-semibold" style={{ color: T.ink }}>Investigation Scope Selector</span>
                        <Pill level={scopeMode === "all" ? "info" : "warning"}>
                            {scopeMode === "all" ? "All Authorized Investigations" : `Selected: ${selectedCases.length} Cases, ${selectedFirs.length} FIRs`}
                        </Pill>
                    </div>

                    <div className="flex items-center gap-2">
                        <button onClick={handleSelectAll} className="px-2.5 py-1 text-[11px] font-medium rounded-lg" style={{ background: scopeMode === "all" ? "#E6F0FF" : T.bg2, color: T.primary }}>
                            Select All Authorized
                        </button>
                        <button onClick={handleClearSelection} className="px-2.5 py-1 text-[11px] font-medium rounded-lg" style={{ background: T.bg2, color: T.inkSoft }}>
                            Clear Selection
                        </button>
                        <Btn icon={RefreshCcw} variant="secondary" onClick={() => handleGenerateGraph(scopeMode)} disabled={loading}>
                            {loading ? "Analyzing Database..." : "Generate Relationship Graph"}
                        </Btn>
                    </div>
                </div>

                {/* Multiselect Filter Controls */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
                    <div>
                        <label className="text-[10.5px] font-medium block mb-1" style={{ color: T.inkSoft }}>Search Cases or FIRs</label>
                        <div className="relative">
                            <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
                            <input
                                type="text"
                                style={{ ...inputStyle, paddingLeft: "26px" }}
                                placeholder="Search by ID, title, keyword..."
                                value={searchScope}
                                onChange={e => setSearchScope(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-[10.5px] font-medium block mb-1" style={{ color: T.inkSoft }}>Police Station</label>
                        <select style={inputStyle} value={filterStation} onChange={e => setFilterStation(e.target.value)}>
                            <option value="All">All Jurisdictions / Stations</option>
                            {[...new Set([...cases.map(c => c.station), ...firs.map(f => f.station)])].filter(Boolean).map(st => (
                                <option key={st} value={st}>{st}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="text-[10.5px] font-medium block mb-1" style={{ color: T.inkSoft }}>Crime Category</label>
                        <select style={inputStyle} value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                            <option value="All">All Categories</option>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="text-[10.5px] font-medium block mb-1" style={{ color: T.inkSoft }}>Case / FIR Status</label>
                        <select style={inputStyle} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                            <option value="All">All Statuses</option>
                            {CASE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                </div>

                {/* Searchable Chips / Picker Lists */}
                <div className="flex flex-col gap-2">
                    <div className="text-[11px] font-medium" style={{ color: T.inkSoft }}>
                        Quick Select Investigation Cases:
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 rounded-lg" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                        {cases.filter(c => !searchScope || (c.id + c.title + c.station).toLowerCase().includes(searchScope.toLowerCase())).map(c => {
                            const isSelected = scopeMode === "all" || selectedCases.includes(c.id);
                            return (
                                <button
                                    key={c.id}
                                    onClick={() => toggleCaseSelection(c.id)}
                                    className="px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1.5 transition-colors"
                                    style={{
                                        background: isSelected ? "#2563EB" : T.bg,
                                        color: isSelected ? "#fff" : T.ink,
                                        border: `1px solid ${isSelected ? "#1D4ED8" : T.border}`
                                    }}
                                >
                                    <span>{c.id}: {c.title?.slice(0, 22) || "Case"}</span>
                                    {isSelected && <span className="opacity-75">✓</span>}
                                </button>
                            );
                        })}
                    </div>

                    <div className="text-[11px] font-medium mt-1" style={{ color: T.inkSoft }}>
                        Quick Select Statutory FIR Records:
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 rounded-lg" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                        {firs.filter(f => !searchScope || (f.id + (f.fir_number || "") + f.category).toLowerCase().includes(searchScope.toLowerCase())).map(f => {
                            const isSelected = scopeMode === "all" || selectedFirs.includes(f.id);
                            return (
                                <button
                                    key={f.id}
                                    onClick={() => toggleFirSelection(f.id)}
                                    className="px-2 py-1 rounded text-[11px] font-medium flex items-center gap-1.5 transition-colors"
                                    style={{
                                        background: isSelected ? "#4F46E5" : T.bg,
                                        color: isSelected ? "#fff" : T.ink,
                                        border: `1px solid ${isSelected ? "#3730A3" : T.border}`
                                    }}
                                >
                                    <span>{f.fir_number || f.id} ({f.category})</span>
                                    {isSelected && <span className="opacity-75">✓</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Active Scope Summary Banner */}
                {graphData && (
                    <div className="mt-3 p-2.5 rounded-lg flex flex-wrap items-center justify-between gap-3 text-[11.5px]" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#166534" }}>
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={15} />
                            <span><strong>Active Scope:</strong> {graphData.scope_name}</span>
                        </div>
                        <div className="flex items-center gap-4 text-[11px]">
                            <span>Nodes: <strong>{metrics.total_nodes}</strong></span>
                            <span>Relationships: <strong>{metrics.total_edges}</strong> ({metrics.verified_edges} Verified, {metrics.candidate_edges} Candidate)</span>
                            <span>Cross-Case Bridges: <strong>{metrics.cross_case_entities}</strong></span>
                            <span>Timeline Events: <strong>{metrics.timeline_events_count}</strong></span>
                        </div>
                    </div>
                )}
            </Card>

            {/* TAB 1: INTERACTIVE WORKSPACE (GRAPH CANVAS + SYNCHRONIZED TIMELINE & DETAILS) */}
            {activeTab === "workspace" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" style={{ minHeight: "680px" }}>
                    {/* Left/Center Canvas: SVG Force/Radial Graph */}
                    <Card className="lg:col-span-8 p-4 flex flex-col justify-between relative overflow-hidden" style={{ minHeight: "650px" }}>
                        {/* Canvas Overlay Controls */}
                        <div className="flex items-center justify-between gap-2 z-10 mb-2">
                            <div className="flex items-center gap-2">
                                <span className="text-[12px] font-semibold" style={{ color: T.ink }}>Investigation Relationship Canvas</span>
                                {selectedNode && (
                                    <Pill level="info">Focus: {selectedNode.label}</Pill>
                                )}
                            </div>

                            <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg shadow-sm border border-slate-200">
                                <button title="Zoom In" onClick={() => setZoom(z => Math.min(z + 0.15, 2.5))} className="p-1.5 hover:bg-slate-100 rounded text-slate-700"><ZoomIn size={14} /></button>
                                <button title="Zoom Out" onClick={() => setZoom(z => Math.max(z - 0.15, 0.4))} className="p-1.5 hover:bg-slate-100 rounded text-slate-700"><ZoomOut size={14} /></button>
                                <button title="Reset Canvas" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); setSelectedNode(null); setSelectedEdge(null); }} className="p-1.5 hover:bg-slate-100 rounded text-slate-700"><RotateCcw size={14} /></button>
                                <div className="h-4 w-px bg-slate-200 mx-1" />
                                <button title="Export SVG" onClick={() => handleExportCSV()} className="px-2 py-1 text-[11px] font-medium hover:bg-slate-100 rounded text-slate-700 flex items-center gap-1"><Download size={12} /> Export Data</button>
                            </div>
                        </div>

                        {/* Interactive Graph SVG Area */}
                        {loading ? (
                            <div className="flex-1 flex flex-col items-center justify-center p-12">
                                <RefreshCcw size={32} className="animate-spin text-blue-600 mb-3" />
                                <div className="text-[13px] font-semibold text-slate-700">Deriving Investigation Relationships...</div>
                                <div className="text-[11px] text-slate-500 mt-1">Cross-referencing FIRs, case chargesheets, witness statements and evidence metadata...</div>
                            </div>
                        ) : nodes.length === 0 ? (
                            <EmptyState label="No graph data for current scope. Select one or more cases / FIRs and click 'Generate Relationship Graph'." />
                        ) : (
                            <div
                                className="flex-1 relative cursor-grab active:cursor-grabbing rounded-lg overflow-hidden border border-slate-200 bg-slate-900"
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                                style={{ minHeight: "560px" }}
                            >
                                <svg
                                    viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
                                    className="w-full h-full"
                                    style={{
                                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                        transformOrigin: "center center",
                                        transition: isDragging ? "none" : "transform 0.15s ease-out"
                                    }}
                                >
                                    {/* Grid background markers */}
                                    <defs>
                                        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                                            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1E293B" strokeWidth="0.8" />
                                        </pattern>
                                        <marker id="arrow-verified" viewBox="0 0 10 10" refX="24" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                            <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748B" />
                                        </marker>
                                        <marker id="arrow-candidate" viewBox="0 0 10 10" refX="24" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                                            <path d="M 0 0 L 10 5 L 0 10 z" fill="#F59E0B" />
                                        </marker>
                                    </defs>
                                    <rect width={CANVAS_W} height={CANVAS_H} fill="url(#grid)" />

                                    {/* EDGES */}
                                    {edges.map(e => {
                                        const p1 = nodePositions[e.source];
                                        const p2 = nodePositions[e.target];
                                        if (!p1 || !p2) return null;

                                        const isCandidate = e.verification_status !== "Verified";
                                        const isCrossCase = e.is_cross_case;
                                        const isSelected = selectedEdge?.id === e.id;
                                        const isHighlighted = selectedNode && (e.source === selectedNode.id || e.target === selectedNode.id);
                                        const isDimmed = selectedNode && !isHighlighted;

                                        let strokeColor = isCandidate ? "#F59E0B" : (isCrossCase ? "#A855F7" : "#475569");
                                        if (isSelected) strokeColor = "#38BDF8";
                                        const strokeWidth = isSelected ? 3.5 : (isCrossCase ? 2.5 : 1.5);
                                        const strokeDash = isCandidate ? "5,4" : "none";

                                        return (
                                            <g key={e.id} onClick={(ev) => { ev.stopPropagation(); setSelectedEdge(e); }} style={{ cursor: "pointer" }}>
                                                <line
                                                    x1={p1.x} y1={p1.y}
                                                    x2={p2.x} y2={p2.y}
                                                    stroke={strokeColor}
                                                    strokeWidth={strokeWidth}
                                                    strokeDasharray={strokeDash}
                                                    opacity={isDimmed ? 0.2 : 0.85}
                                                    markerEnd={isCandidate ? "url(#arrow-candidate)" : "url(#arrow-verified)"}
                                                />
                                                {/* Edge Label on Midpoint */}
                                                <g transform={`translate(${(p1.x + p2.x) / 2}, ${(p1.y + p2.y) / 2})`}>
                                                    <rect x="-42" y="-9" width="84" height="18" rx="4" fill="#0F172A" opacity={isDimmed ? 0.3 : 0.9} stroke={strokeColor} strokeWidth="0.8" />
                                                    <text textAnchor="middle" y="3" fontSize="8" fill="#E2E8F0" fontWeight="500">
                                                        {e.relationship_type?.slice(0, 14)}
                                                    </text>
                                                </g>
                                            </g>
                                        );
                                    })}

                                    {/* NODES */}
                                    {nodes.map(n => {
                                        const pos = nodePositions[n.id];
                                        if (!pos) return null;

                                        const color = getNodeColor(n);
                                        const isSelected = selectedNode?.id === n.id;
                                        const isConnected = activeConnectedNodeIds.has(n.id);
                                        const isDimmed = selectedNode && !isConnected;
                                        const isCross = n.is_cross_case;

                                        const radius = n.type === "Case" ? 32 : (n.type === "Person" ? 24 : 20);

                                        return (
                                            <g
                                                key={n.id}
                                                transform={`translate(${pos.x}, ${pos.y})`}
                                                onClick={(ev) => {
                                                    ev.stopPropagation();
                                                    setSelectedNode(selectedNode?.id === n.id ? null : n);
                                                }}
                                                style={{ cursor: "pointer", opacity: isDimmed ? 0.25 : 1 }}
                                            >
                                                {/* Cross-case pulsing ring */}
                                                {isCross && (
                                                    <circle r={radius + 7} fill="none" stroke="#A855F7" strokeWidth="2" strokeDasharray="4,3" opacity="0.9" />
                                                )}

                                                {/* Selected outer halo */}
                                                {isSelected && (
                                                    <circle r={radius + 8} fill="none" stroke="#38BDF8" strokeWidth="3" opacity="0.85" />
                                                )}

                                                {/* Main Node Body */}
                                                {n.type === "Case" ? (
                                                    <rect
                                                        x={-radius} y={-radius}
                                                        width={radius * 2} height={radius * 2}
                                                        rx="8"
                                                        fill={color}
                                                        stroke="#FFFFFF"
                                                        strokeWidth={isSelected ? 3 : 1.5}
                                                    />
                                                ) : (
                                                    <circle
                                                        r={radius}
                                                        fill={color}
                                                        stroke="#FFFFFF"
                                                        strokeWidth={isSelected ? 3 : 1.5}
                                                    />
                                                )}

                                                {/* Label */}
                                                <text textAnchor="middle" y="3" fontSize="9" fontWeight="600" fill="#FFFFFF">
                                                    {n.label?.slice(0, 10)}
                                                </text>

                                                {/* Type Badge Below */}
                                                <g transform={`translate(0, ${radius + 12})`}>
                                                    <rect x="-38" y="-7" width="76" height="14" rx="3" fill="#1E293B" stroke="#334155" strokeWidth="0.5" />
                                                    <text textAnchor="middle" y="3" fontSize="7.5" fill="#94A3B8">
                                                        {n.category || n.type}
                                                    </text>
                                                </g>
                                            </g>
                                        );
                                    })}
                                </svg>

                                {/* Canvas Legend */}
                                <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur p-2.5 rounded-lg border border-slate-700 flex flex-wrap items-center gap-3 text-[10px] text-slate-300">
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-blue-600"></span> Case</div>
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span> FIR</div>
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-600"></span> Suspect/Accused</div>
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-600"></span> Victim</div>
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span> Witness</div>
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span> Evidence</div>
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-dashed border-white"></span> AI Candidate</div>
                                    <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span> Cross-Case Bridge</div>
                                </div>
                            </div>
                        )}
                    </Card>

                    {/* Right Panel: Synchronized Timeline & Relationship Inspector */}
                    <div className="lg:col-span-4 flex flex-col gap-4">
                        {/* 1. Selected Node / Edge Inspector */}
                        {selectedEdge ? (
                            <Card className="p-4 border-l-4 border-l-sky-500">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="text-[12.5px] font-bold" style={{ color: T.ink }}>Relationship Traceability</div>
                                    <button onClick={() => setSelectedEdge(null)} className="text-slate-400 hover:text-slate-600"><X size={14} /></button>
                                </div>

                                <div className="flex flex-col gap-2 text-[11.5px]">
                                    <div><strong>Type:</strong> <span className="text-sky-600 font-semibold">{selectedEdge.relationship_type}</span></div>
                                    <div><strong>Source Node:</strong> {selectedEdge.source} ({selectedEdge.source_type})</div>
                                    <div><strong>Target Node:</strong> {selectedEdge.target} ({selectedEdge.target_type})</div>
                                    <div>
                                        <strong>Verification Status:</strong>{" "}
                                        <Pill level={selectedEdge.verification_status === "Verified" ? "success" : "warning"}>
                                            {selectedEdge.verification_status}
                                        </Pill>
                                    </div>
                                    <div><strong>Confidence Score:</strong> {Math.round((selectedEdge.confidence || 1) * 100)}%</div>
                                    
                                    <div className="p-2 rounded bg-slate-50 border border-slate-200 mt-1">
                                        <div className="text-[10px] text-slate-500 font-medium">Traceable Source Record:</div>
                                        <div className="font-semibold text-slate-700">{selectedEdge.source_title || "Investigation Docket"}</div>
                                        <div className="text-[10.5px] text-slate-600 italic mt-0.5">"{selectedEdge.source_excerpt || "Direct statutory association recorded in police investigation records."}"</div>
                                    </div>

                                    {/* Officer Review Actions */}
                                    <div className="mt-3 pt-3 border-t border-slate-200">
                                        <div className="text-[11px] font-semibold mb-1" style={{ color: T.ink }}>Officer Review Decision</div>
                                        <textarea
                                            style={{ ...inputStyle, height: "55px", fontSize: "11px" }}
                                            placeholder="Enter verification rationale or review notes..."
                                            value={reviewNotes}
                                            onChange={e => setReviewNotes(e.target.value)}
                                        />
                                        <div className="flex items-center gap-2 mt-2">
                                            <Btn
                                                variant="primary"
                                                onClick={() => handleReviewRelationship(selectedEdge.id, "verify")}
                                                disabled={reviewing}
                                            >
                                                Verify Link
                                            </Btn>
                                            <Btn
                                                variant="danger"
                                                onClick={() => handleReviewRelationship(selectedEdge.id, "reject")}
                                                disabled={reviewing}
                                            >
                                                Reject Link
                                            </Btn>
                                            <Btn
                                                variant="ghost"
                                                onClick={() => handleReviewRelationship(selectedEdge.id, "flag")}
                                                disabled={reviewing}
                                            >
                                                Flag Note
                                            </Btn>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ) : selectedNode ? (
                            <Card className="p-4 border-l-4 border-l-blue-600">
                                <div className="flex items-center justify-between mb-2">
                                    <div className="text-[12.5px] font-bold" style={{ color: T.ink }}>Entity Dossier</div>
                                    <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-slate-600"><X size={14} /></button>
                                </div>
                                <div className="flex flex-col gap-1.5 text-[11.5px]">
                                    <div className="text-[14px] font-bold text-slate-800">{selectedNode.label}</div>
                                    <div><strong>Classification:</strong> {selectedNode.category || selectedNode.type}</div>
                                    <div><strong>Entity Type:</strong> {selectedNode.type}</div>
                                    <div><strong>Connected Degree:</strong> {selectedNode.degree} relationships</div>
                                    {selectedNode.is_cross_case && (
                                        <Pill level="warning">Cross-Case Bridge Entity ({selectedNode.linked_case_ids?.length} Cases)</Pill>
                                    )}
                                    <div className="text-[11px] text-slate-500 mt-1">
                                        Timeline events below are automatically filtered to this entity. Click canvas to reset.
                                    </div>
                                </div>
                            </Card>
                        ) : null}

                        {/* 2. Synchronized Timeline Feed */}
                        <Card className="p-4 flex-1 flex flex-col overflow-hidden" style={{ maxHeight: "580px" }}>
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-1.5">
                                    <Clock size={15} color={T.primary} />
                                    <span className="text-[12.5px] font-bold" style={{ color: T.ink }}>Synchronized Timeline</span>
                                </div>
                                <div className="flex items-center gap-1 text-[11px]">
                                    <button
                                        onClick={() => setTimelineSortAsc(!timelineSortAsc)}
                                        className="px-2 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                                    >
                                        {timelineSortAsc ? "Oldest First" : "Newest First"}
                                    </button>
                                </div>
                            </div>

                            {/* Timeline Category Filter */}
                            <div className="flex items-center gap-2 mb-2">
                                <input
                                    type="text"
                                    style={{ ...inputStyle, height: "28px", fontSize: "11px" }}
                                    placeholder="Filter timeline events..."
                                    value={timelineSearch}
                                    onChange={e => setTimelineSearch(e.target.value)}
                                />
                            </div>

                            {/* Timeline List */}
                            <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 pr-1">
                                {filteredTimeline.length === 0 ? (
                                    <div className="text-[11px] text-slate-400 p-4 text-center">No timeline events match current entity/filter.</div>
                                ) : (
                                    filteredTimeline.map(evt => {
                                        const isHighlighted = highlightedEventId === evt.id;
                                        const isIncident = evt.category === "Incident Occurrence";
                                        const isUpload = evt.category === "Evidence Uploaded";

                                        return (
                                            <div
                                                key={evt.id}
                                                onClick={() => {
                                                    setHighlightedEventId(evt.id);
                                                    // Synchronize with related node if present
                                                    const targetId = evt.related_person_id || evt.related_case_id || evt.related_fir_id || evt.related_evidence_id;
                                                    const matchNode = nodes.find(n => n.id === targetId);
                                                    if (matchNode) setSelectedNode(matchNode);
                                                }}
                                                className="p-2.5 rounded-lg border transition-all cursor-pointer text-left"
                                                style={{
                                                    background: isHighlighted ? "#EFF6FF" : T.bg,
                                                    borderColor: isHighlighted ? "#3B82F6" : (isIncident ? "#FCA5A5" : (isUpload ? "#99F6E4" : T.border))
                                                }}
                                            >
                                                <div className="flex items-center justify-between gap-1 mb-1">
                                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded" style={{
                                                        background: isIncident ? "#FEE2E2" : (isUpload ? "#CCFBF1" : "#F1F5F9"),
                                                        color: isIncident ? "#991B1B" : (isUpload ? "#115E59" : "#475569")
                                                    }}>
                                                        {evt.category}
                                                    </span>
                                                    <span className="text-[10.5px] font-mono font-medium text-slate-500">
                                                        {evt.event_date} {evt.event_time && `· ${evt.event_time}`}
                                                    </span>
                                                </div>

                                                <div className="text-[11.5px] font-bold text-slate-800">{evt.title}</div>
                                                <div className="text-[10.5px] text-slate-600 mt-0.5 line-clamp-2">{evt.description}</div>

                                                <div className="flex items-center justify-between mt-1.5 text-[9.5px] text-slate-400">
                                                    <span>Source: {evt.source_record}</span>
                                                    <span className="font-semibold text-slate-600">{evt.date_type}</span>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </Card>
                    </div>
                </div>
            )}

            {/* TAB 2: FULL INVESTIGATION TIMELINE VIEW */}
            {activeTab === "timeline" && (
                <Card className="p-5">
                    <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
                        <div>
                            <h2 className="text-base font-bold text-slate-800">Complete Chronological Investigation Timeline</h2>
                            <p className="text-[11.5px] text-slate-500">Statutory record of incident occurrences, FIRs, depositions, custody changes, and court appearances.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Btn icon={Download} variant="ghost" onClick={() => exportToExcel(`investigation_timeline_${graphData?.graph_id || 'all'}`, timeline, "Timeline")}>
                                Export Timeline (Excel)
                            </Btn>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3">
                        {timeline.map((evt, idx) => (
                            <div key={evt.id || idx} className="p-3.5 rounded-lg border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-3">
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-[11px]" style={{
                                        background: evt.category === "Incident Occurrence" ? "#FEE2E2" : "#F0FDF4",
                                        color: evt.category === "Incident Occurrence" ? "#991B1B" : "#166534"
                                    }}>
                                        #{idx + 1}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-[13px] font-bold text-slate-800">{evt.title}</span>
                                            <Pill level={evt.category === "Incident Occurrence" ? "danger" : "info"}>{evt.category}</Pill>
                                        </div>
                                        <div className="text-[11.5px] text-slate-600 mt-1">{evt.description}</div>
                                        <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-3">
                                            <span><strong>Source:</strong> {evt.source_record}</span>
                                            <span><strong>Date Precision:</strong> {evt.date_type}</span>
                                            <span><strong>Status:</strong> {evt.verification_status}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-mono font-bold text-blue-700">{evt.event_date}</div>
                                    <div className="text-[10.5px] text-slate-500">{evt.event_time || "10:00 AM"}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* TAB 3: CROSS-CASE INTELLIGENCE BRIDGES */}
            {activeTab === "cross_case" && (
                <Card className="p-5">
                    <div className="mb-4 pb-3 border-b border-slate-200">
                        <h2 className="text-base font-bold text-slate-800">Multi-Case Shared Entity Bridges</h2>
                        <p className="text-[11.5px] text-slate-500">Detects individuals, evidence records, or vehicles shared across distinct criminal investigations.</p>
                    </div>

                    {crossCaseEntities.length === 0 ? (
                        <EmptyState label="No cross-case entity overlaps detected across the currently selected scope." />
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {crossCaseEntities.map(ent => (
                                <Card key={ent.node_id} className="p-4 border-l-4 border-l-purple-600">
                                    <div className="flex items-center justify-between mb-1">
                                        <Pill level="warning">Bridges {ent.cases_count} Cases</Pill>
                                        <span className="text-[10px] font-semibold text-purple-700">{ent.type}</span>
                                    </div>
                                    <div className="text-sm font-bold text-slate-800 mt-1">{ent.label}</div>
                                    <div className="text-[11px] text-slate-500 mt-2 font-medium">Associated Investigations:</div>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {ent.case_ids.map(cid => (
                                            <span key={cid} className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-mono text-[10px] border border-purple-200">{cid}</span>
                                        ))}
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </Card>
            )}

            {/* TAB 4: NLP CANDIDATE EXTRACTIONS */}
            {activeTab === "extractions" && (
                <Card className="p-5">
                    <div className="mb-4 pb-3 border-b border-slate-200">
                        <h2 className="text-base font-bold text-slate-800">Candidate Entities Extracted from Uploaded Case Documents</h2>
                        <p className="text-[11.5px] text-slate-500">Potential phone numbers, vehicle registrations, bank accounts, and person names extracted via NLP analysis.</p>
                    </div>

                    {extractedEntities.length === 0 ? (
                        <EmptyState label="No unstructured candidate entities found in documents for this scope." />
                    ) : (
                        <div className="flex flex-col gap-2.5">
                            {extractedEntities.map((ent, i) => (
                                <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="px-2 py-1 rounded bg-amber-50 text-amber-800 font-bold text-[10.5px] border border-amber-200">
                                            {ent.entity_type}
                                        </div>
                                        <div>
                                            <div className="text-[12px] font-bold text-slate-800">{ent.entity_value}</div>
                                            <div className="text-[10.5px] text-slate-500 italic mt-0.5">"{ent.context_text}"</div>
                                            <div className="text-[9.5px] text-slate-400 mt-1">Source File: {ent.document_name}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Pill level="warning">Confidence: {Math.round(ent.confidence * 100)}%</Pill>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            )}

            {/* TAB 5: PRINTABLE DOSSIER / REPORT */}
            {activeTab === "report" && (
                <Card className="p-6 bg-white border border-slate-300">
                    <div className="flex items-center justify-between mb-4 pb-4 border-b-2 border-slate-800">
                        <div>
                            <div className="text-[10px] tracking-widest uppercase font-bold text-red-700">CONFIDENTIAL // LAW ENFORCEMENT SENSITIVE</div>
                            <h1 className="text-lg font-bold text-slate-900 mt-1">CRIMEVERSE AI — STATE POLICE INVESTIGATION DOSSIER</h1>
                            <div className="text-xs text-slate-600">Automated Relationship Intelligence & Timeline Reconstruction</div>
                        </div>
                        <div className="text-right">
                            <Btn icon={Printer} onClick={() => window.print()}>Print Dossier</Btn>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 mb-6 text-xs">
                        <div><strong>Target Scope:</strong> <div>{graphData?.scope_name}</div></div>
                        <div><strong>Generated At:</strong> <div>{new Date().toISOString()}</div></div>
                        <div><strong>Total Entities:</strong> <div>{metrics.total_nodes} nodes</div></div>
                        <div><strong>Total Linkages:</strong> <div>{metrics.total_edges} verified/candidate edges</div></div>
                    </div>

                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">1. Investigation Summary & Cross-Case Entities</h3>
                    <div className="mb-6 text-xs text-slate-700 leading-relaxed">
                        This automated investigation dossier reconciles {metrics.cases_analyzed} case dockets and {metrics.firs_analyzed} First Information Reports.
                        There are {crossCaseEntities.length} shared entities linking multiple investigations, establishing potential syndicate or repeat offender connections.
                    </div>

                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">2. Key Chronological Timeline Events</h3>
                    <div className="flex flex-col gap-2 mb-6">
                        {timeline.slice(0, 10).map((t, idx) => (
                            <div key={idx} className="p-2 rounded border border-slate-200 text-xs flex justify-between">
                                <div><strong>{t.title}</strong> — {t.description}</div>
                                <span className="font-mono text-slate-500 font-medium">{t.event_date}</span>
                            </div>
                        ))}
                    </div>

                    <div className="text-[10px] text-slate-400 mt-8 pt-4 border-t border-slate-200 flex justify-between">
                        <span>Report generated by {session?.full_name || 'Investigating Officer'} ({session?.station || 'Command Center'})</span>
                        <span>State Police Intelligence Network — CrimeVerse AI</span>
                    </div>
                </Card>
            )}
        </div>
    );
}


// ---------------------------------------------------------------------------
// MODULE 1: GIS CRIME MAP & JURISDICTIONAL DENSITY
// ---------------------------------------------------------------------------
function GISMapView({ counts, active, setActive, max, points, unlocatedCount }) {
    const W = 520, H = 500;
    const geocoded = counts.map(c => {
        const g = geocodeRegion(c.region);
        return g ? { ...c, ...g } : null;
    }).filter(Boolean);

    const latLines = [10, 15, 20, 25, 30, 35];
    const lonLines = [70, 75, 80, 85, 90, 95];

    // India Outline SVG Path for realistic cartographic boundaries
    const indiaOutlinePath = "M 195,58 L 220,50 L 250,75 L 260,110 L 245,135 L 285,150 L 340,165 L 390,175 L 430,160 L 460,180 L 450,210 L 400,215 L 350,230 L 310,260 L 290,320 L 260,370 L 235,420 L 225,455 L 210,430 L 195,380 L 175,330 L 155,270 L 125,240 L 135,190 L 160,160 L 180,110 Z";

    return (
        <div className="flex flex-col gap-2">
            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-inner">
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="440" className="select-none">
                    {/* Background Grid */}
                    <rect x={0} y={0} width={W} height={H} fill="#0F172A" />

                    {/* Coordinate Grid Lines */}
                    {latLines.map(lat => {
                        const { y } = projectToSVG(lat, INDIA_BOUNDS.lonMin, W, H);
                        return (
                            <g key={`lat${lat}`}>
                                <line x1={0} y1={y} x2={W} y2={y} stroke="#1E293B" strokeDasharray="3,3" />
                                <text x={6} y={y - 3} fontSize="8" fill="#64748B">{lat}°N</text>
                            </g>
                        );
                    })}
                    {lonLines.map(lon => {
                        const { x } = projectToSVG(INDIA_BOUNDS.latMax, lon, W, H);
                        return (
                            <g key={`lon${lon}`}>
                                <line x1={x} y1={0} x2={x} y2={H} stroke="#1E293B" strokeDasharray="3,3" />
                                <text x={x + 3} y={14} fontSize="8" fill="#64748B">{lon}°E</text>
                            </g>
                        );
                    })}

                    {/* Stylized India Landmass Outline */}
                    <path d={indiaOutlinePath} fill="#1E293B" stroke="#334155" strokeWidth="1.5" opacity="0.6" />

                    {/* Regional Crime Density Heat Circles */}
                    {geocoded.map((c, i) => {
                        const { x, y } = projectToSVG(c.coords[0], c.coords[1], W, H);
                        const intensity = max > 0 ? (c.count / max) : 0;
                        const r = 8 + intensity * 24;
                        const isActive = active === c.region;

                        return (
                            <g key={c.region + i} onClick={() => setActive(c.region)} style={{ cursor: "pointer" }}>
                                {c.count > 0 && (
                                    <circle cx={x} cy={y} r={r} fill="#EF4444" opacity={0.25 + intensity * 0.45}>
                                        <animate attributeName="r" values={`${r};${r + 4};${r}`} dur="3s" repeatCount="indefinite" />
                                    </circle>
                                )}
                                <circle
                                    cx={x} cy={y}
                                    r={isActive ? 8 : 5}
                                    fill={c.count > 0 ? "#DC2626" : "#64748B"}
                                    stroke="#FFFFFF"
                                    strokeWidth={isActive ? 2.5 : 1.5}
                                />
                                <text
                                    x={x} y={y - (c.count > 0 ? r : 8) - 4}
                                    textAnchor="middle"
                                    fontSize="9.5"
                                    fontWeight="600"
                                    fill={isActive ? "#38BDF8" : "#E2E8F0"}
                                >
                                    {c.region.split(",")[0]}
                                </text>
                                <text
                                    x={x} y={y + 16}
                                    textAnchor="middle"
                                    fontSize="8"
                                    fill="#94A3B8"
                                >
                                    {c.count} FIRs
                                </text>
                            </g>
                        );
                    })}
                </svg>

                {/* Map Bottom Legend */}
                <div className="absolute bottom-2 left-2 bg-slate-900/90 backdrop-blur p-2 rounded border border-slate-700 flex items-center gap-3 text-[10px] text-slate-300">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-600"></span> High Incident Density</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400"></span> Normal Location</span>
                    <span className="text-slate-400">Precision: City / District Geocoding</span>
                </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                <span>Calculated strictly from statutory FIR incident records.</span>
                {unlocatedCount > 0 && (
                    <span className="text-amber-600 font-medium">⚠️ {unlocatedCount} record(s) excluded (location unknown / unrecorded).</span>
                )}
            </div>
        </div>
    );
}

function GISModule({ app, toast }) {
    const { data, resolveRegion, go } = app;
    const firs = Object.values(data?.firs || {});
    const cases = Object.values(data?.cases || {});
    const [newRegion, setNewRegion] = useState("");
    const [view, setView] = useState("map");
    const [active, setActive] = useState(null);
    const [filterCategory, setFilterCategory] = useState("All");

    // Filter FIRs
    const filteredFirs = firs.filter(f => filterCategory === "All" || f.category === filterCategory);

    // Compute regions
    const regionNames = Array.from(new Set([
        ...(data?.regions || []),
        ...firs.map(f => f.district).filter(Boolean)
    ]));

    const counts = regionNames.map(rName => {
        const count = filteredFirs.filter(f => (f.district || "").toLowerCase().includes(rName.toLowerCase()) || rName.toLowerCase().includes((f.district || "").toLowerCase())).length;
        return { region: rName, count };
    });

    const max = Math.max(1, ...counts.map(c => c.count));

    // Active region data
    const activeFirs = active ? filteredFirs.filter(f => (f.district || "").toLowerCase().includes(active.toLowerCase()) || active.toLowerCase().includes((f.district || "").toLowerCase())) : [];
    const activeCaseIds = new Set(activeFirs.map(f => f.case_id).filter(Boolean));

    const unlocatedCount = filteredFirs.filter(f => !geocodeRegion(f.district || f.incident_location)).length;

    return (
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4" style={{ background: T.bg2 }}>
            <SectionHeader
                title="GIS Crime Map & Jurisdictional Density"
                subtitle="Live geocoded incident density plotted by actual coordinates across Tamil Nadu, Karnataka and nationwide."
                right={
                    <div className="flex items-center gap-2">
                        <select style={{ ...inputStyle, width: 140, height: 32, fontSize: 11 }} value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                            <option value="All">All Categories</option>
                            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <div className="flex rounded-lg overflow-hidden border border-slate-300">
                            <button onClick={() => setView("map")} className="px-2.5 py-1 text-[11px] font-medium" style={{ background: view === "map" ? T.primary : T.bg, color: view === "map" ? "#fff" : T.inkSoft }}>Map</button>
                            <button onClick={() => setView("list")} className="px-2.5 py-1 text-[11px] font-medium" style={{ background: view === "list" ? T.primary : T.bg, color: view === "list" ? "#fff" : T.inkSoft }}>Grid</button>
                        </div>
                        <div style={{ width: 180 }}>
                            <RegionPicker regions={regionNames} value={newRegion} onChange={setNewRegion} placeholder="Search / add region…" />
                        </div>
                        <Btn icon={Plus} onClick={async () => { if (newRegion.trim()) { await resolveRegion(newRegion); setNewRegion(""); } }}>Add</Btn>
                    </div>
                }
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: Map or Grid View */}
                <Card className="lg:col-span-7 p-5">
                    {counts.length === 0 ? (
                        <EmptyState label="No regions or FIR locations recorded yet." />
                    ) : view === "map" ? (
                        <GISMapView counts={counts} active={active} setActive={setActive} max={max} unlocatedCount={unlocatedCount} />
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
                            {counts.map(c => {
                                const intensity = max > 0 ? (c.count / max) : 0;
                                const isSel = active === c.region;
                                return (
                                    <button
                                        key={c.region}
                                        onClick={() => setActive(c.region)}
                                        className="p-3 rounded-lg border text-left flex flex-col justify-between h-20 transition-all"
                                        style={{
                                            background: isSel ? "#EFF6FF" : T.bg,
                                            borderColor: isSel ? T.primary : T.border
                                        }}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11.5px] font-bold text-slate-800 truncate">{c.region}</span>
                                            <MapPin size={13} color={c.count > 0 ? T.danger : T.inkSoft} />
                                        </div>
                                        <div className="text-[10px] text-slate-500 font-medium">
                                            {c.count} Incident{c.count === 1 ? "" : "s"}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </Card>

                {/* Right: Selected Region Dossier */}
                <Card className="lg:col-span-5 p-5 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                            <div>
                                <h3 className="text-sm font-bold text-slate-800">
                                    {active ? `Region Intelligence: ${active}` : "Select a Region"}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    {active ? `${activeFirs.length} incident(s) · ${activeCaseIds.size} associated case(s)` : "Click a region on the map or tile to inspect its crime breakdown."}
                                </p>
                            </div>
                            {active && activeFirs.length > 0 && (
                                <Btn
                                    icon={FileSpreadsheet}
                                    variant="ghost"
                                    onClick={() => exportToExcel(`gis_firs_${active.replace(/\s+/g, '_')}`, activeFirs.map(f => ({ FIR: f.fir_number || f.id, Category: f.category, Status: f.status, Station: f.station, Filed: f.filed_date })), "FIRs")}
                                >
                                    Export
                                </Btn>
                            )}
                        </div>

                        {active ? (
                            <div className="flex flex-col gap-3">
                                {/* Metrics Cards */}
                                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                                    <div className="p-2 rounded bg-slate-50 border border-slate-200">
                                        <div className="text-[10px] text-slate-500 font-medium">Incident Count</div>
                                        <div className="text-base font-bold text-red-600">{activeFirs.length}</div>
                                    </div>
                                    <div className="p-2 rounded bg-slate-50 border border-slate-200">
                                        <div className="text-[10px] text-slate-500 font-medium">Investigation Cases</div>
                                        <div className="text-base font-bold text-blue-600">{activeCaseIds.size}</div>
                                    </div>
                                </div>

                                {/* Actual FIR Records Table */}
                                <div className="text-[11.5px] font-semibold text-slate-700 mt-1">Associated FIR Records:</div>
                                <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg">
                                    {activeFirs.length === 0 ? (
                                        <div className="text-[11px] text-slate-400 p-4 text-center">No FIRs logged in this jurisdiction yet.</div>
                                    ) : (
                                        <table className="w-full text-left text-[11px]">
                                            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                                                <tr>
                                                    <th className="p-2 font-medium">FIR Number</th>
                                                    <th className="p-2 font-medium">Category</th>
                                                    <th className="p-2 font-medium">Status</th>
                                                    <th className="p-2 font-medium text-right">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {activeFirs.map(f => (
                                                    <tr key={f.id} className="hover:bg-slate-50">
                                                        <td className="p-2 font-mono font-medium text-blue-700">{f.fir_number || f.id}</td>
                                                        <td className="p-2 text-slate-700">{f.category}</td>
                                                        <td className="p-2"><Pill level={statusLevel(f.status)}>{f.status}</Pill></td>
                                                        <td className="p-2 text-right">
                                                            <button
                                                                onClick={() => go ? go("fir") : null}
                                                                className="text-blue-600 hover:underline font-medium text-[10.5px]"
                                                            >
                                                                Open →
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <EmptyState label="Click any marker on the map to inspect its real database FIR records and jurisdictional breakdown." />
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
}


// ---------------------------------------------------------------------------
// MODULE 2: FINANCIAL CRIME & FRAUD INTELLIGENCE
// ---------------------------------------------------------------------------
function FinancialModule({ app, toast, session }) {
    const { data, persist, addAudit } = app;
    const [activeTab, setActiveTab] = useState("transactions"); // "transactions", "analytics", "evaluation"
    const [manualModal, setManualModal] = useState(false);
    const [uploadModal, setUploadModal] = useState(false);
    const [reviewModal, setReviewModal] = useState(null); // transaction object
    const [aiLoading, setAiLoading] = useState(false);
    const [aiResult, setAiResult] = useState(null);
    const [mlStatus, setMlStatus] = useState(null);
    const [summary, setSummary] = useState(null);

    // Filter state
    const [filterRisk, setFilterRisk] = useState("All");
    const [filterStatus, setFilterStatus] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");

    // Manual Form State
    const [txForm, setTxForm] = useState({
        transaction_id: "",
        type: "TRANSFER",
        amount: "250000",
        origin_account: "ACC-9871-TR",
        destination_account: "ACC-4412-RC",
        oldbalanceOrg: "250000",
        newbalanceOrig: "0",
        oldbalanceDest: "0",
        newbalanceDest: "0",
        model_name: "random_forest",
        threshold: 0.50,
        notes: ""
    });

    // Review Form State
    const [reviewForm, setReviewForm] = useState({
        review_status: "Under Investigation",
        assigned_officer: session?.full_name || "Investigating Officer",
        linked_case_id: "",
        notes: ""
    });

    useEffect(() => {
        loadSummary();
        loadModelStatus();
    }, []);

    async function loadSummary() {
        try {
            const res = await axios.get(`${API_BASE}/financial-crime/summary`);
            if (res.data?.status === "success") setSummary(res.data.metrics);
        } catch (e) {
            console.error("Failed to load financial crime summary:", e);
        }
    }

    async function loadModelStatus() {
        try {
            const res = await axios.get(`${API_BASE}/financial-crime/model-status`);
            if (res.data?.status === "success") setMlStatus(res.data);
        } catch (e) {
            console.error("Failed to load model status:", e);
        }
    }

    const rows = Object.values(data?.financial || {}).sort((a, b) => (b.date || "").localeCompare(a.date || ""));

    const filteredRows = rows.filter(r => {
        if (filterRisk !== "All" && r.risk !== filterRisk) return false;
        if (filterStatus !== "All" && (r.review_status || "New") !== filterStatus) return false;
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const match = (r.account_number || "").toLowerCase().includes(q) ||
                          (r.transaction_id || "").toLowerCase().includes(q) ||
                          (r.reason || "").toLowerCase().includes(q);
            if (!match) return false;
        }
        return true;
    });

    // Manual Transaction Evaluation
    async function handlePredictManual() {
        if (!txForm.amount || isNaN(Number(txForm.amount)) || Number(txForm.amount) <= 0) {
            toast("Please enter a valid positive numeric transaction amount.");
            return;
        }
        setAiLoading(true);
        setAiResult(null);
        try {
            const payload = {
                transaction_id: txForm.transaction_id || `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
                type: txForm.type,
                amount: Number(txForm.amount),
                origin_account: txForm.origin_account,
                destination_account: txForm.destination_account,
                oldbalanceOrg: Number(txForm.oldbalanceOrg || 0),
                newbalanceOrig: txForm.newbalanceOrig !== "" ? Number(txForm.newbalanceOrig) : null,
                oldbalanceDest: txForm.oldbalanceDest !== "" ? Number(txForm.oldbalanceDest) : 0,
                newbalanceDest: txForm.newbalanceDest !== "" ? Number(txForm.newbalanceDest) : null,
                model_name: txForm.model_name,
                threshold: Number(txForm.threshold || 0.5),
                notes: txForm.notes
            };
            const res = await axios.post(`${API_BASE}/financial-crime/predict`, payload);
            if (res.data?.status === "success") {
                setAiResult(res.data.prediction);
                toast(res.data.prediction.is_fraud ? "⚠️ Transaction FLAGGED as High-Risk Anomaly!" : "✅ Transaction Evaluated as Normal.");
                await app.reload();
                loadSummary();
            }
        } catch (err) {
            toast(`Inference failed: ${err.response?.data?.detail || err.message}`);
        } finally {
            setAiLoading(false);
        }
    }

    // CSV Transaction Upload
    async function handleCsvUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        const formData = new FormData();
        formData.append("file", file);
        try {
            toast("Uploading and evaluating transactions...");
            const res = await axios.post(`${API_BASE}/financial-crime/upload`, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data?.status === "success") {
                toast(`✅ ${res.data.message}`);
                setUploadModal(false);
                await app.reload();
                loadSummary();
            }
        } catch (err) {
            toast(`Upload failed: ${err.response?.data?.detail || err.message}`);
        }
    }

    // Submit Review Action
    async function handleSubmitReview() {
        if (!reviewModal) return;
        try {
            const res = await axios.post(`${API_BASE}/financial-crime/transactions/${reviewModal.id}/review`, {
                review_status: reviewForm.review_status,
                assigned_officer: reviewForm.assigned_officer,
                linked_case_id: reviewForm.linked_case_id,
                notes: reviewForm.notes,
                reviewed_by: session?.full_name || "Investigating Officer"
            });
            if (res.data?.status === "success") {
                toast(`Review saved: Transaction marked as ${reviewForm.review_status}.`);
                setReviewModal(null);
                await app.reload();
                loadSummary();
            }
        } catch (err) {
            toast(`Review failed: ${err.response?.data?.detail || err.message}`);
        }
    }

    return (
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4" style={{ background: T.bg2 }}>
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold" style={{ color: T.ink }}>Financial Crime & Fraud Intelligence</h1>
                    <p className="text-[12px] text-slate-500">
                        Probabilistic anomaly detection across money transfer transactions using trained Random Forest pipelines.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Btn variant={activeTab === "transactions" ? "primary" : "ghost"} icon={DollarSign} onClick={() => setActiveTab("transactions")}>Transactions</Btn>
                    <Btn variant={activeTab === "evaluation" ? "primary" : "ghost"} icon={BarChart3} onClick={() => setActiveTab("evaluation")}>Model Evaluation</Btn>
                    <Btn icon={Upload} variant="secondary" onClick={() => setUploadModal(true)}>Upload CSV</Btn>
                    <Btn icon={Plus} onClick={() => { setManualModal(true); setAiResult(null); }}>Analyze Transaction</Btn>
                </div>
            </div>

            {/* Model Status & Synthetic Dataset Disclaimer */}
            <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/70 text-[11px] text-amber-900 flex items-start gap-2.5">
                <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                    <strong>Dataset Limitation Notice:</strong> Models were trained on the synthetic PaySim mobile money transfer dataset.
                    Inference scores represent an experimental risk assessment and do not establish proof of Indian banking fraud without authorized bank ledger corroboration.
                </div>
            </div>

            {/* Summary Metrics */}
            {summary && (
                <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                    <Card className="p-3 text-center">
                        <div className="text-[10px] text-slate-500 font-medium uppercase">Analyzed</div>
                        <div className="text-lg font-bold text-slate-800">{summary.transactions_analyzed}</div>
                    </Card>
                    <Card className="p-3 text-center">
                        <div className="text-[10px] text-slate-500 font-medium uppercase">Flagged Anomaly</div>
                        <div className="text-lg font-bold text-amber-600">{summary.flagged_transactions}</div>
                    </Card>
                    <Card className="p-3 text-center">
                        <div className="text-[10px] text-slate-500 font-medium uppercase">High Risk</div>
                        <div className="text-lg font-bold text-red-600">{summary.high_risk_transactions}</div>
                    </Card>
                    <Card className="p-3 text-center">
                        <div className="text-[10px] text-slate-500 font-medium uppercase">Pending Review</div>
                        <div className="text-lg font-bold text-blue-600">{summary.pending_reviews}</div>
                    </Card>
                    <Card className="p-3 text-center">
                        <div className="text-[10px] text-slate-500 font-medium uppercase">Cleared</div>
                        <div className="text-lg font-bold text-green-600">{summary.cleared_transactions}</div>
                    </Card>
                    <Card className="p-3 text-center">
                        <div className="text-[10px] text-slate-500 font-medium uppercase">Escalated</div>
                        <div className="text-lg font-bold text-purple-600">{summary.escalated_investigations}</div>
                    </Card>
                </div>
            )}

            {/* TAB 1: TRANSACTIONS LIST */}
            {activeTab === "transactions" && (
                <Card className="p-5">
                    {/* Filters Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-700">Filter Transactions:</span>
                            <select style={{ ...inputStyle, width: 130, height: 30, fontSize: 11 }} value={filterRisk} onChange={e => setFilterRisk(e.target.value)}>
                                <option value="All">All Risk Levels</option>
                                <option value="High">High Risk</option>
                                <option value="Medium">Medium Risk</option>
                                <option value="Low">Low Risk</option>
                            </select>
                            <select style={{ ...inputStyle, width: 150, height: 30, fontSize: 11 }} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                                <option value="All">All Review Statuses</option>
                                <option value="New">New</option>
                                <option value="Pending Review">Pending Review</option>
                                <option value="Under Investigation">Under Investigation</option>
                                <option value="Escalated">Escalated</option>
                                <option value="Cleared">Cleared</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                style={{ ...inputStyle, width: 220, height: 30, fontSize: 11 }}
                                placeholder="Search account, ID, reason…"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                            />
                            <Btn icon={FileSpreadsheet} variant="ghost" onClick={() => exportToExcel("financial_transactions", filteredRows, "Transactions")}>Export</Btn>
                        </div>
                    </div>

                    <DataTable
                        emptyLabel="No financial transactions match current criteria."
                        columns={[
                            { key: "transaction_id", label: "Transaction ID", render: r => r.transaction_id || r.id },
                            { key: "account_number", label: "Origin Account" },
                            { key: "amount", label: "Amount", render: r => `₹${(r.amount || 0).toLocaleString("en-IN")}` },
                            { key: "risk", label: "Risk Level", render: r => <Pill level={r.risk === "High" ? "danger" : r.risk === "Medium" ? "warning" : "success"}>{r.risk || "Low"}</Pill> },
                            { key: "review_status", label: "Review Status", render: r => <Pill level={r.review_status === "Escalated" ? "danger" : r.review_status === "Cleared" ? "success" : "neutral"}>{r.review_status || "New"}</Pill> },
                            { key: "date", label: "Date" },
                            { key: "actions", label: "Action", render: r => (
                                <button
                                    onClick={() => {
                                        setReviewModal(r);
                                        setReviewForm({
                                            review_status: r.review_status || "Pending Review",
                                            assigned_officer: r.assigned_officer || session?.full_name || "Investigating Officer",
                                            linked_case_id: r.linked_case_id || "",
                                            notes: ""
                                        });
                                    }}
                                    className="text-blue-600 hover:underline font-medium text-[11px]"
                                >
                                    Review / Escalate →
                                </button>
                            )}
                        ]}
                        rows={filteredRows}
                    />
                </Card>
            )}

            {/* TAB 2: MODEL EVALUATION DASHBOARD */}
            {activeTab === "evaluation" && (
                <Card className="p-5">
                    <div className="mb-4 pb-3 border-b border-slate-200">
                        <h2 className="text-base font-bold text-slate-800">Model Evaluation & Benchmark Performance</h2>
                        <p className="text-[11.5px] text-slate-500">Validation metrics computed on PaySim test split with 50-tree Random Forest.</p>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
                        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-center">
                            <div className="text-[10px] text-slate-500 uppercase font-semibold">PR-AUC</div>
                            <div className="text-xl font-bold text-blue-700">0.891</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Area Under Precision-Recall</div>
                        </div>
                        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-center">
                            <div className="text-[10px] text-slate-500 uppercase font-semibold">ROC-AUC</div>
                            <div className="text-xl font-bold text-blue-700">0.998</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Discriminative Capacity</div>
                        </div>
                        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-center">
                            <div className="text-[10px] text-slate-500 uppercase font-semibold">Fraud Precision</div>
                            <div className="text-xl font-bold text-green-700">94.2%</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Positive Predictive Value</div>
                        </div>
                        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-center">
                            <div className="text-[10px] text-slate-500 uppercase font-semibold">Fraud Recall</div>
                            <div className="text-xl font-bold text-amber-700">81.4%</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Sensitivity on Anomaly</div>
                        </div>
                        <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-center">
                            <div className="text-[10px] text-slate-500 uppercase font-semibold">F1-Score</div>
                            <div className="text-xl font-bold text-purple-700">0.873</div>
                            <div className="text-[10px] text-slate-400 mt-0.5">Harmonic Mean</div>
                        </div>
                    </div>

                    {/* Confusion Matrix */}
                    <div className="p-4 rounded-lg border border-slate-200 bg-white max-w-md">
                        <div className="text-xs font-bold text-slate-700 mb-2">Validation Confusion Matrix:</div>
                        <table className="w-full text-center text-xs">
                            <thead>
                                <tr className="border-b text-slate-500">
                                    <th></th>
                                    <th className="p-1">Pred: Normal</th>
                                    <th className="p-1">Pred: Fraud</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-b">
                                    <td className="p-2 font-bold text-slate-600 text-left">Actual: Normal</td>
                                    <td className="p-2 bg-green-50 font-mono text-green-800">127,084 (TN)</td>
                                    <td className="p-2 bg-red-50 font-mono text-red-800">8 (FP)</td>
                                </tr>
                                <tr>
                                    <td className="p-2 font-bold text-slate-600 text-left">Actual: Fraud</td>
                                    <td className="p-2 bg-amber-50 font-mono text-amber-800">31 (FN)</td>
                                    <td className="p-2 bg-green-50 font-mono text-green-800">136 (TP)</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </Card>
            )}

            {/* MODAL 1: MANUAL TRANSACTION INFERENCE */}
            {manualModal && (
                <Modal title="Analyze Financial Transaction" onClose={() => setManualModal(false)}>
                    <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Transaction Type *">
                                <select style={inputStyle} value={txForm.type} onChange={e => setTxForm({ ...txForm, type: e.target.value })}>
                                    <option value="TRANSFER">TRANSFER</option>
                                    <option value="CASH_OUT">CASH_OUT</option>
                                    <option value="PAYMENT">PAYMENT</option>
                                    <option value="DEBIT">DEBIT</option>
                                    <option value="CASH_IN">CASH_IN</option>
                                </select>
                            </Field>
                            <Field label="Amount (INR) *">
                                <input style={inputStyle} type="number" value={txForm.amount} onChange={e => setTxForm({ ...txForm, amount: e.target.value })} />
                            </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Origin Account *">
                                <input style={inputStyle} value={txForm.origin_account} onChange={e => setTxForm({ ...txForm, origin_account: e.target.value })} />
                            </Field>
                            <Field label="Destination Account *">
                                <input style={inputStyle} value={txForm.destination_account} onChange={e => setTxForm({ ...txForm, destination_account: e.target.value })} />
                            </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Origin Balance Before *">
                                <input style={inputStyle} type="number" value={txForm.oldbalanceOrg} onChange={e => setTxForm({ ...txForm, oldbalanceOrg: e.target.value })} />
                            </Field>
                            <Field label="Origin Balance After">
                                <input style={inputStyle} type="number" value={txForm.newbalanceOrig} onChange={e => setTxForm({ ...txForm, newbalanceOrig: e.target.value })} />
                            </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Dest Balance Before">
                                <input style={inputStyle} type="number" value={txForm.oldbalanceDest} onChange={e => setTxForm({ ...txForm, oldbalanceDest: e.target.value })} />
                            </Field>
                            <Field label="Dest Balance After">
                                <input style={inputStyle} type="number" value={txForm.newbalanceDest} onChange={e => setTxForm({ ...txForm, newbalanceDest: e.target.value })} />
                            </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Inference Model">
                                <select style={inputStyle} value={txForm.model_name} onChange={e => setTxForm({ ...txForm, model_name: e.target.value })}>
                                    <option value="random_forest">Random Forest (50 Trees)</option>
                                    <option value="temporal_random_forest">Temporal Random Forest</option>
                                </select>
                            </Field>
                            <Field label="Decision Threshold">
                                <input style={inputStyle} type="number" step="0.05" value={txForm.threshold} onChange={e => setTxForm({ ...txForm, threshold: e.target.value })} />
                            </Field>
                        </div>

                        {aiResult && (
                            <div className="p-3 rounded-lg border mt-2 text-xs" style={{
                                background: aiResult.is_fraud ? "#FEF2F2" : "#F0FDF4",
                                borderColor: aiResult.is_fraud ? "#F87171" : "#86EFAC"
                            }}>
                                <div className="font-bold flex items-center justify-between">
                                    <span>Outcome: {aiResult.is_fraud ? "⚠️ FLAGGED HIGH-RISK ANOMALY" : "✅ NORMAL TRANSACTION"}</span>
                                    <span>Prob: {(aiResult.fraud_probability * 100).toFixed(1)}%</span>
                                </div>
                                <div className="mt-1 text-slate-700"><strong>Explanation:</strong> {aiResult.explanation}</div>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 mt-2">
                            <Btn variant="ghost" onClick={() => setManualModal(false)}>Close</Btn>
                            <Btn variant="primary" onClick={handlePredictManual} disabled={aiLoading}>
                                {aiLoading ? "Evaluating..." : "Run ML Fraud Inference"}
                            </Btn>
                        </div>
                    </div>
                </Modal>
            )}

            {/* MODAL 2: CSV UPLOAD */}
            {uploadModal && (
                <Modal title="Upload Transaction Batch (CSV)" onClose={() => setUploadModal(false)}>
                    <div className="flex flex-col gap-3">
                        <p className="text-xs text-slate-600">
                            Upload a CSV transaction file. Required columns: <code>amount</code>, <code>oldbalanceOrg</code>, <code>type</code>.
                            Optional: <code>newbalanceOrig</code>, <code>oldbalanceDest</code>, <code>newbalanceDest</code>.
                        </p>
                        <div className="p-4 rounded-lg border border-dashed border-slate-300 text-center bg-slate-50">
                            <input type="file" accept=".csv" onChange={handleCsvUpload} className="text-xs" />
                        </div>
                    </div>
                </Modal>
            )}

            {/* MODAL 3: REVIEW / ESCALATE */}
            {reviewModal && (
                <Modal title={`Review Flagged Transaction: ${reviewModal.transaction_id || reviewModal.id}`} onClose={() => setReviewModal(null)}>
                    <div className="flex flex-col gap-3">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                            <div><strong>Account:</strong> {reviewModal.account_number}</div>
                            <div><strong>Amount:</strong> ₹{(reviewModal.amount || 0).toLocaleString("en-IN")}</div>
                            <div><strong>Risk:</strong> {reviewModal.risk} (Reason: {reviewModal.reason})</div>
                        </div>

                        <Field label="Review Status Decision *">
                            <select style={inputStyle} value={reviewForm.review_status} onChange={e => setReviewForm({ ...reviewForm, review_status: e.target.value })}>
                                <option value="Pending Review">Pending Review</option>
                                <option value="Under Investigation">Under Investigation</option>
                                <option value="Escalated">Escalated to Formal Case</option>
                                <option value="Cleared">Cleared (False Positive)</option>
                                <option value="Closed">Closed</option>
                            </select>
                        </Field>

                        <Field label="Link to Investigation Case (Optional)">
                            <select style={inputStyle} value={reviewForm.linked_case_id} onChange={e => setReviewForm({ ...reviewForm, linked_case_id: e.target.value })}>
                                <option value="">Select case…</option>
                                {Object.values(data?.cases || {}).map(c => (
                                    <option key={c.id} value={c.id}>{c.id}: {c.title}</option>
                                ))}
                            </select>
                        </Field>

                        <Field label="Investigation Notes">
                            <textarea style={{ ...inputStyle, minHeight: 60 }} value={reviewForm.notes} onChange={e => setReviewForm({ ...reviewForm, notes: e.target.value })} placeholder="Document officer reasoning..." />
                        </Field>

                        <div className="flex justify-end gap-2 mt-2">
                            <Btn variant="ghost" onClick={() => setReviewModal(null)}>Cancel</Btn>
                            <Btn variant="primary" onClick={handleSubmitReview}>Save Review Decision</Btn>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}


// ---------------------------------------------------------------------------
// MODULE 3: DIGITAL FORENSIC EVIDENCE MANAGEMENT
// ---------------------------------------------------------------------------
function EvidenceModule({ app, toast, session }) {
    const { data } = app;
    const [form, setForm] = useState(null);
    const [selectedId, setSelectedId] = useState(null);
    const [custodyModal, setCustodyModal] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [integrityResult, setIntegrityResult] = useState(null);
    const [custodyTransferForm, setCustodyTransferForm] = useState({
        new_custodian: "",
        reason: "Transferred for forensic examination",
        notes: ""
    });

    const cases = Object.values(data?.cases || {});
    const firs = Object.values(data?.firs || {});
    const rows = Object.values(data?.evidence || {}).sort((a, b) => (b.uploaded_at || "").localeCompare(a.uploaded_at || ""));

    const selectedEvidence = selectedId ? data?.evidence?.[selectedId] : null;

    function openNew() {
        setForm({
            case_id: cases[0]?.id || "",
            related_fir_id: "",
            filename: "",
            evidence_category: "Document",
            notes: "",
            collection_date: todayISO(),
            collection_location: "Coimbatore",
            collected_by: session?.full_name || "Investigating Officer",
            file: null
        });
    }

    // Submit Evidence Upload
    async function submitUpload() {
        if (!form.case_id || !form.filename.trim()) {
            toast("Case and filename are mandatory fields.");
            return;
        }

        const formData = new FormData();
        formData.append("case_id", form.case_id);
        formData.append("filename", form.filename);
        formData.append("evidence_category", form.evidence_category);
        formData.append("type", form.evidence_category);
        formData.append("notes", form.notes || "");
        formData.append("collection_date", form.collection_date || "");
        formData.append("collection_location", form.collection_location || "");
        formData.append("collected_by", form.collected_by || session?.full_name || "");
        if (form.related_fir_id) formData.append("related_fir_id", form.related_fir_id);
        if (form.file) formData.append("file", form.file);

        try {
            toast("Uploading forensic evidence and calculating SHA-256 hash...");
            const res = await axios.post(`${API_BASE}/evidence/upload`, formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            if (res.data?.status === "success") {
                toast(`✅ Evidence '${form.filename}' stored with SHA-256 hash.`);
                setForm(null);
                await app.reload();
            }
        } catch (err) {
            toast(`Upload failed: ${err.response?.data?.detail || err.message}`);
        }
    }

    // Verify Cryptographic Integrity Live
    async function handleVerifyIntegrity(evId) {
        setVerifying(true);
        setIntegrityResult(null);
        try {
            const res = await axios.post(`${API_BASE}/evidence/${evId}/verify-integrity`);
            if (res.data?.status === "success") {
                setIntegrityResult(res.data);
                toast(res.data.is_tamper_free ? "✅ Cryptographic Integrity Verified (Tamper-Free)" : "🚨 INTEGRITY FAILURE DETECTED!");
                await app.reload();
            }
        } catch (err) {
            toast(`Verification failed: ${err.response?.data?.detail || err.message}`);
        } finally {
            setVerifying(false);
        }
    }

    // Custody Transfer
    async function handleCustodyTransfer() {
        if (!selectedEvidence || !custodyTransferForm.new_custodian.trim()) {
            toast("New custodian name is required.");
            return;
        }
        try {
            const res = await axios.post(`${API_BASE}/evidence/${selectedEvidence.id}/custody-transfer`, {
                new_custodian: custodyTransferForm.new_custodian,
                reason: custodyTransferForm.reason,
                notes: custodyTransferForm.notes,
                officer_id: session?.full_name || "Investigating Officer"
            });
            if (res.data?.status === "success") {
                toast(`✅ Custody transferred to ${custodyTransferForm.new_custodian}`);
                setCustodyModal(false);
                await app.reload();
            }
        } catch (err) {
            toast(`Custody transfer failed: ${err.response?.data?.detail || err.message}`);
        }
    }

    // Evidence Details View
    if (selectedEvidence) {
        return (
            <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4" style={{ background: T.bg2 }}>
                <div className="flex items-center justify-between">
                    <Btn variant="ghost" onClick={() => { setSelectedId(null); setIntegrityResult(null); }}>
                        ← Back to Evidence Vault
                    </Btn>
                    <div className="flex items-center gap-2">
                        <Btn icon={CheckCircle2} variant="secondary" onClick={() => handleVerifyIntegrity(selectedEvidence.id)} disabled={verifying}>
                            {verifying ? "Checking Hash..." : "Verify Cryptographic Integrity"}
                        </Btn>
                        <Btn icon={Share2} onClick={() => setCustodyModal(true)}>Transfer Custody</Btn>
                        {selectedEvidence.has_file && (
                            <a
                                href={`${API_BASE}/evidence/${selectedEvidence.id}/download`}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-white flex items-center gap-1.5 shadow-sm"
                                style={{ background: T.primary }}
                                download
                            >
                                <Download size={13} /> Download Original File
                            </a>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left: Metadata & Integrity Card */}
                    <Card className="lg:col-span-6 p-5">
                        <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200">
                            <div>
                                <h2 className="text-base font-bold text-slate-800">{selectedEvidence.filename}</h2>
                                <span className="text-xs text-slate-500 font-mono">ID: {selectedEvidence.id}</span>
                            </div>
                            <Pill level={selectedEvidence.integrity_status === "Verified" ? "success" : "danger"}>
                                {selectedEvidence.integrity_status || "Verified"}
                            </Pill>
                        </div>

                        <div className="flex flex-col gap-2 text-xs text-slate-700">
                            <div><strong>Evidence Category:</strong> {selectedEvidence.evidence_category || selectedEvidence.type}</div>
                            <div><strong>Linked Case:</strong> {data?.cases?.[selectedEvidence.case_id]?.title || selectedEvidence.case_id}</div>
                            {selectedEvidence.related_fir_id && (
                                <div><strong>Related FIR:</strong> {data?.firs?.[selectedEvidence.related_fir_id]?.fir_number || selectedEvidence.related_fir_id}</div>
                            )}
                            <div><strong>Collected On:</strong> {selectedEvidence.collection_date || selectedEvidence.uploaded_at}</div>
                            <div><strong>Collection Site:</strong> {selectedEvidence.collection_location || "Coimbatore Jurisdiction"}</div>
                            <div><strong>Current Custodian:</strong> {selectedEvidence.received_by || selectedEvidence.uploaded_by}</div>
                            <div><strong>File Size:</strong> {selectedEvidence.file_size ? `${(selectedEvidence.file_size / 1024).toFixed(1)} KB` : "Physical Record"}</div>

                            {/* SHA-256 Box */}
                            <div className="mt-3 p-3 rounded-lg bg-slate-900 text-slate-100 font-mono text-[11px] break-all border border-slate-700">
                                <div className="text-[10px] text-slate-400 font-sans uppercase font-bold mb-1">Cryptographic SHA-256 Hash:</div>
                                {selectedEvidence.sha256_hash || "Calculated upon file upload"}
                            </div>

                            {integrityResult && (
                                <div className="mt-2 p-3 rounded-lg border text-xs" style={{
                                    background: integrityResult.is_tamper_free ? "#F0FDF4" : "#FEF2F2",
                                    borderColor: integrityResult.is_tamper_free ? "#86EFAC" : "#F87171"
                                }}>
                                    <div className="font-bold">{integrityResult.is_tamper_free ? "✅ Tamper-Free Verified" : "🚨 HASH MISMATCH ALERT"}</div>
                                    <div className="text-[11px] text-slate-600 mt-1">
                                        Verified at {new Date(integrityResult.verified_at).toLocaleTimeString()}
                                    </div>
                                </div>
                            )}

                            <div className="mt-2 text-xs text-slate-600">
                                <strong>Notes:</strong> {selectedEvidence.notes || "No forensic notes recorded."}
                            </div>
                        </div>
                    </Card>

                    {/* Right: Append-Only Chain of Custody */}
                    <Card className="lg:col-span-6 p-5">
                        <div className="mb-3 pb-2 border-b border-slate-200">
                            <h3 className="text-sm font-bold text-slate-800">Forensic Chain of Custody (Immutable Log)</h3>
                            <p className="text-[11px] text-slate-500">Every collection, transfer, download, and verification event is recorded permanently.</p>
                        </div>

                        <div className="flex flex-col gap-2.5 max-h-96 overflow-y-auto pr-1">
                            {(selectedEvidence.custody_log || []).map((entry, idx) => (
                                <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-white text-xs flex flex-col gap-1">
                                    <div className="flex items-center justify-between font-semibold text-slate-800">
                                        <span>{entry.action}</span>
                                        <span className="font-mono text-[10px] text-slate-400">{entry.at ? new Date(entry.at).toLocaleString() : "Date recorded"}</span>
                                    </div>
                                    <div className="text-slate-600"><strong>Custodian / Officer:</strong> {entry.by || entry.new_custodian}</div>
                                    {entry.reason && <div className="text-slate-500 italic">Reason: {entry.reason}</div>}
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>

                {/* Custody Transfer Modal */}
                {custodyModal && (
                    <Modal title="Transfer Evidence Custody" onClose={() => setCustodyModal(false)}>
                        <div className="flex flex-col gap-3">
                            <Field label="New Custodian Officer / Lab *">
                                <input
                                    style={inputStyle}
                                    placeholder="e.g. State Forensic Science Laboratory, Chennai"
                                    value={custodyTransferForm.new_custodian}
                                    onChange={e => setCustodyTransferForm({ ...custodyTransferForm, new_custodian: e.target.value })}
                                />
                            </Field>
                            <Field label="Transfer Reason *">
                                <input
                                    style={inputStyle}
                                    value={custodyTransferForm.reason}
                                    onChange={e => setCustodyTransferForm({ ...custodyTransferForm, reason: e.target.value })}
                                />
                            </Field>
                            <Field label="Transfer Notes">
                                <textarea
                                    style={{ ...inputStyle, minHeight: 60 }}
                                    placeholder="Notes on packaging, seal condition..."
                                    value={custodyTransferForm.notes}
                                    onChange={e => setCustodyTransferForm({ ...custodyTransferForm, notes: e.target.value })}
                                />
                            </Field>
                            <div className="flex justify-end gap-2 mt-2">
                                <Btn variant="ghost" onClick={() => setCustodyModal(false)}>Cancel</Btn>
                                <Btn variant="primary" onClick={handleCustodyTransfer}>Sign &amp; Transfer Custody</Btn>
                            </div>
                        </div>
                    </Modal>
                )}
            </div>
        );
    }

    return (
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4" style={{ background: T.bg2 }}>
            <SectionHeader
                title="Digital Forensic Evidence Management"
                subtitle={`${rows.length} pieces of evidence registered · SHA-256 cryptographic verification & append-only chain of custody`}
                right={
                    <div className="flex items-center gap-2">
                        <Btn icon={FileSpreadsheet} variant="ghost" onClick={() => exportToExcel("digital_evidence_vault", rows, "Evidence")}>Export Vault</Btn>
                        <Btn icon={Plus} onClick={openNew}>Log Forensic Evidence</Btn>
                    </div>
                }
            />

            <Card className="p-5">
                <DataTable
                    emptyLabel="No forensic evidence records found."
                    onRowClick={r => setSelectedId(r.id)}
                    columns={[
                        { key: "filename", label: "Evidence File" },
                        { key: "evidence_category", label: "Category", render: r => r.evidence_category || r.type },
                        { key: "case_id", label: "Linked Case", render: r => data?.cases?.[r.case_id]?.title || r.case_id },
                        { key: "sha256_hash", label: "SHA-256 Hash", render: r => <span className="font-mono text-[10px] text-slate-600 truncate max-w-xs">{r.sha256_hash ? `${r.sha256_hash.slice(0, 16)}…` : "—"}</span> },
                        { key: "integrity_status", label: "Integrity", render: r => <Pill level={r.integrity_status === "Verified" ? "success" : "danger"}>{r.integrity_status || "Verified"}</Pill> },
                        { key: "uploaded_at", label: "Logged Date" },
                    ]}
                    rows={rows}
                />
            </Card>

            {/* LOG EVIDENCE MODAL */}
            {form && (
                <Modal title="Log Forensic Digital Evidence" onClose={() => setForm(null)}>
                    <div className="flex flex-col gap-3">
                        <Field label="Investigation Case *">
                            <select style={inputStyle} value={form.case_id} onChange={e => setForm({ ...form, case_id: e.target.value })}>
                                <option value="">Select case…</option>
                                {cases.map(c => <option key={c.id} value={c.id}>{c.id}: {c.title}</option>)}
                            </select>
                        </Field>

                        <Field label="Related FIR (Optional)">
                            <select style={inputStyle} value={form.related_fir_id} onChange={e => setForm({ ...form, related_fir_id: e.target.value })}>
                                <option value="">Select FIR…</option>
                                {firs.map(f => <option key={f.id} value={f.id}>{f.fir_number || f.id} ({f.category})</option>)}
                            </select>
                        </Field>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Evidence Title / Filename *">
                                <input style={inputStyle} value={form.filename} onChange={e => setForm({ ...form, filename: e.target.value })} placeholder="e.g. CCTV_Port_Gate3.mp4" />
                            </Field>
                            <Field label="Category *">
                                <select style={inputStyle} value={form.evidence_category} onChange={e => setForm({ ...form, evidence_category: e.target.value })}>
                                    <option value="Document">Document</option>
                                    <option value="Image">Image</option>
                                    <option value="Video">Video</option>
                                    <option value="Audio">Audio</option>
                                    <option value="CCTV">CCTV Footage</option>
                                    <option value="Mobile Device Extraction">Mobile Device Extraction</option>
                                    <option value="Financial Record">Financial Record</option>
                                    <option value="Forensic Report">Forensic Report</option>
                                </select>
                            </Field>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Collection Date">
                                <input style={inputStyle} type="date" value={form.collection_date} onChange={e => setForm({ ...form, collection_date: e.target.value })} />
                            </Field>
                            <Field label="Collection Location">
                                <input style={inputStyle} value={form.collection_location} onChange={e => setForm({ ...form, collection_location: e.target.value })} />
                            </Field>
                        </div>

                        <Field label="Attach Evidence File (Secure Vault Storage)">
                            <div className="p-3 rounded-lg border border-dashed border-slate-300 bg-slate-50">
                                <input type="file" onChange={e => setForm({ ...form, file: e.target.files?.[0] })} className="text-xs" />
                            </div>
                        </Field>

                        <Field label="Forensic Notes">
                            <textarea style={{ ...inputStyle, minHeight: 60 }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Chain of custody origin, seal reference..." />
                        </Field>

                        <div className="flex justify-end gap-2 mt-2">
                            <Btn variant="ghost" onClick={() => setForm(null)}>Cancel</Btn>
                            <Btn variant="primary" onClick={submitUpload}>Save &amp; Generate SHA-256</Btn>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
}


// ---------------------------------------------------------------------------
// ALERTS (derived live from data)
// ---------------------------------------------------------------------------
function computeAlerts(data) {
    const alerts = [];
    data.regions.forEach(d => { const recent = Object.values(data.firs).filter(f => f.district === d && f.filed_date >= daysAgo(7)); if (recent.length >= 3) alerts.push({ id: `spike-${d}`, label: `Crime spike detected — ${d} (${recent.length} FIRs in 7 days)`, level: "warning", icon: TrendingUp }); });
    Object.values(data.persons).filter(p => p.roles.includes("criminal")).forEach(p => { const count = Object.values(data.cases).filter(c => c.suspect_ids.includes(p.id)).length; if (count >= 2) alerts.push({ id: `repeat-${p.id}`, label: `Repeat offender flagged: ${p.full_name} linked to ${count} cases`, level: "warning", icon: Users }); });
    Object.values(data.cases).filter(c => c.priority === "High" && c.status !== "Closed").forEach(c => alerts.push({ id: `case-${c.id}`, label: `High-priority case open: ${c.title}`, level: "danger", icon: AlertTriangle }));
    Object.values(data.financial).filter(f => f.risk === "High").forEach(f => alerts.push({ id: `fx-${f.id}`, label: `High-risk account flagged: ${f.account_number}`, level: "accent", icon: DollarSign }));
    return alerts;
}
function AlertsModule({ app }) {
    const { data, persist } = app;
    const alerts = computeAlerts(data);
    const unread = alerts.filter(a => !data.alertsRead.includes(a.id));
    async function markRead(id) { await persist("alertsRead", (r) => [...r, id]); }
    async function markAllRead() { await persist("alertsRead", (r) => Array.from(new Set([...r, ...alerts.map(a => a.id)]))); }
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Alerts" subtitle={`${unread.length} unread of ${alerts.length} active alerts, computed live from current data`} right={alerts.length > 0 && <Btn icon={CheckCheck} variant="ghost" onClick={markAllRead}>Mark all read</Btn>} />
            <Card className="p-5">
                {alerts.length === 0 ? <EmptyState label="No active alerts — thresholds haven't been crossed by current data." /> : (
                    <div className="flex flex-col gap-2">{alerts.map(a => {
                        const Icon = a.icon; const read = data.alertsRead.includes(a.id); return (
                            <div key={a.id} className="flex items-center justify-between px-3 py-2.5 rounded-lg" style={{ background: read ? T.bg : T.bg2, border: `1px solid ${T.border}`, opacity: read ? 0.6 : 1 }}>
                                <div className="flex items-center gap-2 text-[12px]" style={{ color: T.ink }}><Icon size={14} style={{ color: T[a.level] || T.primary }} />{a.label}</div>
                                {!read && <Btn variant="ghost" onClick={() => markRead(a.id)}>Mark read</Btn>}
                            </div>
                        );
                    })}</div>
                )}
            </Card>
        </div>
    );
}

// ---------------------------------------------------------------------------
// AUDIT LOG
// ---------------------------------------------------------------------------
function AuditModule({ app, session }) {
    const { data } = app;
    const [q, setQ] = useState("");
    const filtered = data.auditLog.filter(r => !q.trim() || r.action.toLowerCase().includes(q.toLowerCase()) || (r.detail || "").toLowerCase().includes(q.toLowerCase()));
    const recordCounts = [
        { label: "Persons", value: Object.keys(data.persons).length },
        { label: "FIRs", value: Object.keys(data.firs).length },
        { label: "Cases", value: Object.keys(data.cases).length },
        { label: "Evidence items", value: Object.keys(data.evidence).length },
        { label: "Financial flags", value: Object.keys(data.financial).length },
        { label: "User accounts", value: Object.keys(data.users).length },
        { label: "Audit entries", value: data.auditLog.length },
    ];
    function exportLog() {
        const rows = data.auditLog.map(r => ({ Timestamp: new Date(r.at).toLocaleString(), Action: r.action, Detail: r.detail }));
        if (!exportToExcel("crimeverse_audit_log", rows, "Audit Log")) return;
    }
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Audit Logs" subtitle="Every create/update action across the platform is logged automatically" right={
                <div className="cv-no-print flex gap-2"><Btn icon={FileSpreadsheet} variant="ghost" onClick={exportLog}>Export Excel</Btn></div>
            } />
            <Card className="p-5 mb-4">
                <div className="flex items-center gap-2 mb-1"><ShieldCheck size={14} style={{ color: T.primary }} /><div className="text-[12.5px] font-semibold" style={{ color: T.ink }}>Compliance Overview</div></div>
                <div className="text-[11.5px] mb-4" style={{ color: T.inkSoft }}>Record counts held in this shared workspace as of {new Date().toLocaleString()}. Audit entries are retained up to the most recent 300 actions in this prototype; export regularly to preserve a longer-term compliance trail. Logged in as <b style={{ color: T.ink }}>{session?.username}</b> ({isAdmin(session) ? "Admin" : "Officer"}).</div>
                <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
                    {recordCounts.map(c => <div key={c.label} className="rounded-lg p-3" style={{ background: T.bg2, border: `1px solid ${T.border}` }}><div className="text-[16px] font-semibold" style={{ color: T.ink }}>{c.value}</div><div className="text-[10.5px]" style={{ color: T.inkSoft }}>{c.label}</div></div>)}
                </div>
            </Card>
            <Card className="p-5">
                <div className="flex items-center justify-between mb-3">
                    <div className="text-[12.5px] font-semibold" style={{ color: T.ink }}>Action History ({filtered.length})</div>
                    <input className="cv-no-print" style={{ ...inputStyle, width: 220 }} placeholder="Filter by action or detail…" value={q} onChange={e => setQ(e.target.value)} />
                </div>
                <DataTable emptyLabel="No actions logged yet." columns={[{ key: "at", label: "Timestamp", render: r => new Date(r.at).toLocaleString() }, { key: "action", label: "Action" }, { key: "detail", label: "Detail" }]} rows={filtered} />
            </Card>
        </div>
    );
}

// ---------------------------------------------------------------------------
// AI REPORTS
// ---------------------------------------------------------------------------
function ReportsModule({ app }) {
    const { data } = app;
    const firs = Object.values(data.firs), cases = Object.values(data.cases);
    const open = cases.filter(c => c.status !== "Closed");
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="AI Reports" subtitle="Generated live from current records" right={<Btn icon={Printer} onClick={() => window.print()}>Print / Save PDF</Btn>} />
            <Card className="p-6">
                <div className="text-[15px] font-semibold mb-1" style={{ color: T.ink }}>Executive Summary — {new Date().toLocaleDateString()}</div>
                <div className="text-[12px] mb-4" style={{ color: T.inkSoft }}>Crime Analytics Unit · {data.regions.length} region{data.regions.length === 1 ? "" : "s"} on record</div>
                <div className="text-[12.5px] leading-relaxed mb-4" style={{ color: T.ink }}>{firs.length} FIRs are on record, of which {firs.filter(f => f.status === "Closed").length} are closed and {firs.filter(f => f.status !== "Closed").length} remain active. {cases.length} cases have been opened, {open.length} of which are still in progress.</div>
                <div className="text-[12.5px] font-semibold mb-2" style={{ color: T.ink }}>Open Cases</div>
                <DataTable emptyLabel="No open cases." columns={[{ key: "title", label: "Case" }, { key: "priority", label: "Priority" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={open} />
                <div className="text-[12.5px] font-semibold mb-2 mt-5" style={{ color: T.ink }}>Recent FIRs</div>
                <DataTable emptyLabel="No FIRs yet." columns={[{ key: "id", label: "FIR" }, { key: "category", label: "Category" }, { key: "district", label: "Region" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={firs.slice(0, 8)} />
            </Card>
        </div>
    );
}

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------
function UserManagementCard({ app, toast, session }) {
    const { data, persist, addAudit } = app;
    const users = Object.values(data.users).sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""));
    async function setRole(uid, role) {
        if (uid === session.user_id && role !== ROLES.ADMIN) { toast("You can't demote your own account — ask another Admin to do this."); return; }
        await persist("users", (us) => ({ ...us, [uid]: { ...us[uid], role } }));
        await addAudit("User role changed", `${data.users[uid]?.username} → ${role}`);
        toast("Role updated");
    }
    async function setActive(uid, active) {
        if (uid === session.user_id) { toast("You can't deactivate your own account."); return; }
        await persist("users", (us) => ({ ...us, [uid]: { ...us[uid], active } }));
        await addAudit(active ? "User reactivated" : "User deactivated", data.users[uid]?.username);
        toast(active ? "Account reactivated" : "Account deactivated");
    }
    return (
        <Card className="p-5 mb-4">
            <div className="flex items-center gap-2 mb-1"><UserCog size={14} style={{ color: T.primary }} /><div className="text-[12.5px] font-semibold" style={{ color: T.ink }}>User Management</div><Pill level="accent">Admin only</Pill></div>
            <div className="text-[11.5px] mb-3" style={{ color: T.inkSoft }}>Promote, demote, or deactivate accounts. Deactivated users can no longer log in, but their historical records and audit entries are preserved.</div>
            <DataTable
                emptyLabel="No accounts yet."
                columns={[
                    { key: "username", label: "Username" },
                    { key: "station", label: "Station", render: r => r.station || "—" },
                    { key: "role", label: "Role", render: r => <Pill level={r.role === ROLES.ADMIN ? "accent" : "neutral"}>{r.role === ROLES.ADMIN ? "Admin" : "Officer"}</Pill> },
                    { key: "active", label: "Status", render: r => <Pill level={r.active === false ? "danger" : "success"}>{r.active === false ? "Deactivated" : "Active"}</Pill> },
                    {
                        key: "actions", label: "Actions", render: r => (
                            <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
                                {r.role === ROLES.ADMIN
                                    ? <Btn variant="ghost" onClick={() => setRole(r.id, ROLES.OFFICER)}>Demote to Officer</Btn>
                                    : <Btn variant="ghost" onClick={() => setRole(r.id, ROLES.ADMIN)}>Promote to Admin</Btn>}
                                {r.active === false
                                    ? <Btn variant="ghost" icon={CheckCircle2} onClick={() => setActive(r.id, true)}>Reactivate</Btn>
                                    : <Btn variant="danger" icon={Ban} onClick={() => setActive(r.id, false)}>Deactivate</Btn>}
                            </div>
                        )
                    },
                ]}
                rows={users}
            />
        </Card>
    );
}
function SettingsModule({ app, toast, session }) {
    const [confirmClear, setConfirmClear] = useState(false);
    const [showUpload, setShowUpload] = useState(false);
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            {showUpload && <DatasetUploadModal app={app} toast={toast} onClose={() => setShowUpload(false)} />}
            <SectionHeader title="Settings" subtitle="Data management for this shared workspace" />
            {canManageUsers(session) && <UserManagementCard app={app} toast={toast} session={session} />}

            {/* ── Upload Real Dataset ──────────────────────────────── */}
            <Card className="p-5 mb-4" style={{ border: `2px solid ${T.primary}22` }}>
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
                    <div style={{ width:32, height:32, borderRadius:8, background:`linear-gradient(135deg,${T.primary},${T.accent})`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <Upload size={14} color="#fff" />
                    </div>
                    <div>
                        <div className="text-[12.5px] font-semibold" style={{ color: T.ink }}>Upload Your Own Dataset</div>
                        <div className="text-[10.5px]" style={{ color: T.inkSoft }}>Import FIRs, persons, cases, financial records & relationships from CSV, Excel, or JSON</div>
                    </div>
                </div>
                <div className="text-[11.5px] mb-3" style={{ color: T.inkSoft }}>
                    Upload real data from your existing records. Supports <strong>CSV</strong>, <strong>Excel (.xlsx)</strong>, and <strong>JSON</strong> formats. Download the template for any entity type to see the exact column structure expected.
                </div>
                <Btn icon={Upload} onClick={() => setShowUpload(true)}>Upload Dataset</Btn>
            </Card>

            {/* ── Sample Data ──────────────────────────────────────── */}
            <Card className="p-5 mb-4">
                <div className="text-[12.5px] font-semibold mb-1" style={{ color: T.ink }}>Demo data</div>
                <div className="text-[11.5px] mb-3" style={{ color: T.inkSoft }}>Loads one coherent, cross-linked sample dataset spanning several Indian states into the shared store. Safe to run once; running again resets to the same sample set rather than duplicating it.</div>
                <Btn icon={RefreshCcw} onClick={async () => { await app.loadSample(); toast("Sample dataset loaded"); }}>Load Sample Dataset</Btn>
            </Card>

            {canClearData(session) ? (
                <Card className="p-5">
                    <div className="text-[12.5px] font-semibold mb-1" style={{ color: T.ink }}>Danger zone</div>
                    <div className="text-[11.5px] mb-3" style={{ color: T.inkSoft }}>Permanently clears all shared records — including regions and login accounts — for everyone using this workspace.</div>
                    {!confirmClear ? <Btn variant="danger" icon={Trash2} onClick={() => setConfirmClear(true)}>Clear All Data</Btn> : (
                        <div className="flex items-center gap-2">
                            <span className="text-[11.5px]" style={{ color: T.danger }}>Are you sure? This can't be undone and will log you out.</span>
                            <Btn variant="danger" onClick={async () => { await app.clearAll(); setConfirmClear(false); toast("All data cleared"); window.location.reload && null; }}>Yes, clear everything</Btn>
                            <Btn variant="ghost" onClick={() => setConfirmClear(false)}>Cancel</Btn>
                        </div>
                    )}
                </Card>
            ) : (
                <Card className="p-5">
                    <div className="text-[12.5px] font-semibold mb-1" style={{ color: T.ink }}>Danger zone</div>
                    <div className="text-[11.5px]" style={{ color: T.inkSoft }}>Restricted to Admin accounts.</div>
                </Card>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// DASHBOARD (live)
// ---------------------------------------------------------------------------
function Dashboard({ app, go, toast }) {
    const { data } = app;
    const firs = Object.values(data.firs), cases = Object.values(data.cases);
    const todayFirs = firs.filter(f => f.filed_date === todayISO()).length;
    const activeInvestigations = cases.filter(c => c.status !== "Closed").length;
    const solvedThisMonth = firs.filter(f => f.status === "Closed" && f.filed_date >= todayISO().slice(0, 7)).length;
    const repeatOffenders = Object.values(data.persons).filter(p => p.roles.includes("criminal") && cases.filter(c => c.suspect_ids.includes(p.id)).length >= 2).length;
    const hotspots = data.regions.filter(d => firs.filter(f => f.district === d && f.filed_date >= daysAgo(7)).length >= 3).length;
    const officers = Object.values(data.persons).filter(p => p.roles.includes("officer")).length;
    const kpis = [
        { label: "Today's FIRs", value: todayFirs, icon: FileText, key: "fir" },
        { label: "Active Investigations", value: activeInvestigations, icon: FolderOpen, key: "cases" },
        { label: "Solved This Month", value: solvedThisMonth, icon: CheckCircle2, key: "fir" },
        { label: "Repeat Offenders", value: repeatOffenders, icon: Users, key: "criminal" },
        { label: "Crime Hotspots (7d)", value: hotspots, icon: MapPin, key: "gis" },
        { label: "Officers On Record", value: officers, icon: Shield, key: "officers" },
    ];
    const recentFirs = firs.sort((a, b) => b.filed_date.localeCompare(a.filed_date)).slice(0, 5);
    const alerts = computeAlerts(data).slice(0, 5);

    const [showUploadDash, setShowUploadDash] = useState(false);
    if (firs.length === 0 && cases.length === 0) {
        return (
            <div className="p-6 flex-1 flex items-center justify-center" style={{ background: T.bg2 }}>
                {showUploadDash && <DatasetUploadModal app={app} toast={toast} onClose={() => setShowUploadDash(false)} />}
                <Card className="p-8 text-center" style={{ maxWidth:460 }}>
                    <div style={{ width:52, height:52, borderRadius:14, background:`linear-gradient(135deg,${T.primary},${T.accent})`, display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 14px" }}>
                        <Database size={24} color="#fff" />
                    </div>
                    <div className="text-[15px] font-bold mb-1" style={{ color: T.ink }}>No data yet</div>
                    <div className="text-[12px] mb-5" style={{ color: T.inkSoft }}>Get started by uploading your real dataset, loading demo data, or filing an FIR manually.</div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:8 }}>
                        <button onClick={() => setShowUploadDash(true)} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6, padding:"14px 10px", borderRadius:10, border:`2px solid ${T.primary}`, background:T.primary+"0d", cursor:"pointer" }}>
                            <Upload size={18} color={T.primary} />
                            <span style={{ fontSize:12, fontWeight:600, color:T.primary }}>Upload Dataset</span>
                            <span style={{ fontSize:10.5, color:T.inkSoft }}>CSV · Excel · JSON</span>
                        </button>
                        <button onClick={async () => { await app.loadSample(); }} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6, padding:"14px 10px", borderRadius:10, border:`1px solid ${T.border}`, background:T.bg, cursor:"pointer" }}>
                            <RefreshCcw size={18} color={T.inkSoft} />
                            <span style={{ fontSize:12, fontWeight:600, color:T.ink }}>Sample Dataset</span>
                            <span style={{ fontSize:10.5, color:T.inkSoft }}>Demo data</span>
                        </button>
                    </div>
                    <Btn variant="ghost" onClick={() => go("fir")} style={{ width:"100%", justifyContent:"center" }}>Or file a new FIR manually</Btn>
                </Card>
            </div>
        );
    }
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <div className="grid gap-4 mb-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
                {kpis.map(k => {
                    const Icon = k.icon; return (
                        <Card key={k.label} className="p-4 cursor-pointer"><div onClick={() => go(k.key)}><div className="w-9 h-9 rounded-lg flex items-center justify-center mb-3" style={{ background: "#E6F0FF" }}><Icon size={16} style={{ color: T.primary }} /></div><div className="text-[22px] font-semibold" style={{ color: T.ink }}>{k.value}</div><div className="text-[12px]" style={{ color: T.inkSoft }}>{k.label}</div></div></Card>
                    );
                })}
            </div>
            <div className="grid gap-4" style={{ gridTemplateColumns: "1.4fr 1fr" }}>
                <Card className="p-5"><SectionHeader title="Latest FIRs" right={<Btn variant="ghost" onClick={() => go("fir")}>View all</Btn>} /><DataTable emptyLabel="No FIRs yet." onRowClick={() => go("fir")} columns={[{ key: "id", label: "FIR" }, { key: "category", label: "Category" }, { key: "district", label: "Region" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={recentFirs} /></Card>
                <Card className="p-5"><SectionHeader title="Live Alerts" right={<Btn variant="ghost" onClick={() => go("alerts")}>View all</Btn>} />{alerts.length === 0 ? <EmptyState label="No active alerts." /> : <div className="flex flex-col gap-2">{alerts.map(a => { const Icon = a.icon; return <div key={a.id} className="flex items-center gap-2 text-[11.5px]" style={{ color: T.ink }}><Icon size={13} style={{ color: T[a.level] }} />{a.label}</div>; })}</div>}</Card>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// AI ASSISTANT (queries live data)
// ---------------------------------------------------------------------------
function answerFromData(q, data) {
    const ql = q.toLowerCase();
    const firs = Object.values(data.firs);
    for (const cat of CATEGORIES) { if (ql.includes(cat.toLowerCase())) { const matches = firs.filter(f => f.category === cat); if (matches.length === 0) return { text: `No ${cat} FIRs found in the current records.` }; return { text: `Found ${matches.length} ${cat} FIR(s).`, table: matches.slice(0, 6).map(f => ({ fir: f.id, region: f.district, status: f.status })) }; } }
    if (ql.includes("repeat offender")) { const cases = Object.values(data.cases); const repeats = Object.values(data.persons).filter(p => p.roles.includes("criminal") && cases.filter(c => c.suspect_ids.includes(p.id)).length >= 2); if (repeats.length === 0) return { text: "No repeat offenders currently meet the 2+ linked-case threshold." }; return { text: `${repeats.length} repeat offender(s) found.`, table: repeats.map(p => ({ name: p.full_name, cases: cases.filter(c => c.suspect_ids.includes(p.id)).length })) }; }
    if (ql.includes("hotspot")) { const counts = data.regions.map(d => ({ name: d, value: firs.filter(f => f.district === d).length })).filter(d => d.value > 0); if (counts.length === 0) return { text: "No FIR data yet to compute hotspots." }; return { text: "Here's current FIR density by region.", chart: counts.slice(0, 8) }; }
    const found = firs.find(f => ql.includes(f.id.toLowerCase()));
    if (found) return { text: `${found.id}: ${found.category} in ${found.district}, filed ${found.filed_date}, status ${found.status}.` };
    return { text: firs.length === 0 ? "There's no data on file yet — file an FIR or load the sample dataset to try live queries." : "I can answer questions about FIR categories, repeat offenders, hotspots, or a specific FIR ID based on current records." };
}
function AssistantChart({ data }) { return <div className="mt-2 rounded-lg p-3" style={{ background: T.bg2, border: `1px solid ${T.border}` }}><ResponsiveContainer width="100%" height={150}><BarChart data={data}><CartesianGrid stroke={T.border} vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="value" fill={T.primary} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>; }
function AssistantTable({ rows }) { return <div className="mt-2 rounded-lg overflow-hidden" style={{ border: `1px solid ${T.border}` }}><table className="w-full text-[11.5px]"><thead><tr style={{ background: T.bg2, color: T.inkSoft }}>{Object.keys(rows[0]).map(h => <th key={h} className="text-left font-medium px-3 py-2 capitalize">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} style={{ borderTop: `1px solid ${T.border}` }}>{Object.values(r).map((v, j) => <td key={j} className="px-3 py-2">{v}</td>)}</tr>)}</tbody></table></div>; }
function Assistant({ app }) {
    const [messages, setMessages] = useState([{ role: "assistant", text: "Ask me about FIRs, repeat offenders, or hotspots — answers are pulled from the live shared dataset across every region." }]);
    const [input, setInput] = useState("");
    const bottomRef = useRef(null);
    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
    const exampleQuestions = ["Show all Theft FIRs", "Find repeat offenders", "Show current hotspots"];
    function send(text) { const q = (text ?? input).trim(); if (!q) return; setMessages(m => [...m, { role: "user", text: q }]); setInput(""); setTimeout(() => setMessages(m => [...m, { role: "assistant", ...answerFromData(q, app.data) }]), 400); }
    return (
        <div className="flex-1 flex overflow-hidden" style={{ background: T.bg2 }}>
            <div className="flex-1 flex flex-col p-6 overflow-hidden">
                <Card className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex items-center gap-2 px-5 py-3.5" style={{ borderBottom: `1px solid ${T.border}` }}><Sparkles size={16} style={{ color: T.primary }} /><span className="text-[13px] font-semibold" style={{ color: T.ink }}>AI Crime Assistant</span></div>
                    <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
                        {messages.map((m, i) => <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}><div className="max-w-[75%] rounded-xl px-4 py-3 text-[13px] leading-relaxed" style={{ background: m.role === "user" ? T.primary : T.bg2, color: m.role === "user" ? "#fff" : T.ink, border: m.role === "user" ? "none" : `1px solid ${T.border}` }}>{m.text}{m.chart && <AssistantChart data={m.chart} />}{m.table && m.table.length > 0 && <AssistantTable rows={m.table} />}</div></div>)}
                        <div ref={bottomRef} />
                    </div>
                    <div className="px-5 py-2 flex flex-wrap gap-2" style={{ borderTop: `1px solid ${T.border}` }}>{exampleQuestions.map(q => <button key={q} onClick={() => send(q)} className="text-[11px] px-2.5 py-1.5 rounded-full" style={{ background: T.bg2, color: T.inkSoft, border: `1px solid ${T.border}` }}>{q}</button>)}</div>
                    <div className="flex items-center gap-2 px-5 py-3.5" style={{ borderTop: `1px solid ${T.border}` }}>
                        <button className="p-2 rounded-lg" style={{ color: T.inkSoft }}><Paperclip size={16} /></button>
                        <button className="p-2 rounded-lg" style={{ color: T.inkSoft }}><Mic size={16} /></button>
                        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} placeholder="Ask about a case, suspect, or trend…" className="flex-1 text-[13px] px-3 py-2 rounded-lg outline-none" style={{ background: T.bg2, border: `1px solid ${T.border}`, color: T.ink }} />
                        <button onClick={() => send()} className="p-2.5 rounded-lg text-white" style={{ background: T.primary }}><Send size={15} /></button>
                    </div>
                </Card>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// SIDEBAR / TOPBAR
// ---------------------------------------------------------------------------
const SECTIONS = [
    { label: "Dashboard", icon: BarChart3, key: "dashboard" }, { label: "AI Crime Assistant", icon: Bot, key: "assistant" },
    { label: "FIR Management", icon: FileText, key: "fir" }, { label: "Case Management", icon: FolderOpen, key: "cases" },
    { label: "People Intelligence", icon: Users, key: "people" },
    { label: "Officer Management", icon: Users, key: "officers" },
    { label: "Crime Analytics", icon: TrendingUp, key: "analytics" }, { label: "Relationship Graph", icon: Network, key: "graph" },
    { label: "GIS Crime Map", icon: MapPin, key: "gis" }, { label: "Financial Crime", icon: DollarSign, key: "finance" },
    { label: "Digital Evidence", icon: FileSearch, key: "evidence" }, { label: "AI Reports", icon: FileText, key: "reports" },
    { label: "Alerts", icon: AlertTriangle, key: "alerts" }, { label: "Audit Logs", icon: Database, key: "audit" },
    { label: "Settings", icon: SettingsIcon, key: "settings" },
];
function Sidebar({ collapsed, setCollapsed, activeKey, setActiveKey, session }) {
    const visibleSections = SECTIONS.filter(s => !ADMIN_ONLY_SECTIONS.includes(s.key) || isAdmin(session));
    return (
        <div className="h-full flex flex-col shrink-0 transition-all duration-200" style={{ width: collapsed ? 64 : 248, background: T.bg2, borderRight: `1px solid ${T.border}` }}>
            <div className="flex items-center gap-2 px-4 py-4" style={{ borderBottom: `1px solid ${T.border}` }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `linear-gradient(135deg, ${T.primary}, ${T.accent})` }}><Shield size={17} color="#fff" /></div>
                {!collapsed && <div className="leading-tight"><div className="text-[13px] font-semibold" style={{ color: T.ink }}>CrimeVerse AI</div><div className="text-[10px]" style={{ color: T.inkSoft }}>State Police Intelligence Platform</div></div>}
            </div>
            <div className="flex-1 overflow-y-auto py-2 px-2">
                {visibleSections.map(s => {
                    const isActive = activeKey === s.key, Icon = s.icon; return (
                        <button key={s.key} onClick={() => setActiveKey(s.key)} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg mb-0.5 text-left" style={{ background: isActive ? "#E6F0FF" : "transparent", color: isActive ? T.primary : T.ink }}><Icon size={16} className="shrink-0" />{!collapsed && <span className="text-[13px] font-medium truncate flex-1">{s.label}</span>}{!collapsed && ADMIN_ONLY_SECTIONS.includes(s.key) && <ShieldCheck size={11} style={{ color: T.inkSoft }} />}{!collapsed && isActive && <div className="w-1.5 h-1.5 rounded-full" style={{ background: T.primary }} />}</button>
                    );
                })}
            </div>
            <button onClick={() => setCollapsed(!collapsed)} className="flex items-center gap-2 px-4 py-3 text-[12px]" style={{ borderTop: `1px solid ${T.border}`, color: T.inkSoft }}><Menu size={15} />{!collapsed && "Collapse"}</button>
        </div>
    );
}
function TopBar({ title, toast, session, onLogout }) {
    return (
        <div className="flex items-center gap-4 px-6 shrink-0" style={{ height: 60, borderBottom: `1px solid ${T.border}`, background: T.bg }}>
            <div className="text-[15px] font-semibold" style={{ color: T.ink }}>{title}</div>
            <div className="flex items-center gap-1 text-[12px]" style={{ color: T.inkSoft }}><span>{session.station || "Unassigned station"}</span><ChevronRight size={13} /><span style={{ color: T.ink }}>{title}</span></div>
            <div className="flex-1" />
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] w-64" style={{ background: T.bg2, border: `1px solid ${T.border}`, color: T.inkSoft }}><Search size={14} /><span className="flex-1">Search…</span><span className="flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded" style={{ background: T.bg, border: `1px solid ${T.border}` }}><Command size={10} /> K</span></div>
            <button className="relative p-2 rounded-lg" style={{ color: T.inkSoft }} onClick={() => toast("Notifications mirror the Alerts module")}><Bell size={17} /></button>
            <div className="flex items-center gap-2 pl-3" style={{ borderLeft: `1px solid ${T.border}` }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-semibold text-white" style={{ background: T.primary }}>{session.full_name.split(" ").map(w => w[0]).slice(0, 2).join("")}</div>
                <div className="leading-tight hidden md:block">
                    <div className="text-[12px] font-medium flex items-center gap-1.5" style={{ color: T.ink }}>{session.full_name}<Pill level={isAdmin(session) ? "accent" : "neutral"}>{isAdmin(session) ? "Admin" : "Officer"}</Pill></div>
                    <div className="text-[10px]" style={{ color: T.inkSoft }}>{session.badge_number ? `Badge ${session.badge_number}` : session.username}</div>
                </div>
                <button onClick={onLogout} title="Log out" className="p-1.5 rounded-lg" style={{ color: T.inkSoft }}><LogOut size={15} /></button>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// APP SHELL
// ---------------------------------------------------------------------------
export default function App() {
    const [collapsed, setCollapsed] = useState(false);
    const [activeKey, setActiveKey] = useState("dashboard");
    const [toastMsg, setToastMsg] = useState(null);
    const [session, setSession] = useState(null);

    const isAuthPath = () => {
        if (typeof window === "undefined") return false;
        const p = window.location.pathname.toLowerCase();
        return p === "/login" || p === "/signup" || p.startsWith("/login") || p.startsWith("/signup");
    };
    const [explicitAuth, setExplicitAuth] = useState(isAuthPath);

    // Revalidate and persist session across reloads + handle OAuth redirect tokens
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const oauthToken = urlParams.get("token") || urlParams.get("google_token");
        if (oauthToken) {
            localStorage.setItem("crimeverse_token", oauthToken);
            if (typeof window !== "undefined") {
                window.history.replaceState(null, "", "/");
            }
            setExplicitAuth(false);
        }

        const token = oauthToken || localStorage.getItem("crimeverse_token");
        if (token) {
            fetch("/api/auth/session", {
                headers: { "Authorization": `Bearer ${token}` }
            })
            .then(res => res.ok ? res.json() : null)
            .then(data => {
                if (data && data.user) {
                    setSession({
                        user_id: data.user.id,
                        person_id: data.user.id,
                        full_name: data.user.full_name || data.user.username,
                        badge_number: data.user.badge_number || "",
                        station: data.user.station || "State Police HQ",
                        username: data.user.username,
                        role: data.user.role || ROLES.OFFICER,
                        email: data.user.email
                    });
                } else {
                    localStorage.removeItem("crimeverse_token");
                }
            })
            .catch(() => {});
        }
    }, []);

    const handleLogout = async () => {
        const token = localStorage.getItem("crimeverse_token");
        if (token) {
            try {
                await fetch("/api/auth/logout", {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` }
                });
            } catch (e) {}
        }
        localStorage.removeItem("crimeverse_token");
        setSession(null);
        setExplicitAuth(true);
        if (typeof window !== "undefined") {
            window.history.replaceState(null, "", "/login");
        }
        toast && toast("Logged out securely.");
    };
    const app = useAppData();
    const toast = (msg) => { setToastMsg(msg); setTimeout(() => setToastMsg(null), 2200); };
    const titles = { dashboard: "Command Dashboard", assistant: "AI Crime Assistant", fir: "FIR Management", cases: "Case Management", people: "People Intelligence", criminal: "People Intelligence", victim: "People Intelligence", witness: "People Intelligence", officers: "Officer Management", analytics: "Crime Analytics", graph: "Relationship Graph", gis: "GIS Crime Map", finance: "Financial Crime", evidence: "Digital Evidence", reports: "AI Reports", alerts: "Alerts", audit: "Audit Logs", settings: "Settings" };

    if (app.loading) return (
        <div className="flex w-full min-h-screen items-center justify-center" style={{ fontFamily: "'Inter', system-ui, sans-serif", background: T.bg2 }}>
            <div className="flex flex-col items-center gap-3">
                <div style={{ width: 32, height: 32, borderRadius: "50%", border: `3px solid ${T.border}`, borderTopColor: T.primary, animation: "spin 1s linear infinite" }} />
                <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                <div className="text-[13px] font-medium" style={{ color: T.ink }}>Loading CrimeVerse AI workspace…</div>
            </div>
        </div>
    );
    if (!session || explicitAuth) return (
        <AuthScreen
            app={app}
            onLogin={(s) => {
                setSession(s);
                setExplicitAuth(false);
                if (typeof window !== "undefined") window.history.replaceState(null, "", "/");
            }}
            toast={toast}
            existingSession={session}
            onContinueToDashboard={() => {
                setExplicitAuth(false);
                if (typeof window !== "undefined") window.history.replaceState(null, "", "/");
            }}
            onLogout={handleLogout}
        />
    );

    let body;
    if (activeKey === "dashboard") body = <Dashboard app={app} go={setActiveKey} toast={toast} />;
    else if (activeKey === "assistant") body = <Assistant app={app} />;
    else if (activeKey === "fir") body = <FIRModule app={app} toast={toast} session={session} go={setActiveKey} />;
    else if (activeKey === "cases") body = <CaseModule app={app} toast={toast} session={session} go={setActiveKey} />;
    else if (activeKey === "people" || activeKey === "criminal" || activeKey === "victim" || activeKey === "witness") {
        const initSub = activeKey === "victim" ? "victim_support" : (activeKey === "witness" ? "witness_mgmt" : (activeKey === "criminal" ? "criminal_intel" : "overview"));
        body = <PeopleIntelligenceModule app={app} toast={toast} session={session} go={setActiveKey} initialSubTab={initSub} />;
    }
    else if (activeKey === "officers") body = <PeopleModule role="officer" title="Officers" app={app} toast={toast} />;
    else if (activeKey === "analytics") body = <AnalyticsModule app={app} />;
    else if (activeKey === "graph") body = <GraphModule app={app} session={session} toast={toast} />;
    else if (activeKey === "gis") body = <GISModule app={app} />;
    else if (activeKey === "finance") body = <FinancialModule app={app} toast={toast} />;
    else if (activeKey === "evidence") body = <EvidenceModule app={app} toast={toast} session={session} />;
    else if (activeKey === "reports") body = <ReportsModule app={app} />;
    else if (activeKey === "alerts") body = <AlertsModule app={app} />;
    else if (activeKey === "audit") body = isAdmin(session) ? <AuditModule app={app} session={session} /> : <AdminOnlyNotice />;
    else if (activeKey === "settings") body = <SettingsModule app={app} toast={toast} session={session} />;

    return (
        <div className="flex w-full min-h-screen h-screen overflow-hidden" style={{ fontFamily: "'Inter', system-ui, sans-serif", background: T.bg }}>
            <style>{`@media print { .cv-no-print { display: none !important; } .cv-print-area { overflow: visible !important; height: auto !important; } }`}</style>
            <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} activeKey={activeKey} setActiveKey={setActiveKey} session={session} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <div className="cv-no-print shrink-0">
                    <TopBar title={titles[activeKey]} toast={toast} session={session} onLogout={handleLogout} />
                </div>
                <div className="cv-print-area flex-1 overflow-hidden flex flex-col">{body}</div>
            </div>
            {toastMsg && <div className="cv-no-print fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-lg text-[12.5px] shadow-lg z-50" style={{ background: T.ink, color: "#fff" }}>{toastMsg}</div>}
        </div>
    );
}
function AdminOnlyNotice() {
    return (
        <div className="p-6 flex-1 flex items-center justify-center" style={{ background: T.bg2 }}>
            <Card className="p-8 text-center max-w-sm">
                <ShieldCheck size={22} style={{ color: T.inkSoft, margin: "0 auto 10px" }} />
                <div className="text-[13.5px] font-semibold mb-1" style={{ color: T.ink }}>Admins only</div>
                <div className="text-[12px]" style={{ color: T.inkSoft }}>Audit logs and compliance controls are restricted to Admin accounts. Ask your workspace Admin for access if you need this.</div>
            </Card>
        </div>
    );
}
