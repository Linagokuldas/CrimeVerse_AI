import React, { useEffect, useRef, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Landmark,
    Loader2,
    Mail,
    Shield,
    ShieldCheck,
    User as UserIcon,
    UserPlus,
} from "lucide-react";
import PasswordInput from "./PasswordInput";
import PasswordRequirements from "./PasswordRequirements";
import GoogleAuthButton from "./GoogleAuthButton";
import {
    DEFAULT_STATIONS,
    evaluatePasswordChecks,
    validateAllSignupFields,
    validateSignupField,
} from "./authUtils";

export default function SignupPage({
    regions = [],
    resolveRegion,
    RegionPickerComponent,
    onNavigateLogin,
    onGoogleAuth,
    toast,
}) {
    const [fullName, setFullName] = useState("");
    const [badgeNumber, setBadgeNumber] = useState("");
    const [email, setEmail] = useState("");
    const [station, setStation] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPass, setShowPass] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [loading, setLoading] = useState(false);
    const [formError, setFormError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [pendingAccount, setPendingAccount] = useState(null);
    const submittingRef = useRef(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            if (params.get("pending") === "1") {
                setPendingAccount({
                    full_name: params.get("name") || "Officer",
                    email: params.get("email") || "",
                    badge_number: "Pending Assignment",
                    station: "State Police HQ",
                    role: "officer",
                    verification_status: "Pending Verification",
                });
                window.history.replaceState(null, "", "/signup");
            }
        }
    }, []);

    const formValues = {
        fullName,
        badgeNumber,
        email,
        station,
        username,
        password,
        confirmPassword,
    };

    const checks = evaluatePasswordChecks(password, username, email, confirmPassword);
    const stationChoices = Array.from(new Set([...(regions || []), ...DEFAULT_STATIONS]));

    const clearFieldError = (field) => {
        if (fieldErrors[field]) {
            setFieldErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
        if (formError) setFormError("");
    };

    const handleBlurValidate = (field) => {
        const msg = validateSignupField(field, formValues);
        setFieldErrors((prev) => {
            if (!msg) {
                if (!prev[field]) return prev;
                const next = { ...prev };
                delete next[field];
                return next;
            }
            return { ...prev, [field]: msg };
        });
    };

    const handleSubmit = async (e) => {
        e && e.preventDefault();
        if (submittingRef.current || loading) return;

        setFormError("");
        const errors = validateAllSignupFields(formValues);
        if (Object.keys(errors).length > 0) {
            setFieldErrors(errors);
            setFormError(Object.values(errors)[0]);
            return;
        }

        submittingRef.current = true;
        setLoading(true);
        try {
            const normalizedStation = resolveRegion ? await resolveRegion(station.trim()) : station.trim();
            const resp = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    full_name: fullName.trim(),
                    badge_number: badgeNumber.trim(),
                    email: email.trim().toLowerCase(),
                    station: normalizedStation || station.trim(),
                    username: username.trim().toLowerCase(),
                    password,
                    confirm_password: confirmPassword,
                }),
            });

            const payload = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                const detail = payload.detail || "Officer account registration failed.";
                setFormError(detail);
                const dLow = detail.toLowerCase();
                if (dLow.includes("email")) setFieldErrors((p) => ({ ...p, email: detail }));
                else if (dLow.includes("username")) setFieldErrors((p) => ({ ...p, username: detail }));
                else if (dLow.includes("badge")) setFieldErrors((p) => ({ ...p, badgeNumber: detail }));
                else if (dLow.includes("station")) setFieldErrors((p) => ({ ...p, station: detail }));
                else if (dLow.includes("password")) setFieldErrors((p) => ({ ...p, password: detail }));
                return;
            }

            const isPending = Boolean(payload.pending_verification);
            toast && toast(isPending
                ? "Account registration submitted — Pending Verification."
                : "Account created successfully. You can now log in."
            );
            setPendingAccount({
                full_name: payload.user?.full_name || fullName.trim(),
                badge_number: payload.user?.badge_number || badgeNumber.trim(),
                email: payload.user?.email || email.trim().toLowerCase(),
                station: payload.user?.station || station.trim(),
                username: payload.user?.username || username.trim().toLowerCase(),
                role: payload.user?.role || "officer",
                verification_status: payload.user?.verification_status || (isPending ? "Pending Verification" : "Active"),
                pending_verification: isPending,
            });
        } catch {
            setFormError("Unable to reach authentication server. Please verify backend connectivity.");
        } finally {
            setLoading(false);
            submittingRef.current = false;
        }
    };

    const confirmHelper =
        confirmPassword.length > 0
            ? password === confirmPassword
                ? { text: "Passwords match", className: "text-emerald-600" }
                : { text: "Passwords do not match", className: "text-rose-600" }
            : null;

    // Registration Confirmation Screen (after signup)
    if (pendingAccount) {
        const isPending = Boolean(pendingAccount.pending_verification);
        return (
            <div className="flex flex-col flex-1 max-w-md mx-auto w-full justify-center py-4 text-center">
                <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-4 shadow-xs ${
                    isPending
                        ? "bg-amber-50 border-amber-200 text-amber-600"
                        : "bg-emerald-50 border-emerald-200 text-emerald-600"
                }`}>
                    {isPending ? <Clock size={28} aria-hidden="true" /> : <CheckCircle2 size={28} aria-hidden="true" />}
                </div>
                <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold mx-auto mb-2.5 ${
                    isPending ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                }`}>
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>{pendingAccount.verification_status}</span>
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    {isPending ? "Verification Pending" : "Account Created"}
                </h2>
                <p className="text-[13px] text-slate-600 mt-1.5 mb-5 leading-relaxed">
                    {isPending
                        ? "Your officer registration request has been recorded securely. An authorized State Police Administrator must verify your badge and jurisdiction before module access is enabled."
                        : "Your account has been created and activated. Click below to sign in to CrimeVerse AI with your credentials."}
                </p>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left text-xs space-y-2 mb-5">
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500 font-medium">Full Name</span>
                        <span className="text-slate-900 font-semibold">{pendingAccount.full_name}</span>
                    </div>
                    {pendingAccount.username && (
                        <div className="flex justify-between gap-2">
                            <span className="text-slate-500 font-medium">Username</span>
                            <span className="text-slate-900 font-semibold">{pendingAccount.username}</span>
                        </div>
                    )}
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500 font-medium">Badge Number</span>
                        <span className="text-slate-900 font-semibold">{pendingAccount.badge_number}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500 font-medium">Email</span>
                        <span className="text-slate-900 font-semibold truncate">{pendingAccount.email}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500 font-medium">Station / Region</span>
                        <span className="text-slate-900 font-semibold">{pendingAccount.station}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                        <span className="text-slate-500 font-medium">Assigned Role</span>
                        <span className="text-blue-700 font-bold uppercase text-[11px]">{pendingAccount.role}</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onNavigateLogin}
                    className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-[#0A58CA] via-[#0D6EFD] to-[#0052CC] hover:from-[#094DB3] hover:to-[#0043A8]"
                >
                    <CheckCircle2 size={17} aria-hidden="true" />
                    <span>{isPending ? "Return to Login" : "Proceed to Login"}</span>
                </button>
            </div>
        );
    }

    const inputBaseClass = (err) =>
        `w-full pl-10 pr-3.5 py-2.5 text-[13px] rounded-xl border bg-slate-50/60 focus:bg-white focus:ring-2 outline-none transition-all text-slate-800 placeholder-slate-400 ${
            err
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
        }`;

    return (
        <div className="flex flex-col flex-1 max-w-lg mx-auto w-full justify-center py-1">
            {/* Top Centered Icon & Title (matching Sign Up Reference) */}
            <div className="flex flex-col items-center text-center mb-4">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-2 shadow-2xs">
                    <UserPlus size={22} className="text-blue-600" aria-hidden="true" />
                </div>
                <h2 className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight leading-tight">
                    Create Account
                </h2>
                <p className="text-[12.5px] sm:text-[13px] text-slate-500 mt-1">
                    Join CrimeVerse AI for advanced police intelligence.
                </p>
            </div>

            {/* Form Alert */}
            {formError && (
                <div
                    role="alert"
                    className="mb-3 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 border bg-rose-50 border-rose-200 text-rose-700"
                >
                    <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                </div>
            )}

            {/* Single-Column Stacked 7 Fields (matching Sign Up Reference) */}
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2.5">
                {/* 1. Full Name * */}
                <div>
                    <label htmlFor="signup-fullname" className="sr-only">
                        Full Name *
                    </label>
                    <div className="relative">
                        <UserIcon
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            id="signup-fullname"
                            name="fullName"
                            type="text"
                            placeholder="Full Name *"
                            value={fullName}
                            onChange={(e) => {
                                setFullName(e.target.value);
                                clearFieldError("fullName");
                            }}
                            onBlur={() => handleBlurValidate("fullName")}
                            disabled={loading}
                            autoFocus
                            autoComplete="name"
                            required
                            aria-invalid={Boolean(fieldErrors.fullName)}
                            className={inputBaseClass(fieldErrors.fullName)}
                        />
                    </div>
                    {fieldErrors.fullName && (
                        <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1 pl-1">
                            {fieldErrors.fullName}
                        </p>
                    )}
                </div>

                {/* 2. Police Badge Number * */}
                <div>
                    <label htmlFor="signup-badge" className="sr-only">
                        Police Badge Number *
                    </label>
                    <div className="relative">
                        <Shield
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            id="signup-badge"
                            name="badgeNumber"
                            type="text"
                            placeholder="Police Badge Number *"
                            value={badgeNumber}
                            onChange={(e) => {
                                setBadgeNumber(e.target.value);
                                clearFieldError("badgeNumber");
                            }}
                            onBlur={() => handleBlurValidate("badgeNumber")}
                            disabled={loading}
                            autoComplete="off"
                            required
                            aria-invalid={Boolean(fieldErrors.badgeNumber)}
                            className={inputBaseClass(fieldErrors.badgeNumber)}
                        />
                    </div>
                    {fieldErrors.badgeNumber && (
                        <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1 pl-1">
                            {fieldErrors.badgeNumber}
                        </p>
                    )}
                </div>

                {/* 3. Official Email Address * */}
                <div>
                    <label htmlFor="signup-email" className="sr-only">
                        Official Email Address *
                    </label>
                    <div className="relative">
                        <Mail
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            id="signup-email"
                            name="email"
                            type="email"
                            placeholder="Official Email Address *"
                            value={email}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                clearFieldError("email");
                            }}
                            onBlur={() => handleBlurValidate("email")}
                            disabled={loading}
                            autoComplete="email"
                            required
                            aria-invalid={Boolean(fieldErrors.email)}
                            className={inputBaseClass(fieldErrors.email)}
                        />
                    </div>
                    {fieldErrors.email && (
                        <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1 pl-1">
                            {fieldErrors.email}
                        </p>
                    )}
                </div>

                {/* 4. Station / Region * */}
                <div onBlur={() => handleBlurValidate("station")}>
                    <label htmlFor="signup-station" className="sr-only">
                        Station / Region *
                    </label>
                    <div className="relative">
                        <Landmark
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
                            aria-hidden="true"
                        />
                        {RegionPickerComponent ? (
                            <RegionPickerComponent
                                id="signup-station"
                                regions={stationChoices}
                                value={station}
                                onChange={(v) => {
                                    setStation(v);
                                    clearFieldError("station");
                                }}
                                placeholder="Station / Region *"
                                inputClassName={`w-full pl-10 pr-8 py-2.5 text-[13px] rounded-xl border bg-slate-50/60 focus:bg-white focus:ring-2 outline-none transition-all text-slate-800 placeholder-slate-400 ${
                                    fieldErrors.station
                                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                        : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                                }`}
                            />
                        ) : (
                            <input
                                id="signup-station"
                                name="station"
                                type="text"
                                placeholder="Station / Region *"
                                value={station}
                                onChange={(e) => {
                                    setStation(e.target.value);
                                    clearFieldError("station");
                                }}
                                disabled={loading}
                                required
                                className={inputBaseClass(fieldErrors.station)}
                            />
                        )}
                    </div>
                    {fieldErrors.station && (
                        <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1 pl-1">
                            {fieldErrors.station}
                        </p>
                    )}
                </div>

                {/* 5. Username * */}
                <div>
                    <label htmlFor="signup-username" className="sr-only">
                        Username *
                    </label>
                    <div className="relative">
                        <UserIcon
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            id="signup-username"
                            name="username"
                            type="text"
                            placeholder="Username *"
                            value={username}
                            onChange={(e) => {
                                setUsername(e.target.value);
                                clearFieldError("username");
                            }}
                            onBlur={() => handleBlurValidate("username")}
                            disabled={loading}
                            autoComplete="username"
                            required
                            aria-invalid={Boolean(fieldErrors.username)}
                            className={inputBaseClass(fieldErrors.username)}
                        />
                    </div>
                    {fieldErrors.username && (
                        <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1 pl-1">
                            {fieldErrors.username}
                        </p>
                    )}
                </div>

                {/* 6. Password * */}
                <PasswordInput
                    id="signup-password"
                    label="Password *"
                    placeholder="Password *"
                    value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError("password");
                    }}
                    onBlur={() => handleBlurValidate("password")}
                    show={showPass}
                    onToggleShow={() => setShowPass((v) => !v)}
                    disabled={loading}
                    autoComplete="new-password"
                    error={fieldErrors.password}
                    required
                />

                {/* 7. Confirm Password * */}
                <PasswordInput
                    id="signup-confirm-password"
                    label="Confirm Password *"
                    placeholder="Confirm Password *"
                    value={confirmPassword}
                    onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError("confirmPassword");
                    }}
                    onBlur={() => handleBlurValidate("confirmPassword")}
                    show={showConfirm}
                    onToggleShow={() => setShowConfirm((v) => !v)}
                    disabled={loading}
                    autoComplete="new-password"
                    error={fieldErrors.confirmPassword}
                    helper={confirmHelper}
                    required
                />

                {/* Live Password Requirements & Strength Card */}
                <div className="my-1">
                    <PasswordRequirements checks={checks} />
                </div>

                {/* Create Account Button */}
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-[#0A58CA] via-[#0D6EFD] to-[#0052CC] hover:from-[#094DB3] hover:to-[#0043A8] focus:outline-none focus:ring-2 focus:ring-blue-400 active:scale-[0.99] disabled:opacity-70"
                >
                    {loading ? (
                        <>
                            <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                            <span>Submitting Registration…</span>
                        </>
                    ) : (
                        <>
                            <UserPlus size={17} aria-hidden="true" />
                            <span>Create Account</span>
                        </>
                    )}
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3 my-1">
                    <div className="flex-1 h-px bg-slate-200" />
                    <span className="text-xs text-slate-400 font-medium">or continue with</span>
                    <div className="flex-1 h-px bg-slate-200" />
                </div>

                {/* Sign Up with Google */}
                <GoogleAuthButton
                    label="Sign Up with Google"
                    onClick={onGoogleAuth}
                    disabled={loading}
                />

                {/* Footer Link to Login Page */}
                <div className="text-center text-xs text-slate-500 mt-1">
                    Already have an account?{" "}
                    <button
                        type="button"
                        onClick={onNavigateLogin}
                        className="text-blue-600 font-bold hover:underline focus:outline-none focus:ring-2 focus:ring-blue-200 rounded px-0.5 cursor-pointer"
                    >
                        Login
                    </button>
                </div>
            </form>
        </div>
    );
}
