import React, { useState, useEffect, useRef } from "react";
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";
import {
    Search, Bell, Settings as SettingsIcon, ChevronRight, Menu, Send,
    Paperclip, Mic, FileText, Users, Shield, MapPin, TrendingUp,
    Network, AlertTriangle, FolderOpen, DollarSign, Database,
    BarChart3, FileSearch, ClipboardList, Command, Sparkles, Download,
    CheckCircle2, Bot, Plus, X, Trash2, RefreshCcw, Printer, CheckCheck,
    Link2, UserPlus, LogOut, Lock, User as UserIcon, Upload, FileSpreadsheet,
    ShieldCheck, UserCog, Ban, ListChecks, Map as MapIconLucide
} from "lucide-react";
import * as XLSX from "xlsx";
import axios from "axios";

const API_BASE = "http://localhost:8000/api";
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
const CASE_STATUSES = ["Open", "Under Investigation", "Escalated", "Closed"];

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
// India bounding box used for the map projection: lat 6.5–37.5, lon 68–97.5.
// ---------------------------------------------------------------------------
const INDIA_BOUNDS = { latMin: 6.5, latMax: 37.5, lonMin: 68, lonMax: 97.5 };
const LOCALITY_COORDS = {
    "whitefield, bengaluru, karnataka": [12.9698, 77.7500],
    "koramangala, bengaluru, karnataka": [12.9352, 77.6245],
    "indiranagar, bengaluru, karnataka": [12.9719, 77.6412],
    "andheri west, mumbai, maharashtra": [19.1364, 72.8296],
    "connaught place, new delhi, delhi": [28.6315, 77.2167],
    "t nagar, chennai, tamil nadu": [13.0418, 80.2341],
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
    const key = (region || "").toLowerCase().trim();
    if (LOCALITY_COORDS[key]) return { coords: LOCALITY_COORDS[key], precision: "locality" };
    const parts = key.split(",").map(s => s.trim());
    const stateGuess = parts[parts.length - 1];
    if (STATE_CENTROIDS[stateGuess]) return { coords: STATE_CENTROIDS[stateGuess], precision: "state" };
    for (const st of Object.keys(STATE_CENTROIDS)) { if (key.includes(st)) return { coords: STATE_CENTROIDS[st], precision: "state" }; }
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
const EMPTY = { persons: {}, firs: {}, cases: {}, evidence: {}, financial: {}, relationships: [], auditLog: [], alertsRead: [], regions: [], users: {} };

async function loadAll() {
    try {
        const res = await axios.get(`${API_BASE}/all`);
        return res.data;
    } catch (e) {
        console.error("Failed to load data from API", e);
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
function statusLevel(status) { if (status === "Closed") return "success"; if (status === "Escalated") return "danger"; if (status === "Under Investigation") return "warning"; return "accent"; }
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
function RegionPicker({ regions, value, onChange, placeholder = "Type any locality, city, district or state…" }) {
    const [open, setOpen] = useState(false);
    const matches = (value && value.length > 0
        ? regions.filter(r => r.toLowerCase().includes(value.toLowerCase()) && r.toLowerCase() !== value.toLowerCase())
        : regions
    ).slice(0, 8);
    return (
        <div className="relative">
            <input value={value} onChange={(e) => { onChange(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} placeholder={placeholder} style={{ ...inputStyle, width: "100%" }} />
            {open && matches.length > 0 && (
                <div className="absolute z-20 mt-1 w-full rounded-lg shadow-lg overflow-hidden max-h-52 overflow-y-auto" style={{ background: T.bg, border: `1px solid ${T.border}` }}>
                    {matches.map(r => <button key={r} onMouseDown={() => { onChange(r); setOpen(false); }} className="w-full text-left px-3 py-2 text-[12px] flex items-center gap-2" style={{ borderBottom: `1px solid ${T.border}`, color: T.ink }}><MapPin size={12} style={{ color: T.accent }} /> {r}</button>)}
                </div>
            )}
            {value && !regions.some(r => r.toLowerCase() === value.toLowerCase()) && (
                <div className="text-[10.5px] mt-1" style={{ color: T.accent }}>New region — will be added to the shared region list on save.</div>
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
            const next = { ...prev };
            for (const rec of records) {
                if (!rec.id) rec.id = genId(field[0]);
                next[rec.id] = rec;
            }
            return next;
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
            const r = new FileReader(); r.onload = e => { try { resolve(JSON.parse(e.target.result)); } catch { reject(new Error("Invalid JSON")); } }; r.onerror = reject; r.readAsText(file);
        } else if (ext === "csv") {
            const r = new FileReader(); r.onload = e => {
                try {
                    const lines = e.target.result.split(/\r?\n/).filter(Boolean);
                    const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
                    const rows = lines.slice(1).map(line => {
                        const vals = line.match(/(?:"([^"]*)"|([^,]*))/g).map(v => v.replace(/^"|"$/g,"").trim());
                        const obj = {}; headers.forEach((h,i) => { obj[h] = vals[i] ?? ""; }); return obj;
                    });
                    resolve(rows);
                } catch { reject(new Error("Invalid CSV")); }
            }; r.onerror = reject; r.readAsText(file);
        } else if (ext === "xlsx" || ext === "xls") {
            const r = new FileReader(); r.onload = e => {
                try {
                    const wb = XLSX.read(e.target.result, { type: "array" });
                    const ws = wb.Sheets[wb.SheetNames[0]];
                    resolve(XLSX.utils.sheet_to_json(ws, { defval: "" }));
                } catch { reject(new Error("Invalid spreadsheet")); }
            }; r.onerror = reject; r.readAsArrayBuffer(file);
        } else { reject(new Error("Unsupported file type. Use CSV, JSON, or XLSX.")); }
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
    const [preview, setPreview] = useState(null);   // { rows, error, filename }
    const [importing, setImporting] = useState(false);
    const [done, setDone] = useState(null);          // { field, count }
    const fileInputRef = useRef();
    const schema = UPLOAD_SCHEMAS[activeSchema];

    async function handleFile(file) {
        setPreview(null); setDone(null);
        try {
            const raw = await parseUploadedFile(file);
            if (!Array.isArray(raw) || raw.length === 0) { setPreview({ error: "File is empty or not a list of records.", filename: file.name }); return; }
            const rows = raw.map(r => normaliseRecord(r, activeSchema));
            setPreview({ rows, filename: file.name });
        } catch (e) { setPreview({ error: e.message, filename: file.name }); }
    }

    async function doImport() {
        if (!preview?.rows) return;
        setImporting(true);
        await app.loadFromUpload(activeSchema, preview.rows);
        setDone({ field: activeSchema, count: preview.rows.length });
        setPreview(null); setImporting(false);
        toast(`✅ Imported ${preview.rows.length} ${UPLOAD_SCHEMAS[activeSchema].label}`);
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
                        <div style={{ background:"#F0FDF4", border:`1px solid #86EFAC`, borderRadius:8, padding:"12px 14px", fontSize:12, color:T.success, display:"flex", alignItems:"center", gap:8 }}>
                            <CheckCircle2 size={16} />
                            <span><strong>{done.count} {UPLOAD_SCHEMAS[done.field].label}</strong> imported successfully. You can upload another file or close this window.</span>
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
// AUTH — signup creates an officer person + linked login, login checks it
// ---------------------------------------------------------------------------
function AuthScreen({ app, onLogin, toast }) {
    const [mode, setMode] = useState("login");
    const { data, persist, addAudit, resolveRegion } = app;

    const [loginForm, setLoginForm] = useState({ username: "", password: "" });
    const [signupForm, setSignupForm] = useState({ full_name: "", badge_number: "", station: "", username: "", password: "", confirm: "" });
    const [error, setError] = useState("");

    function findUser(username) {
        return Object.values(data.users).find(u => u.username.toLowerCase() === username.trim().toLowerCase());
    }
    function doLogin() {
        setError("");
        const u = findUser(loginForm.username);
        if (!u || u.password_hash !== weakHash(loginForm.password)) { setError("Invalid username or password."); return; }
        if (u.active === false) { setError("This account has been deactivated by an administrator."); return; }
        const person = data.persons[u.person_id];
        onLogin({ user_id: u.id, person_id: u.person_id, full_name: person?.full_name || u.username, badge_number: person?.national_id || "", station: u.station, username: u.username, role: u.role || ROLES.OFFICER });
        addAudit("User logged in", u.username);
    }
    async function doSignup() {
        setError("");
        if (!signupForm.full_name.trim() || !signupForm.username.trim() || !signupForm.password) { setError("Name, username, and password are required."); return; }
        if (signupForm.password !== signupForm.confirm) { setError("Passwords do not match."); return; }
        if (findUser(signupForm.username)) { setError("That username is already taken — try logging in instead."); return; }
        const region = await resolveRegion(signupForm.station);
        const personId = genId("p");
        await persist("persons", (persons) => ({ ...persons, [personId]: { id: personId, full_name: signupForm.full_name, aliases: [], national_id: signupForm.badge_number, phone: "", address: region, dob: "", roles: ["officer"], notes: "", created_at: todayISO() } }));
        const userId = genId("u");
        // The very first account created in a fresh workspace becomes Admin automatically
        // (so there's always someone able to manage users/audit); every account after that
        // signs up as a standard Officer and can only be promoted by an existing Admin.
        const isFirstAccount = Object.keys(data.users).length === 0;
        const role = isFirstAccount ? ROLES.ADMIN : ROLES.OFFICER;
        await persist("users", (users) => ({ ...users, [userId]: { id: userId, person_id: personId, username: signupForm.username, password_hash: weakHash(signupForm.password), station: region, role, active: true, created_at: todayISO() } }));
        await addAudit(isFirstAccount ? "Admin account created (first account in workspace)" : "Officer account created", signupForm.full_name);
        onLogin({ user_id: userId, person_id: personId, full_name: signupForm.full_name, badge_number: signupForm.badge_number, station: region, username: signupForm.username, role });
        toast && toast(isFirstAccount ? `Welcome, ${signupForm.full_name} — you're the workspace Admin` : `Welcome, ${signupForm.full_name}`);
    }

    return (
        <div className="w-full h-[720px] flex items-center justify-center" style={{ fontFamily: "'Inter', system-ui, sans-serif", background: T.bg2 }}>
            <Card className="p-8" style={{ width: 400 }}>
                <div className="flex items-center gap-2 mb-6 justify-center">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${T.primary}, ${T.accent})` }}><Shield size={18} color="#fff" /></div>
                    <div className="leading-tight">
                        <div className="text-[14px] font-semibold" style={{ color: T.ink }}>CrimeVerse AI</div>
                        <div className="text-[10.5px]" style={{ color: T.inkSoft }}>State Police Intelligence Platform</div>
                    </div>
                </div>

                <div className="flex rounded-lg overflow-hidden mb-5" style={{ border: `1px solid ${T.border}` }}>
                    <button onClick={() => { setMode("login"); setError(""); }} className="flex-1 py-2 text-[12px] font-medium" style={{ background: mode === "login" ? T.primary : T.bg, color: mode === "login" ? "#fff" : T.inkSoft }}>Log In</button>
                    <button onClick={() => { setMode("signup"); setError(""); }} className="flex-1 py-2 text-[12px] font-medium" style={{ background: mode === "signup" ? T.primary : T.bg, color: mode === "signup" ? "#fff" : T.inkSoft }}>Sign Up</button>
                </div>

                {error && <div className="mb-3 px-3 py-2 rounded-lg text-[11.5px]" style={{ background: "#FDECEC", color: T.danger }}>{error}</div>}

                {mode === "login" ? (
                    <div className="flex flex-col gap-3">
                        <Field label="Username"><input style={inputStyle} value={loginForm.username} onChange={e => setLoginForm({ ...loginForm, username: e.target.value })} onKeyDown={e => e.key === "Enter" && doLogin()} /></Field>
                        <Field label="Password"><input type="password" style={inputStyle} value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} onKeyDown={e => e.key === "Enter" && doLogin()} /></Field>
                        <Btn className="mt-1 justify-center" icon={Lock} onClick={doLogin}>Log In</Btn>
                        {Object.keys(data.users).length === 0 && <div className="text-[10.5px] text-center mt-1" style={{ color: T.inkSoft }}>No accounts yet — switch to Sign Up to create the first one.</div>}
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        <Field label="Full name *"><input style={inputStyle} value={signupForm.full_name} onChange={e => setSignupForm({ ...signupForm, full_name: e.target.value })} /></Field>
                        <Field label="Badge number"><input style={inputStyle} value={signupForm.badge_number} onChange={e => setSignupForm({ ...signupForm, badge_number: e.target.value })} /></Field>
                        <Field label="Station / region"><RegionPicker regions={data.regions} value={signupForm.station} onChange={v => setSignupForm({ ...signupForm, station: v })} placeholder="Any locality, city, district, or state in India" /></Field>
                        <Field label="Username *"><input style={inputStyle} value={signupForm.username} onChange={e => setSignupForm({ ...signupForm, username: e.target.value })} /></Field>
                        <Field label="Password *"><input type="password" style={inputStyle} value={signupForm.password} onChange={e => setSignupForm({ ...signupForm, password: e.target.value })} /></Field>
                        <Field label="Confirm password *"><input type="password" style={inputStyle} value={signupForm.confirm} onChange={e => setSignupForm({ ...signupForm, confirm: e.target.value })} /></Field>
                        {Object.keys(data.users).length === 0 ? (
                            <div className="text-[10.5px] px-2.5 py-2 rounded-lg" style={{ background: "#E9F7EE", color: T.success }}>You're creating the first account in this workspace — it will automatically be granted Admin access.</div>
                        ) : (
                            <div className="text-[10.5px] px-2.5 py-2 rounded-lg" style={{ background: T.bg2, color: T.inkSoft }}>New accounts sign up as Officer. An existing Admin can promote you from Settings → User Management.</div>
                        )}
                        <Btn className="mt-1 justify-center" icon={UserIcon} onClick={doSignup}>Create Account</Btn>
                    </div>
                )}
                <div className="text-[10px] text-center mt-4" style={{ color: T.inkSoft }}>Prototype login for demo purposes only — not production-grade authentication.</div>
            </Card>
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
        const firsFor = Object.values(data.firs).filter(f => f.complainant_id === p.id);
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
                    <DataTable emptyLabel="No linked FIRs." columns={[{ key: "id", label: "FIR" }, { key: "category", label: "Category" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={firsFor} />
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
// FIR MANAGEMENT
// ---------------------------------------------------------------------------
function FIRModule({ app, toast, session }) {
    const { data, persist, addAudit, resolvePerson, resolveRegion } = app;
    const [form, setForm] = useState(null);
    const [filterRegion, setFilterRegion] = useState("All");
    const [filterStatus, setFilterStatus] = useState("All");
    const [selected, setSelected] = useState(null);
    const firs = Object.values(data.firs).sort((a, b) => b.filed_date.localeCompare(a.filed_date))
        .filter(f => (filterRegion === "All" || f.district === filterRegion) && (filterStatus === "All" || f.status === filterStatus));

    function openNew() { setForm({ category: CATEGORIES[0], region: "", narrative: "", complainant: null, status: "Assigned" }); }
    async function submit() {
        if (!form.narrative.trim()) { toast("Narrative is required"); return; }
        if (!form.region.trim()) { toast("Region is required"); return; }
        const region = await resolveRegion(form.region);
        const complainantId = await resolvePerson(form.complainant);
        const id = genId("fir");
        await persist("firs", (firs) => ({ ...firs, [id]: { id, filed_date: todayISO(), station: `${region} PS`, category: form.category, district: region, narrative: form.narrative, complainant_id: complainantId, status: form.status, officer_id: session?.person_id || null } }));
        await addAudit("FIR filed", `${id} — ${form.category}, ${region}`);
        setForm(null); toast(`${id} filed successfully`);
    }
    async function setStatus(fid, status) { await persist("firs", (firs) => ({ ...firs, [fid]: { ...firs[fid], status } })); await addAudit("FIR status updated", `${fid} → ${status}`); }

    if (selected) {
        const f = data.firs[selected];
        const complainant = f.complainant_id ? data.persons[f.complainant_id] : null;
        return (
            <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
                <Btn variant="ghost" onClick={() => setSelected(null)}>← Back to FIR Management</Btn>
                <Card className="p-5 mt-4">
                    <SectionHeader title={f.id} subtitle={`Filed ${f.filed_date} · ${f.station}`} right={<Pill level={statusLevel(f.status)}>{f.status}</Pill>} />
                    <div className="grid grid-cols-2 gap-3 text-[12px] mb-4" style={{ color: T.inkSoft }}>
                        <div><b style={{ color: T.ink }}>Category:</b> {f.category}</div>
                        <div><b style={{ color: T.ink }}>Region:</b> {f.district}</div>
                        <div><b style={{ color: T.ink }}>Complainant:</b> {complainant?.full_name || "Unknown"}</div>
                    </div>
                    <div className="text-[12.5px] font-semibold mb-1" style={{ color: T.ink }}>Narrative</div>
                    <div className="text-[12.5px] mb-4 p-3 rounded-lg" style={{ background: T.bg2, color: T.ink }}>{f.narrative}</div>
                    <div className="text-[12.5px] font-semibold mb-2" style={{ color: T.ink }}>Update status</div>
                    <div className="flex gap-2 flex-wrap">{FIR_STATUSES.map(s => <Btn key={s} variant={s === f.status ? "primary" : "ghost"} onClick={() => setStatus(f.id, s)}>{s}</Btn>)}</div>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="FIR Management" subtitle={`${Object.keys(data.firs).length} FIRs on record, any region in India`} right={
                <div className="flex gap-2">
                    <Btn icon={FileSpreadsheet} variant="ghost" onClick={() => exportToExcel("firs_export", firs.map(f => ({ FIR_ID: f.id, Filed: f.filed_date, Category: f.category, Region: f.district, Station: f.station, Status: f.status, Complainant: data.persons[f.complainant_id]?.full_name || "", Narrative: f.narrative })), "FIRs")}>Export Excel</Btn>
                    <Btn icon={Plus} onClick={openNew}>File New FIR</Btn>
                </div>} />
            <div className="flex gap-2 mb-4">
                <select style={inputStyle} value={filterRegion} onChange={e => setFilterRegion(e.target.value)}><option>All</option>{data.regions.map(d => <option key={d}>{d}</option>)}</select>
                <select style={inputStyle} value={filterStatus} onChange={e => setFilterStatus(e.target.value)}><option>All</option>{FIR_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
            </div>
            <Card className="p-5">
                <DataTable emptyLabel="No FIRs match these filters yet." onRowClick={r => setSelected(r.id)} columns={[{ key: "id", label: "FIR ID" }, { key: "filed_date", label: "Filed" }, { key: "category", label: "Category" }, { key: "district", label: "Region" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={firs} />
            </Card>
            {form && (
                <Modal title="File New FIR" onClose={() => setForm(null)} wide>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Category"><select style={inputStyle} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></Field>
                        <Field label="Region *"><RegionPicker regions={data.regions} value={form.region} onChange={v => setForm({ ...form, region: v })} /></Field>
                    </div>
                    <div className="mt-3"><Field label="Complainant"><PersonPicker persons={data.persons} value={typeof form.complainant === "string" ? form.complainant : null} onChange={v => setForm({ ...form, complainant: v })} roleHint="victim" /></Field></div>
                    <div className="mt-3"><Field label="Narrative *"><textarea style={{ ...inputStyle, minHeight: 80, width: "100%" }} value={form.narrative} onChange={e => setForm({ ...form, narrative: e.target.value })} /></Field></div>
                    <Btn onClick={submit} className="mt-3">File FIR</Btn>
                </Modal>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// CASE MANAGEMENT
// ---------------------------------------------------------------------------
function CaseModule({ app, toast }) {
    const { data, persist, addAudit } = app;
    const [form, setForm] = useState(null);
    const [selected, setSelected] = useState(null);
    const [noteText, setNoteText] = useState("");
    const cases = Object.values(data.cases).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));

    function openNew() { setForm({ title: "", linked_fir_ids: [], priority: "Medium", status: "Open" }); }
    async function submit() {
        if (!form.title.trim()) { toast("Case title is required"); return; }
        const id = genId("case");
        await persist("cases", (cases) => ({ ...cases, [id]: { id, title: form.title, linked_fir_ids: form.linked_fir_ids, suspect_ids: [], victim_ids: [], witness_ids: [], evidence_ids: [], status: form.status, priority: form.priority, notes: [], created_at: todayISO() } }));
        await addAudit("Case opened", `${id} — ${form.title}`);
        setForm(null);
    }
    function toggleFir(fid) { setForm(f => ({ ...f, linked_fir_ids: f.linked_fir_ids.includes(fid) ? f.linked_fir_ids.filter(x => x !== fid) : [...f.linked_fir_ids, fid] })); }
    async function addNote(cid) { if (!noteText.trim()) return; await persist("cases", (cases) => ({ ...cases, [cid]: { ...cases[cid], notes: [...cases[cid].notes, { text: noteText, by: "You", at: new Date().toLocaleString() }] } })); setNoteText(""); await addAudit("Case note added", cid); }
    async function linkPerson(cid, field, personVal) { const id = await app.resolvePerson(personVal); if (!id) return; await persist("cases", (cases) => ({ ...cases, [cid]: { ...cases[cid], [field]: Array.from(new Set([...cases[cid][field], id])) } })); }
    async function setStatus(cid, status) { await persist("cases", (cases) => ({ ...cases, [cid]: { ...cases[cid], status } })); await addAudit("Case status updated", `${cid} → ${status}`); }

    if (selected) {
        const c = data.cases[selected];
        return (
            <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
                <Btn variant="ghost" onClick={() => setSelected(null)}>← Back to Case Management</Btn>
                <Card className="p-5 mt-4">
                    <SectionHeader title={c.title} subtitle={c.id} right={<Pill level={statusLevel(c.status)}>{c.status}</Pill>} />
                    <div className="flex gap-2 mb-4 flex-wrap">{CASE_STATUSES.map(s => <Btn key={s} variant={s === c.status ? "primary" : "ghost"} onClick={() => setStatus(c.id, s)}>{s}</Btn>)}</div>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                        {["suspect_ids", "victim_ids", "witness_ids"].map(field => (
                            <div key={field}>
                                <div className="text-[11.5px] font-semibold mb-1.5 capitalize" style={{ color: T.ink }}>{field.replace("_ids", "s")}</div>
                                <div className="flex flex-col gap-1 mb-2">{c[field].map(pid => <div key={pid} className="text-[11.5px]" style={{ color: T.inkSoft }}>{data.persons[pid]?.full_name}</div>)}</div>
                                <PersonPicker persons={data.persons} value={null} onChange={v => linkPerson(c.id, field, v)} roleHint={field.replace("_ids", "")} placeholder={`Link ${field.replace("_ids", "")}…`} />
                            </div>
                        ))}
                    </div>
                    <div className="text-[12.5px] font-semibold mb-2" style={{ color: T.ink }}>Linked FIRs</div>
                    <DataTable emptyLabel="No linked FIRs." columns={[{ key: "id", label: "FIR" }, { key: "category", label: "Category" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={c.linked_fir_ids.map(id => data.firs[id]).filter(Boolean)} />
                    <div className="text-[12.5px] font-semibold mb-2 mt-5" style={{ color: T.ink }}>Case Notes</div>
                    <div className="flex flex-col gap-2 mb-2">{c.notes.map((n, i) => <div key={i} className="text-[11.5px] p-2 rounded-lg" style={{ background: T.bg2, color: T.ink }}>{n.text} <span style={{ color: T.inkSoft }}>— {n.by}, {n.at}</span></div>)}</div>
                    <div className="flex gap-2"><input style={{ ...inputStyle, flex: 1 }} value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="Add a note…" /><Btn onClick={() => addNote(c.id)}>Add</Btn></div>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Case Management" subtitle={`${cases.length} cases`} right={
                <div className="flex gap-2">
                    <Btn icon={FileSpreadsheet} variant="ghost" onClick={() => exportToExcel("cases_export", cases.map(c => ({ Case_ID: c.id, Title: c.title, Status: c.status, Priority: c.priority, Linked_FIRs: c.linked_fir_ids.length, Suspects: c.suspect_ids.length, Victims: c.victim_ids.length, Witnesses: c.witness_ids.length, Evidence_Items: c.evidence_ids.length, Opened: c.created_at })), "Cases")}>Export Excel</Btn>
                    <Btn icon={Plus} onClick={openNew}>Open New Case</Btn>
                </div>} />
            <Card className="p-5">
                <DataTable emptyLabel="No cases yet. Open the first one." onRowClick={r => setSelected(r.id)} columns={[{ key: "title", label: "Case" }, { key: "priority", label: "Priority" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }, { key: "linked_fir_ids", label: "Linked FIRs", render: r => r.linked_fir_ids.length }]} rows={cases} />
            </Card>
            {form && (
                <Modal title="Open New Case" onClose={() => setForm(null)} wide>
                    <Field label="Case title *"><input style={inputStyle} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></Field>
                    <div className="grid grid-cols-2 gap-3 my-3">
                        <Field label="Priority"><select style={inputStyle} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></Field>
                        <Field label="Status"><select style={inputStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{CASE_STATUSES.map(s => <option key={s}>{s}</option>)}</select></Field>
                    </div>
                    <div className="text-[11.5px] font-medium mb-1.5" style={{ color: T.inkSoft }}>Link existing FIRs</div>
                    <div className="flex flex-col gap-1 max-h-40 overflow-y-auto mb-3">
                        {Object.values(data.firs).length === 0 && <div className="text-[11.5px]" style={{ color: T.inkSoft }}>No FIRs to link yet.</div>}
                        {Object.values(data.firs).map(f => <label key={f.id} className="flex items-center gap-2 text-[11.5px]" style={{ color: T.ink }}><input type="checkbox" checked={form.linked_fir_ids.includes(f.id)} onChange={() => toggleFir(f.id)} /> {f.id} — {f.category}, {f.district}</label>)}
                    </div>
                    <Btn onClick={submit}>Create Case</Btn>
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
    if (firs.length === 0) return <div className="p-6 flex-1" style={{ background: T.bg2 }}><Card className="p-5"><EmptyState label="No FIR data yet — analytics will populate as FIRs are filed across any region." /></Card></div>;
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Crime Analytics" subtitle="Computed live from filed FIRs, all regions" />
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
        </div>
    );
}

// ---------------------------------------------------------------------------
// RELATIONSHIP GRAPH
// ---------------------------------------------------------------------------
function GraphModule({ app }) {
    const { data, persist, addAudit } = app;
    const [center, setCenter] = useState(null);
    const [relForm, setRelForm] = useState({ a: null, b: null, type: "Associate" });
    const persons = data.persons;
    const edges = center ? data.relationships.filter(r => r.a === center || r.b === center) : [];
    const nodes = edges.map(e => (e.a === center ? e.b : e.a));
    async function addRelationship() { if (!relForm.a || !relForm.b) return; await persist("relationships", (rels) => [...rels, { id: genId("rel"), a: relForm.a, b: relForm.b, type: relForm.type, note: "" }]); await addAudit("Relationship added", relForm.type); setRelForm({ a: null, b: null, type: "Associate" }); }
    const R = 130, CX = 260, CY = 170;
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Relationship Graph" subtitle="Select a person to view their network" />
            <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 1.4fr" }}>
                <Card className="p-4">
                    <div className="text-[11.5px] font-semibold mb-2" style={{ color: T.ink }}>Add relationship</div>
                    <div className="flex flex-col gap-2 mb-4">
                        <PersonPicker persons={persons} value={relForm.a} onChange={v => setRelForm({ ...relForm, a: typeof v === "string" ? v : null })} placeholder="Person A" />
                        <PersonPicker persons={persons} value={relForm.b} onChange={v => setRelForm({ ...relForm, b: typeof v === "string" ? v : null })} placeholder="Person B" />
                        <select style={inputStyle} value={relForm.type} onChange={e => setRelForm({ ...relForm, type: e.target.value })}><option>Associate</option><option>Family</option><option>Gang Member</option><option>Co-accused in FIR</option></select>
                        <Btn onClick={addRelationship}>Link</Btn>
                    </div>
                    <div className="text-[11.5px] font-semibold mb-2" style={{ color: T.ink }}>View network for</div>
                    <div className="flex flex-col gap-1 max-h-52 overflow-y-auto">{Object.values(persons).map(p => <button key={p.id} onClick={() => setCenter(p.id)} className="text-left text-[12px] px-2 py-1.5 rounded-lg" style={{ background: center === p.id ? "#E6F0FF" : "transparent", color: center === p.id ? T.primary : T.ink }}>{p.full_name}</button>)}</div>
                </Card>
                <Card className="p-4">
                    {!center ? <EmptyState label="Pick a person on the left to render their relationship graph." /> : (
                        <svg viewBox="0 0 520 340" width="100%" height="320">
                            {nodes.map((nid, i) => { const angle = (2 * Math.PI * i) / Math.max(nodes.length, 1); const x = CX + R * Math.cos(angle), y = CY + R * Math.sin(angle); return <line key={i} x1={CX} y1={CY} x2={x} y2={y} stroke={T.border} strokeWidth={2} />; })}
                            <circle cx={CX} cy={CY} r={30} fill={T.primary} /><text x={CX} y={CY + 4} textAnchor="middle" fontSize="10" fill="#fff">{persons[center]?.full_name.split(" ")[0]}</text>
                            {nodes.map((nid, i) => { const angle = (2 * Math.PI * i) / Math.max(nodes.length, 1); const x = CX + R * Math.cos(angle), y = CY + R * Math.sin(angle); const edge = edges[i]; return <g key={nid + i}><circle cx={x} cy={y} r={24} fill={T.accent} /><text x={x} y={y + 3} textAnchor="middle" fontSize="9" fill="#fff">{persons[nid]?.full_name.split(" ")[0]}</text><text x={(x + CX) / 2} y={(y + CY) / 2 - 6} textAnchor="middle" fontSize="8.5" fill={T.inkSoft}>{edge?.type}</text></g>; })}
                        </svg>
                    )}
                </Card>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// GIS-STYLE REGION MAP (abstract grid, live density, any number of regions)
// ---------------------------------------------------------------------------
function GISMapView({ counts, active, setActive, max }) {
    const W = 480, H = 460;
    const geocoded = counts.map(c => { const g = geocodeRegion(c.region); return g ? { ...c, ...g } : null; }).filter(Boolean);
    const unmapped = counts.filter(c => !geocodeRegion(c.region));
    const latLines = [10, 15, 20, 25, 30, 35];
    const lonLines = [70, 75, 80, 85, 90, 95];
    return (
        <div>
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="380">
                <rect x={0} y={0} width={W} height={H} fill={T.bg2} rx={10} />
                {latLines.map(lat => { const { y } = projectToSVG(lat, INDIA_BOUNDS.lonMin, W, H); return <g key={`lat${lat}`}><line x1={0} y1={y} x2={W} y2={y} stroke={T.border} strokeDasharray="3,3" /><text x={4} y={y - 3} fontSize="8" fill={T.inkSoft}>{lat}°N</text></g>; })}
                {lonLines.map(lon => { const { x } = projectToSVG(INDIA_BOUNDS.latMax, lon, W, H); return <g key={`lon${lon}`}><line x1={x} y1={0} x2={x} y2={H} stroke={T.border} strokeDasharray="3,3" /><text x={x + 3} y={12} fontSize="8" fill={T.inkSoft}>{lon}°E</text></g>; })}
                {geocoded.map((c, i) => {
                    const { x, y } = projectToSVG(c.coords[0], c.coords[1], W, H);
                    const intensity = c.count / max;
                    const r = 6 + intensity * 16;
                    const isActive = active === c.region;
                    return (
                        <g key={c.region + i} onClick={() => setActive(c.region)} style={{ cursor: "pointer" }}>
                            {c.count > 0 && <circle cx={x} cy={y} r={r} fill={T.danger} opacity={0.18 + intensity * 0.35} />}
                            <circle cx={x} cy={y} r={isActive ? 7 : 5} fill={c.count > 0 ? T.danger : T.inkSoft} stroke="#fff" strokeWidth={1.5} />
                            {isActive && <text x={x} y={y - r - 6} textAnchor="middle" fontSize="9" fontWeight="600" fill={T.ink}>{c.region.split(",")[0]}</text>}
                        </g>
                    );
                })}
            </svg>
            <div className="text-[10.5px] mt-1" style={{ color: T.inkSoft }}>Plotted using each region's real latitude/longitude — known localities are geocoded precisely; other regions fall back to their state's centroid. Circle size and shade reflect FIR volume.</div>
            {unmapped.length > 0 && <div className="text-[10.5px] mt-1" style={{ color: T.warning }}>{unmapped.length} region(s) couldn't be matched to a known state and aren't plotted: {unmapped.map(u => u.region).join("; ")}</div>}
        </div>
    );
}
function GISModule({ app }) {
    const { data, resolveRegion } = app;
    const firs = Object.values(data.firs);
    const [newRegion, setNewRegion] = useState("");
    const [view, setView] = useState("map");
    const counts = data.regions.map(d => ({ region: d, count: firs.filter(f => f.district === d).length }));
    const max = Math.max(1, ...counts.map(c => c.count));
    const [active, setActive] = useState(null);

    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="GIS Crime Map" subtitle={view === "map" ? "Live density plotted by real coordinates across every region added, anywhere in India" : "Live density across every region added (grid layout, not geo-accurate)"} right={
                <div className="flex items-center gap-2">
                    <div className="flex rounded-lg overflow-hidden" style={{ border: `1px solid ${T.border}` }}>
                        <button onClick={() => setView("map")} className="px-2.5 py-1.5 flex items-center gap-1 text-[11.5px]" style={{ background: view === "map" ? T.primary : T.bg, color: view === "map" ? "#fff" : T.inkSoft }}><MapIconLucide size={12} /> Map</button>
                        <button onClick={() => setView("list")} className="px-2.5 py-1.5 flex items-center gap-1 text-[11.5px]" style={{ background: view === "list" ? T.primary : T.bg, color: view === "list" ? "#fff" : T.inkSoft }}><ListChecks size={12} /> Grid</button>
                    </div>
                    <div style={{ width: 220 }}><RegionPicker regions={data.regions} value={newRegion} onChange={setNewRegion} placeholder="Add a region…" /></div>
                    <Btn icon={Plus} onClick={async () => { if (newRegion.trim()) { await resolveRegion(newRegion); setNewRegion(""); } }}>Add</Btn>
                </div>} />
            <div className="grid gap-4" style={{ gridTemplateColumns: "1.3fr 1fr" }}>
                <Card className="p-5">
                    {counts.length === 0 ? <EmptyState label="No regions added yet — add one above to start mapping FIRs." /> : view === "map" ? (
                        <GISMapView counts={counts} active={active} setActive={setActive} max={max} />
                    ) : (
                        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
                            {counts.map(c => {
                                const intensity = c.count / max; const bg = c.count === 0 ? T.bg2 : `rgba(220,38,38,${0.15 + intensity * 0.6})`; return (
                                    <button key={c.region} onClick={() => setActive(c.region)} className="rounded-lg p-4 text-left h-24 flex flex-col justify-between" style={{ background: bg, border: `1px solid ${active === c.region ? T.primary : T.border}` }}>
                                        <MapPin size={14} color={c.count > 0 ? T.danger : T.inkSoft} />
                                        <div><div className="text-[11px] font-medium truncate" style={{ color: T.ink }}>{c.region}</div><div className="text-[10px]" style={{ color: T.inkSoft }}>{c.count} FIR{c.count === 1 ? "" : "s"}</div></div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </Card>
                <Card className="p-5">
                    <div className="flex items-center justify-between mb-3">
                        <div className="text-[12.5px] font-semibold" style={{ color: T.ink }}>{active ? `FIRs in ${active}` : "Select a region"}</div>
                        {active && <Btn icon={FileSpreadsheet} variant="ghost" onClick={() => exportToExcel(`fir_map_${active.split(",")[0]}`, firs.filter(f => f.district === active).map(f => ({ FIR: f.id, Category: f.category, Status: f.status, Filed: f.filed_date })), "FIRs")}>Export</Btn>}
                    </div>
                    {active ? <DataTable emptyLabel="No FIRs here yet." columns={[{ key: "id", label: "FIR" }, { key: "category", label: "Category" }, { key: "status", label: "Status", render: r => <Pill level={statusLevel(r.status)}>{r.status}</Pill> }]} rows={firs.filter(f => f.district === active)} /> : <EmptyState label="Click a region on the map (or grid tile) to see its FIRs." />}
                </Card>
            </div>
        </div>
    );
}

// ---------------------------------------------------------------------------
// FINANCIAL CRIME
// ---------------------------------------------------------------------------
function FinancialModule({ app, toast }) {
    const { data, persist, addAudit, resolvePerson } = app;
    const [form, setForm] = useState(null);
    const rows = Object.values(data.financial).sort((a, b) => b.date.localeCompare(a.date));
    function openNew() { setForm({ person: null, account_number: "", amount: "", reason: "", risk: "Medium" }); }
    async function submit() { if (!form.account_number.trim()) { toast("Account number is required"); return; } const pid = await resolvePerson(form.person); const id = genId("fx"); await persist("financial", (fin) => ({ ...fin, [id]: { id, person_id: pid, account_number: form.account_number, amount: Number(form.amount) || 0, reason: form.reason, risk: form.risk, date: todayISO() } })); await addAudit("Financial flag added", form.account_number); setForm(null); }
    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Financial Crime" subtitle={`${rows.length} flagged accounts/transactions`} right={
                <div className="flex gap-2">
                    <Btn icon={FileSpreadsheet} variant="ghost" onClick={() => exportToExcel("financial_flags_export", rows.map(r => ({ Account: r.account_number, Holder: data.persons[r.person_id]?.full_name || "Unknown", Amount_INR: r.amount, Risk: r.risk, Reason: r.reason, Date: r.date })), "Financial Flags")}>Export Excel</Btn>
                    <Btn icon={Plus} onClick={openNew}>Flag Account</Btn>
                </div>} />
            <Card className="p-5">
                <DataTable emptyLabel="No financial flags yet." columns={[{ key: "account_number", label: "Account" }, { key: "person_id", label: "Holder", render: r => data.persons[r.person_id]?.full_name || "Unknown" }, { key: "amount", label: "Amount", render: r => `₹${r.amount.toLocaleString("en-IN")}` }, { key: "risk", label: "Risk", render: r => <Pill level={r.risk === "High" ? "danger" : r.risk === "Medium" ? "warning" : "success"}>{r.risk}</Pill> }, { key: "reason", label: "Reason" }]} rows={rows} />
            </Card>
            {form && (
                <Modal title="Flag Suspicious Account" onClose={() => setForm(null)}>
                    <div className="flex flex-col gap-3">
                        <Field label="Account holder"><PersonPicker persons={data.persons} value={typeof form.person === "string" ? form.person : null} onChange={v => setForm({ ...form, person: v })} /></Field>
                        <Field label="Account number *"><input style={inputStyle} value={form.account_number} onChange={e => setForm({ ...form, account_number: e.target.value })} /></Field>
                        <Field label="Amount (₹)"><input type="number" style={inputStyle} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></Field>
                        <Field label="Reason"><input style={inputStyle} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></Field>
                        <Field label="Risk level"><select style={inputStyle} value={form.risk} onChange={e => setForm({ ...form, risk: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></Field>
                        <Btn onClick={submit}>Save Flag</Btn>
                    </div>
                </Modal>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// DIGITAL EVIDENCE
// ---------------------------------------------------------------------------
// File storage cap: window.storage enforces ~5MB per key, and base64 encoding adds
// roughly 33% overhead, so we cap the original file at 3MB to stay safely under that.
const MAX_EVIDENCE_FILE_BYTES = 3 * 1024 * 1024;
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}
function EvidenceModule({ app, toast, session }) {
    const { data, persist, addAudit } = app;
    const [form, setForm] = useState(null);
    const [selected, setSelected] = useState(null);
    const [custodyNote, setCustodyNote] = useState("");
    const rows = Object.values(data.evidence).sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at));
    function openNew() { setForm({ case_id: "", type: "Image", filename: "", notes: "", file: null, fileTooLarge: false }); }

    async function handleFilePicked(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > MAX_EVIDENCE_FILE_BYTES) {
            setForm(f => ({ ...f, filename: f.filename || file.name, type: guessType(file.type), file: null, fileTooLarge: true, fileMeta: { name: file.name, size: file.size, mime: file.type } }));
            return;
        }
        const dataUrl = await readFileAsDataURL(file);
        setForm(f => ({ ...f, filename: f.filename || file.name, type: guessType(file.type), file: dataUrl, fileTooLarge: false, fileMeta: { name: file.name, size: file.size, mime: file.type } }));
    }
    function guessType(mime) {
        if ((mime || "").startsWith("image/")) return "Image";
        if ((mime || "").startsWith("video/")) return "Video";
        if ((mime || "").startsWith("audio/")) return "Audio";
        return "Document";
    }

    async function submit() {
        if (!form.filename.trim() || !form.case_id) { toast("Filename and case are required"); return; }
        const id = genId("ev");
        const uploaderName = session?.full_name || "You";
        const custodyLog = [{ action: "Uploaded", by: uploaderName, at: new Date().toISOString() }];
        await persist("evidence", (ev) => ({
            ...ev, [id]: {
                id, case_id: form.case_id, type: form.type, filename: form.filename, notes: form.notes,
                file_data: form.file || null, file_mime: form.fileMeta?.mime || "", file_size: form.fileMeta?.size || 0,
                has_file: !!form.file, custody_log: custodyLog,
                uploaded_by: uploaderName, uploaded_at: todayISO(),
            }
        }));
        await persist("cases", (cases) => ({ ...cases, [form.case_id]: { ...cases[form.case_id], evidence_ids: [...cases[form.case_id].evidence_ids, id] } }));
        await addAudit("Evidence logged", `${form.filename}${form.file ? " (file attached)" : " (metadata only)"}`);
        setForm(null);
    }
    async function addCustody(evId) {
        if (!custodyNote.trim()) return;
        const entry = { action: custodyNote, by: session?.full_name || "You", at: new Date().toISOString() };
        await persist("evidence", (ev) => ({ ...ev, [evId]: { ...ev[evId], custody_log: [...(ev[evId].custody_log || []), entry] } }));
        await addAudit("Evidence custody note added", `${data.evidence[evId]?.filename}: ${custodyNote}`);
        setCustodyNote("");
    }
    function exportLog() {
        exportToExcel("evidence_log_export", rows.map(r => ({ Filename: r.filename, Type: r.type, Case: data.cases[r.case_id]?.title || r.case_id, Has_File: r.has_file ? "Yes" : "No (metadata only)", Uploaded_By: r.uploaded_by, Logged: r.uploaded_at, Notes: r.notes })), "Evidence Log");
    }

    if (selected) {
        const ev = data.evidence[selected];
        return (
            <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
                <Btn variant="ghost" onClick={() => setSelected(null)}>← Back to Digital Evidence</Btn>
                <Card className="p-5 mt-4">
                    <SectionHeader title={ev.filename} subtitle={`${ev.type} · Case: ${data.cases[ev.case_id]?.title || ev.case_id}`} />
                    {ev.has_file ? (
                        <div className="mb-4 p-3 rounded-lg" style={{ background: T.bg2, border: `1px solid ${T.border}` }}>
                            {ev.type === "Image" && <img src={ev.file_data} alt={ev.filename} className="max-h-64 rounded-lg mb-2" />}
                            <div className="text-[11.5px] mb-2" style={{ color: T.inkSoft }}>{ev.file_mime} · {(ev.file_size / 1024).toFixed(1)} KB</div>
                            <a href={ev.file_data} download={ev.filename} className="inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-1.5 rounded-lg" style={{ background: T.primary, color: "#fff" }}><Download size={13} /> Download original file</a>
                        </div>
                    ) : (
                        <div className="mb-4 p-3 rounded-lg text-[11.5px]" style={{ background: "#FEF3E2", color: T.warning }}>No file attached — either logged as metadata only, or the source file exceeded the 3MB prototype storage limit.</div>
                    )}
                    <div className="text-[12.5px] mb-4" style={{ color: T.ink }}><b>Notes:</b> {ev.notes || "—"}</div>
                    <div className="text-[12.5px] font-semibold mb-2" style={{ color: T.ink }}>Chain of Custody</div>
                    <div className="flex flex-col gap-1.5 mb-3">
                        {(ev.custody_log || []).map((c, i) => <div key={i} className="text-[11.5px] px-3 py-2 rounded-lg flex items-center justify-between" style={{ background: T.bg2 }}><span style={{ color: T.ink }}>{c.action}</span><span style={{ color: T.inkSoft }}>{c.by} · {new Date(c.at).toLocaleString()}</span></div>)}
                    </div>
                    <div className="flex gap-2"><input style={{ ...inputStyle, flex: 1 }} value={custodyNote} onChange={e => setCustodyNote(e.target.value)} placeholder="e.g. Reviewed and verified against original" /><Btn onClick={() => addCustody(ev.id)}>Add Entry</Btn></div>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6 overflow-y-auto flex-1" style={{ background: T.bg2 }}>
            <SectionHeader title="Digital Evidence" subtitle={`${rows.length} items logged — files up to 3MB are stored, larger files are logged as metadata only`} right={
                <div className="flex gap-2">
                    <Btn icon={FileSpreadsheet} variant="ghost" onClick={exportLog}>Export Excel</Btn>
                    <Btn icon={Plus} onClick={openNew}>Log Evidence</Btn>
                </div>} />
            <Card className="p-5">
                <DataTable emptyLabel="No evidence logged yet." onRowClick={r => setSelected(r.id)} columns={[
                    { key: "filename", label: "File" }, { key: "type", label: "Type" },
                    { key: "has_file", label: "Attachment", render: r => r.has_file ? <Pill level="success">File stored</Pill> : <Pill level="neutral">Metadata only</Pill> },
                    { key: "case_id", label: "Case", render: r => data.cases[r.case_id]?.title || r.case_id },
                    { key: "uploaded_at", label: "Logged" },
                ]} rows={rows} />
            </Card>
            {form && (
                <Modal title="Log Evidence" onClose={() => setForm(null)}>
                    <div className="flex flex-col gap-3">
                        <Field label="Case *"><select style={inputStyle} value={form.case_id} onChange={e => setForm({ ...form, case_id: e.target.value })}><option value="">Select case…</option>{Object.values(data.cases).map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></Field>
                        <Field label="Upload file (optional, up to 3MB)">
                            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg" style={{ background: T.bg2, border: `1px dashed ${T.border}` }}>
                                <Upload size={14} style={{ color: T.inkSoft }} />
                                <input type="file" onChange={handleFilePicked} className="text-[11.5px] flex-1" />
                            </div>
                            {form.file && <div className="text-[10.5px] mt-1" style={{ color: T.success }}>File ready to attach ({(form.fileMeta.size / 1024).toFixed(1)} KB).</div>}
                            {form.fileTooLarge && <div className="text-[10.5px] mt-1" style={{ color: T.danger }}>That file is over the 3MB limit — it will be logged as metadata only, without the file attached.</div>}
                        </Field>
                        <Field label="Type"><select style={inputStyle} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option>Image</option><option>Video</option><option>Document</option><option>Audio</option></select></Field>
                        <Field label="Filename *"><input style={inputStyle} value={form.filename} onChange={e => setForm({ ...form, filename: e.target.value })} /></Field>
                        <Field label="Notes"><textarea style={{ ...inputStyle, minHeight: 60 }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></Field>
                        <Btn onClick={submit}>Save</Btn>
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
    { label: "Criminal Intelligence", icon: Users, key: "criminal" }, { label: "Victim Intelligence", icon: Shield, key: "victim" },
    { label: "Witness Management", icon: ClipboardList, key: "witness" }, { label: "Officer Management", icon: Users, key: "officers" },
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
    const app = useAppData();
    const toast = (msg) => { setToastMsg(msg); setTimeout(() => setToastMsg(null), 2200); };
    const titles = { dashboard: "Command Dashboard", assistant: "AI Crime Assistant", fir: "FIR Management", cases: "Case Management", criminal: "Criminal Intelligence", victim: "Victim Intelligence", witness: "Witness Management", officers: "Officer Management", analytics: "Crime Analytics", graph: "Relationship Graph", gis: "GIS Crime Map", finance: "Financial Crime", evidence: "Digital Evidence", reports: "AI Reports", alerts: "Alerts", audit: "Audit Logs", settings: "Settings" };

    if (app.loading) return <div className="flex w-full h-[720px] items-center justify-center" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}><div className="text-[13px]" style={{ color: T.inkSoft }}>Loading shared workspace…</div></div>;
    if (!session) return <AuthScreen app={app} onLogin={setSession} toast={toast} />;

    let body;
    if (activeKey === "dashboard") body = <Dashboard app={app} go={setActiveKey} toast={toast} />;
    else if (activeKey === "assistant") body = <Assistant app={app} />;
    else if (activeKey === "fir") body = <FIRModule app={app} toast={toast} session={session} />;
    else if (activeKey === "cases") body = <CaseModule app={app} toast={toast} />;
    else if (activeKey === "criminal") body = <PeopleModule role="criminal" title="Criminal Profiles" app={app} toast={toast} />;
    else if (activeKey === "victim") body = <PeopleModule role="victim" title="Victim Profiles" app={app} toast={toast} />;
    else if (activeKey === "witness") body = <PeopleModule role="witness" title="Witnesses" app={app} toast={toast} />;
    else if (activeKey === "officers") body = <PeopleModule role="officer" title="Officers" app={app} toast={toast} />;
    else if (activeKey === "analytics") body = <AnalyticsModule app={app} />;
    else if (activeKey === "graph") body = <GraphModule app={app} />;
    else if (activeKey === "gis") body = <GISModule app={app} />;
    else if (activeKey === "finance") body = <FinancialModule app={app} toast={toast} />;
    else if (activeKey === "evidence") body = <EvidenceModule app={app} toast={toast} session={session} />;
    else if (activeKey === "reports") body = <ReportsModule app={app} />;
    else if (activeKey === "alerts") body = <AlertsModule app={app} />;
    else if (activeKey === "audit") body = isAdmin(session) ? <AuditModule app={app} session={session} /> : <AdminOnlyNotice />;
    else if (activeKey === "settings") body = <SettingsModule app={app} toast={toast} session={session} />;

    return (
        <div className="flex w-full h-[720px] overflow-hidden" style={{ fontFamily: "'Inter', system-ui, sans-serif", background: T.bg }}>
            <style>{`@media print { .cv-no-print { display: none !important; } .cv-print-area { overflow: visible !important; height: auto !important; } }`}</style>
            <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} activeKey={activeKey} setActiveKey={setActiveKey} session={session} />
            <div className="flex-1 flex flex-col overflow-hidden">
                <div className="cv-no-print shrink-0">
                    <TopBar title={titles[activeKey]} toast={toast} session={session} onLogout={() => setSession(null)} />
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
