import React, { useEffect, useRef, useState } from "react";
import { AlertTriangle, Clock, Loader2, Lock, LogIn, Mail } from "lucide-react";
import PasswordInput from "./PasswordInput";
import GoogleAuthButton from "./GoogleAuthButton";
import ForgotPassword from "./ForgotPassword";

export default function LoginPage({
    onLoginSuccess,
    onNavigateSignup,
    onGoogleAuth,
    toast,
    ModalComponent,
    FieldComponent,
    BtnComponent,
    themeTokens,
    inputStyleObj,
    rolesConst,
}) {
    const [ident, setIdent] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [isPendingBanner, setIsPendingBanner] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [showForgotModal, setShowForgotModal] = useState(false);
    const submittingRef = useRef(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const authErr = params.get("auth_error");
            if (authErr) {
                setErrorMsg(authErr);
                setIsPendingBanner(authErr.toLowerCase().includes("pending verification"));
                window.history.replaceState(null, "", "/login");
            }
        }
    }, []);

    const validateFields = () => {
        const errs = {};
        if (!ident.trim()) errs.ident = "Username or official email address is required.";
        if (!password) errs.password = "Password is required.";
        return errs;
    };

    const handleSubmit = async (e) => {
        e && e.preventDefault();
        if (submittingRef.current || loading) return;

        setErrorMsg("");
        setIsPendingBanner(false);

        const errs = validateFields();
        if (Object.keys(errs).length > 0) {
            setFieldErrors(errs);
            setErrorMsg(Object.values(errs)[0]);
            return;
        }

        submittingRef.current = true;
        setLoading(true);
        try {
            const resp = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username_or_email: ident.trim(),
                    password,
                    remember_me: rememberMe,
                }),
            });

            const res = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                const detail = res.detail || "Authentication failed. Please check your credentials.";
                setErrorMsg(detail);
                setIsPendingBanner(resp.status === 403 && detail.toLowerCase().includes("pending verification"));
                return;
            }

            if (res.session_token) {
                localStorage.setItem("crimeverse_token", res.session_token);
            }

            toast && toast(`Welcome back, ${res.user.full_name || res.user.username}`);
            onLoginSuccess({
                user_id: res.user.id,
                person_id: res.user.id,
                full_name: res.user.full_name || res.user.username,
                badge_number: res.user.badge_number || "",
                station: res.user.station || "State Police HQ",
                username: res.user.username,
                role: res.user.role || (rolesConst ? rolesConst.OFFICER : "officer"),
                email: res.user.email,
            });
        } catch {
            setErrorMsg("Unable to reach authentication server. Please verify backend connectivity.");
        } finally {
            setLoading(false);
            submittingRef.current = false;
        }
    };

    return (
        <div className="flex flex-col flex-1 max-w-md mx-auto w-full justify-center py-2">
            {/* Top Centered Blue Login Pill Badge (matching Login Reference) */}
            <div className="flex justify-center mb-5">
                <div className="inline-flex items-center justify-center gap-2 px-8 py-2.5 rounded-xl bg-gradient-to-r from-[#0A58CA] via-[#0D6EFD] to-[#0052CC] text-white font-bold text-sm shadow-md">
                    <Lock size={16} aria-hidden="true" />
                    <span>Login</span>
                </div>
            </div>

            {/* Heading & Subtitle */}
            <div className="text-center sm:text-left mb-5">
                <h2 className="text-2xl sm:text-[28px] font-extrabold text-slate-900 tracking-tight leading-tight">
                    Welcome Back!
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                    Sign in to continue to CrimeVerse AI
                </p>
            </div>

            {/* Error / Pending Account Alert */}
            {errorMsg && (
                <div
                    role="alert"
                    className={`mb-4 px-3.5 py-2.5 rounded-xl text-xs flex items-start gap-2.5 border ${
                        isPendingBanner
                            ? "bg-amber-50 border-amber-200 text-amber-800"
                            : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}
                >
                    {isPendingBanner ? (
                        <Clock size={16} className="shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
                    ) : (
                        <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{errorMsg}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
                {/* Field 1: Username or Email Address */}
                <div>
                    <label htmlFor="login-ident" className="sr-only">
                        Username or Email Address
                    </label>
                    <div className="relative">
                        <Mail
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            aria-hidden="true"
                        />
                        <input
                            id="login-ident"
                            name="username_or_email"
                            type="text"
                            placeholder="Username or Email Address"
                            value={ident}
                            onChange={(e) => {
                                setIdent(e.target.value);
                                if (fieldErrors.ident) setFieldErrors((p) => ({ ...p, ident: "" }));
                                if (errorMsg) setErrorMsg("");
                            }}
                            disabled={loading}
                            autoComplete="username"
                            required
                            aria-invalid={Boolean(fieldErrors.ident)}
                            className={`w-full pl-10 pr-3.5 py-2.5 text-[13px] rounded-xl border bg-slate-50/60 focus:bg-white focus:ring-2 outline-none transition-all text-slate-800 placeholder-slate-400 ${
                                fieldErrors.ident
                                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                                    : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                            }`}
                            autoFocus
                        />
                    </div>
                    {fieldErrors.ident && (
                        <p role="alert" className="text-[11px] text-rose-600 font-medium mt-1 pl-1">
                            {fieldErrors.ident}
                        </p>
                    )}
                </div>

                {/* Field 2: Password */}
                <PasswordInput
                    id="login-password"
                    label="Password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
                        if (errorMsg) setErrorMsg("");
                    }}
                    show={showPassword}
                    onToggleShow={() => setShowPassword((v) => !v)}
                    disabled={loading}
                    autoComplete="current-password"
                    error={fieldErrors.password}
                    required
                />

                {/* Remember Me + Forgot Password Row */}
                <div className="flex items-center justify-between text-xs pt-0.5">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-600 select-none">
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            disabled={loading}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Remember Me</span>
                    </label>
                    <button
                        type="button"
                        onClick={() => setShowForgotModal(true)}
                        className="font-semibold text-blue-600 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-200 rounded px-0.5 cursor-pointer"
                    >
                        Forgot Password?
                    </button>
                </div>

                {/* Log In Primary Button */}
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-xl font-bold text-sm text-white shadow-md transition-all flex items-center justify-center gap-2 mt-1 cursor-pointer bg-gradient-to-r from-[#0A58CA] via-[#0D6EFD] to-[#0052CC] hover:from-[#094DB3] hover:to-[#0043A8] focus:outline-none focus:ring-2 focus:ring-blue-400 active:scale-[0.99] disabled:opacity-70"
                >
                    {loading ? (
                        <>
                            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                            <span>Authenticating…</span>
                        </>
                    ) : (
                        <>
                            <LogIn size={16} aria-hidden="true" />
                            <span>Log In</span>
                        </>
                    )}
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3 my-1.5">
                    <div className="flex-1 h-px bg-slate-200" />
                    <span className="text-xs text-slate-400 font-medium">or continue with</span>
                    <div className="flex-1 h-px bg-slate-200" />
                </div>

                {/* Continue with Google Button */}
                <GoogleAuthButton
                    label="Continue with Google"
                    onClick={onGoogleAuth}
                    disabled={loading}
                />

                {/* Navigation Footer */}
                <div className="text-center text-xs text-slate-500 mt-2">
                    Don't have an account?{" "}
                    <button
                        type="button"
                        onClick={onNavigateSignup}
                        className="text-blue-600 font-bold hover:underline focus:outline-none focus:ring-2 focus:ring-blue-200 rounded px-0.5 cursor-pointer"
                    >
                        Sign Up
                    </button>
                </div>
            </form>

            {/* Real Password Recovery Modal */}
            <ForgotPassword
                open={showForgotModal}
                onClose={() => setShowForgotModal(false)}
                ModalComponent={ModalComponent}
                FieldComponent={FieldComponent}
                BtnComponent={BtnComponent}
                themeTokens={themeTokens}
                inputStyleObj={inputStyleObj}
                toast={toast}
            />
        </div>
    );
}
