import React from "react";
import BrandingPanel from "./BrandingPanel";

export default function AuthLayout({
    ariaLabel,
    existingSession,
    onContinueToDashboard,
    onLogout,
    children,
}) {
    return (
        <div
            className="w-full min-h-screen bg-gradient-to-br from-[#040E22] via-[#071636] to-[#0A2250] text-slate-100 flex items-center justify-center py-4 sm:py-6 px-3 sm:px-6 lg:px-8 relative overflow-x-hidden font-sans"
            style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
        >
            {/* Subtle Static Tech Background Glows & Grid */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
                <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-sky-500/15 blur-[120px]" />
                <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-600/20 blur-[120px]" />
                <div
                    className="absolute inset-0 opacity-[0.045]"
                    style={{
                        backgroundImage: "radial-gradient(#38bdf8 1px, transparent 1px)",
                        backgroundSize: "30px 30px",
                    }}
                />
            </div>

            <main className="w-full max-w-[1320px] flex flex-col lg:flex-row items-stretch justify-between gap-5 lg:gap-8 z-10 my-auto">
                {/* Shared Left Branding Panel (~40% Desktop) */}
                <BrandingPanel />

                {/* Right Authentication White Card (~60% Desktop) */}
                <section
                    aria-label={ariaLabel}
                    className="w-full lg:w-[60%] bg-white rounded-[26px] sm:rounded-[32px] shadow-[0_25px_70px_rgba(0,0,0,0.45)] border border-slate-100 px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-8 flex flex-col justify-center text-slate-900"
                >
                    {existingSession && (
                        <div className="mb-4 p-3 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-slate-50 border-slate-200">
                            <div className="text-[12px] text-slate-800">
                                Signed in as: <strong>{existingSession.full_name}</strong> ({existingSession.role})
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={onContinueToDashboard}
                                    className="py-1.5 px-3 rounded-lg text-[11.5px] font-semibold text-white bg-blue-600 hover:bg-blue-700 cursor-pointer"
                                >
                                    Continue to Dashboard
                                </button>
                                <button
                                    type="button"
                                    onClick={onLogout}
                                    className="py-1.5 px-3 rounded-lg text-[11.5px] font-medium border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                >
                                    Log Out
                                </button>
                            </div>
                        </div>
                    )}

                    {children}
                </section>
            </main>
        </div>
    );
}
