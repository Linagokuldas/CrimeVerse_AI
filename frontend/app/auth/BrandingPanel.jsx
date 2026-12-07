import React from "react";
import { BarChart3, Network, ShieldAlert, FolderOpen } from "lucide-react";

const FEATURES = [
    { icon: BarChart3, label: "Advanced Crime Analytics" },
    { icon: Network, label: "Intelligent Relationship Mapping" },
    { icon: ShieldAlert, label: "Real-time Fraud Detection" },
    { icon: FolderOpen, label: "Secure Evidence Management" },
];

export default function BrandingPanel() {
    return (
        <aside
            aria-label="CrimeVerse AI platform overview"
            className="w-full lg:w-[40%] flex flex-col justify-between py-2 sm:py-4 px-1 sm:px-3 relative overflow-hidden shrink-0"
        >
            <div>
                {/* Police Shield Crest & Platform Identity */}
                <div className="flex items-center gap-3.5 mb-4 sm:mb-6 lg:mb-7">
                    <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center p-0.5 shadow-[0_0_24px_rgba(14,165,233,0.4)] shrink-0">
                        <svg className="w-full h-full" viewBox="0 0 100 115" fill="none" aria-hidden="true">
                            <defs>
                                <linearGradient id="cvShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#1e3a8a" />
                                    <stop offset="50%" stopColor="#0f172a" />
                                    <stop offset="100%" stopColor="#1e40af" />
                                </linearGradient>
                                <linearGradient id="cvBorderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#93c5fd" />
                                    <stop offset="50%" stopColor="#38bdf8" />
                                    <stop offset="100%" stopColor="#e0f2fe" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M50 5 L88 22 C88 65 72 98 50 110 C28 98 12 65 12 22 Z"
                                fill="url(#cvShieldGrad)"
                                stroke="url(#cvBorderGrad)"
                                strokeWidth="3"
                            />
                            <path
                                d="M50 12 L82 26 C82 62 68 91 50 102 C32 91 18 62 18 26 Z"
                                fill="none"
                                stroke="#38bdf8"
                                strokeWidth="1"
                                strokeDasharray="3 2"
                                opacity="0.65"
                            />
                            <path d="M40 24 L44 17 L50 22 L56 17 L60 24 Z" fill="#e0f2fe" opacity="0.9" />
                            <circle cx="50" cy="52" r="17" fill="#172554" stroke="#60a5fa" strokeWidth="1.5" />
                            <polygon
                                points="50,39 53.8,47.5 63,47.5 55.6,53 58.4,62 50,56.5 41.6,62 44.4,53 37,47.5 46.2,47.5"
                                fill="#f8fafc"
                            />
                            <path
                                d="M27 52 C27 72 38 86 50 91 C62 86 73 72 73 52"
                                stroke="#60a5fa"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                fill="none"
                                opacity="0.85"
                            />
                            <path
                                d="M32 69 C38 78 62 78 68 69"
                                stroke="#38bdf8"
                                strokeWidth="2"
                                strokeLinecap="round"
                                fill="none"
                            />
                        </svg>
                    </div>
                    <div>
                        <div className="text-xl sm:text-[26px] font-black tracking-tight flex items-center gap-1.5 text-white leading-none">
                            <span>CrimeVerse</span>
                            <span className="text-[#38BDF8] font-extrabold">AI</span>
                        </div>
                        <div className="text-[11.5px] sm:text-[13px] font-medium tracking-wide text-slate-300 mt-1">
                            State Police Intelligence Platform
                        </div>
                    </div>
                </div>

                {/* Main Headline */}
                <div className="mb-3">
                    <h1 className="text-2xl sm:text-3xl lg:text-[34px] xl:text-[36px] font-extrabold tracking-tight text-white leading-[1.15]">
                        Smarter Investigation.
                    </h1>
                    <h2 className="text-2xl sm:text-3xl lg:text-[34px] xl:text-[36px] font-extrabold tracking-tight text-[#00D2FF] leading-[1.15]">
                        Safer Society.
                    </h2>
                </div>

                {/* Description */}
                <p className="text-[12.5px] sm:text-[13.5px] text-slate-300/90 leading-relaxed max-w-md mb-4 sm:mb-6">
                    AI-powered intelligence, real-time analytics and connected insights for a safer tomorrow.
                </p>

                {/* 4 Shared Feature Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 lg:gap-3 mb-4 lg:mb-5">
                    {FEATURES.map(({ icon: Icon, label }) => (
                        <div
                            key={label}
                            className="flex items-center gap-3 rounded-xl px-2.5 py-1.5 bg-blue-950/45 border border-sky-400/15 backdrop-blur-[2px]"
                        >
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/40 to-blue-800/75 border border-sky-400/50 flex items-center justify-center text-sky-300 shadow-[0_0_14px_rgba(56,189,248,0.3)] shrink-0">
                                <Icon size={16} aria-hidden="true" />
                            </div>
                            <span className="text-[12.5px] sm:text-[13.5px] font-medium text-slate-100">{label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Bottom Artwork: Nighttime Skyline + Glowing Digital Map of India + Police Officer Silhouette */}
            <div className="hidden sm:flex relative mt-auto pt-2 min-h-[168px] lg:min-h-[195px] overflow-hidden rounded-2xl items-end border border-sky-400/10 bg-[#04102B]/55">
                <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    viewBox="0 0 560 220"
                    preserveAspectRatio="xMidYMax slice"
                    aria-hidden="true"
                >
                    <defs>
                        <radialGradient id="cvMapGlow" cx="68%" cy="55%" r="45%">
                            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.42" />
                            <stop offset="65%" stopColor="#1d4ed8" stopOpacity="0.14" />
                            <stop offset="100%" stopColor="#040e22" stopOpacity="0" />
                        </radialGradient>
                        <linearGradient id="cvWaterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#0c4a6e" stopOpacity="0.45" />
                            <stop offset="100%" stopColor="#030a1c" stopOpacity="0.95" />
                        </linearGradient>
                    </defs>

                    <rect x="0" y="0" width="560" height="220" fill="url(#cvMapGlow)" />

                    {/* Connected Network Mesh Lines */}
                    <g stroke="#38bdf8" strokeWidth="0.85" opacity="0.42">
                        <line x1="255" y1="62" x2="318" y2="34" />
                        <line x1="318" y1="34" x2="386" y2="55" />
                        <line x1="386" y1="55" x2="438" y2="82" />
                        <line x1="318" y1="34" x2="365" y2="96" />
                        <line x1="365" y1="96" x2="438" y2="82" />
                        <line x1="278" y1="108" x2="365" y2="96" />
                        <line x1="365" y1="96" x2="410" y2="132" />
                        <line x1="410" y1="132" x2="462" y2="102" />
                        <line x1="292" y1="145" x2="365" y2="96" />
                        <line x1="292" y1="145" x2="388" y2="176" />
                        <line x1="365" y1="96" x2="388" y2="176" />
                    </g>

                    {/* Illuminating Skyline Silhouette */}
                    <g fill="#081b44" opacity="0.92">
                        <rect x="18" y="128" width="22" height="58" />
                        <rect x="44" y="106" width="26" height="80" />
                        <rect x="74" y="118" width="20" height="68" />
                        <rect x="98" y="88" width="28" height="98" />
                        <rect x="130" y="114" width="22" height="72" />
                        <rect x="156" y="72" width="26" height="114" />
                        <polygon points="169,54 176,72 162,72" fill="#0c265e" />
                        <rect x="188" y="96" width="32" height="90" />
                        <rect x="224" y="120" width="24" height="66" />
                        <rect x="252" y="92" width="28" height="94" />
                        <rect x="284" y="115" width="22" height="71" />
                        <rect x="466" y="102" width="26" height="84" />
                        <rect x="496" y="122" width="24" height="64" />
                        <rect x="524" y="110" width="26" height="76" />
                    </g>

                    {/* Skyline Window Lights */}
                    <g fill="#60a5fa" opacity="0.55">
                        <rect x="50" y="114" width="3" height="3" />
                        <rect x="58" y="114" width="3" height="3" />
                        <rect x="50" y="124" width="3" height="3" />
                        <rect x="104" y="96" width="3" height="3" />
                        <rect x="112" y="96" width="3" height="3" />
                        <rect x="104" y="106" width="3" height="3" />
                        <rect x="112" y="116" width="3" height="3" />
                        <rect x="164" y="84" width="3" height="3" />
                        <rect x="172" y="84" width="3" height="3" />
                        <rect x="164" y="94" width="3" height="3" />
                        <rect x="196" y="106" width="4" height="3" />
                        <rect x="206" y="106" width="4" height="3" />
                        <rect x="260" y="102" width="3" height="3" />
                        <rect x="268" y="102" width="3" height="3" />
                        <rect x="474" y="112" width="3" height="3" />
                        <rect x="502" y="130" width="3" height="3" />
                    </g>

                    <rect x="0" y="186" width="560" height="34" fill="url(#cvWaterGrad)" />

                    {/* Glowing Digital Outline & Connected Mesh of India */}
                    <g transform="translate(306, 22)">
                        <path
                            d="M66,8 L84,12 L94,28 L82,42 L104,56 L122,60 L146,56 L160,64 L154,78 L168,84 L162,98 L142,92 L124,104 L112,126 L88,154 L76,184 L66,182 L54,152 L40,126 L38,108 L18,98 L8,82 L24,70 L18,52 L42,40 L52,20 Z"
                            fill="rgba(14,165,233,0.16)"
                            stroke="#38bdf8"
                            strokeWidth="2.2"
                            strokeLinejoin="round"
                        />
                        <g stroke="#7dd3fc" strokeWidth="1" opacity="0.78">
                            <line x1="68" y1="26" x2="62" y2="56" />
                            <line x1="62" y1="56" x2="96" y2="68" />
                            <line x1="96" y1="68" x2="144" y2="72" />
                            <line x1="62" y1="56" x2="36" y2="82" />
                            <line x1="36" y1="82" x2="72" y2="108" />
                            <line x1="96" y1="68" x2="72" y2="108" />
                            <line x1="72" y1="108" x2="96" y2="128" />
                            <line x1="72" y1="108" x2="66" y2="152" />
                            <line x1="66" y1="152" x2="74" y2="176" />
                            <line x1="96" y1="128" x2="74" y2="176" />
                        </g>
                        {[
                            [68, 26], [62, 56], [96, 68], [144, 72],
                            [36, 82], [72, 108], [96, 128], [66, 152], [74, 176],
                        ].map(([cx, cy], idx) => (
                            <g key={idx}>
                                <circle cx={cx} cy={cy} r="5.5" fill="#38bdf8" opacity="0.28" />
                                <circle cx={cx} cy={cy} r="2.4" fill="#e0f2fe" />
                            </g>
                        ))}
                    </g>

                    {/* Rear-Facing Police Officer Silhouette */}
                    <g transform="translate(24, 52)">
                        <path
                            d="M28,168 L36,112 C40,94 60,84 82,82 L94,82 L106,82 C128,84 148,94 152,112 L160,168 Z"
                            fill="#091a3e"
                            stroke="#1e40af"
                            strokeWidth="1.5"
                        />
                        <path d="M52,92 L94,86 L136,92 L134,104 L94,98 L54,104 Z" fill="#0f295c" />
                        <rect x="86" y="72" width="16" height="14" rx="4" fill="#1e293b" />
                        <ellipse cx="94" cy="54" rx="22" ry="24" fill="#0f172a" />
                        <path d="M68,42 L120,42 L114,24 C104,19 84,19 74,24 Z" fill="#0f2554" stroke="#38bdf8" strokeWidth="1" />
                        <path d="M68,42 L120,42 L118,48 L70,48 Z" fill="#071330" />
                        <circle cx="94" cy="31" r="3" fill="#93c5fd" opacity="0.85" />
                        <text
                            x="94"
                            y="128"
                            textAnchor="middle"
                            fill="#93c5fd"
                            fontSize="16"
                            fontWeight="800"
                            letterSpacing="2.5"
                            opacity="0.92"
                        >
                            POLICE
                        </text>
                    </g>
                </svg>
            </div>
        </aside>
    );
}
