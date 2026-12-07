import React from "react";
import { Check, ShieldCheck } from "lucide-react";

export default function PasswordRequirements({ checks }) {
    const items = [
        { met: checks.req1, text: "At least 12 characters." },
        { met: checks.req2, text: "One uppercase & lowercase letter." },
        { met: checks.req3, text: "One number and special character." },
    ];

    const displayLabel = checks.score === 0 ? "Weak" : checks.label;
    const barActiveColors = {
        1: "bg-rose-500",
        2: "bg-amber-500",
        3: "bg-blue-500",
        4: "bg-emerald-600",
    };

    return (
        <div className="bg-[#EDF5FF] border border-[#CFE2FF] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
            {/* Dynamic Requirements Checklist */}
            <div className="flex-1">
                <div className="flex items-center gap-2 font-bold text-xs text-slate-900 mb-2">
                    <span className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                        <ShieldCheck size={13} className="text-white" aria-hidden="true" />
                    </span>
                    <span>Password Requirements:</span>
                </div>
                <ul className="flex flex-col gap-1 text-[11.5px]" aria-label="Password requirements">
                    {items.map((item) => (
                        <li key={item.text} className="flex items-center gap-2">
                            <Check
                                size={14}
                                aria-hidden="true"
                                className={
                                    item.met
                                        ? "text-emerald-600 stroke-[3] shrink-0 transition-colors"
                                        : "text-slate-300 stroke-[2.5] shrink-0 transition-colors"
                                }
                            />
                            <span
                                className={
                                    item.met
                                        ? "text-slate-900 font-medium transition-colors"
                                        : "text-slate-500 transition-colors"
                                }
                            >
                                {item.text}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>

            {/* 4-Segment Strength Indicator */}
            <div className="flex flex-col items-start sm:items-end justify-center min-w-[165px]">
                <span className="text-xs font-semibold text-slate-700 mb-1.5">
                    Password Strength:
                </span>
                <div
                    className="flex items-center gap-1.5 w-40"
                    role="progressbar"
                    aria-label="Password strength"
                    aria-valuemin={0}
                    aria-valuemax={4}
                    aria-valuenow={checks.score}
                    aria-valuetext={checks.score === 0 ? "No password entered" : displayLabel}
                >
                    {[1, 2, 3, 4].map((seg) => {
                        const active = checks.score >= seg;
                        const segClass = active
                            ? barActiveColors[checks.score] || "bg-emerald-600"
                            : "bg-slate-200";
                        return (
                            <div
                                key={seg}
                                className={`h-2 flex-1 rounded-full transition-all duration-300 ${segClass}`}
                            />
                        );
                    })}
                </div>
                <span
                    className="text-xs font-bold mt-1.5 tracking-wide transition-colors duration-300 sm:self-center"
                    style={{ color: checks.score === 0 ? "#94a3b8" : checks.color }}
                >
                    {checks.score === 0 ? "Enter a password" : displayLabel}
                </span>
            </div>
        </div>
    );
}
