import React, { useState } from "react";
import { KeyRound, Mail } from "lucide-react";

export default function ForgotPassword({
    open,
    onClose,
    onResetComplete,
    ModalComponent,
    FieldComponent,
    BtnComponent,
    themeTokens,
    inputStyleObj,
    toast,
}) {
    const [step, setStep] = useState(1);
    const [ident, setIdent] = useState("");
    const [token, setToken] = useState("");
    const [newPass, setNewPass] = useState("");
    const [confirmPass, setConfirmPass] = useState("");
    const [error, setError] = useState("");
    const [statusMsg, setStatusMsg] = useState("");
    const [submitting, setSubmitting] = useState(false);

    if (!open || !ModalComponent || !FieldComponent || !BtnComponent) return null;

    const resetModalState = () => {
        setStep(1);
        setIdent("");
        setToken("");
        setNewPass("");
        setConfirmPass("");
        setError("");
        setStatusMsg("");
    };

    const handleClose = () => {
        resetModalState();
        onClose();
    };

    const handleRequestToken = async () => {
        setError("");
        setStatusMsg("");
        if (!ident.trim()) {
            setError("Please enter your registered police email address or username.");
            return;
        }
        setSubmitting(true);
        try {
            const resp = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email_or_username: ident.trim() }),
            });
            const res = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                setError(res.detail || "Unable to process password recovery request.");
                return;
            }
            if (res.dev_reset_token) {
                setToken(res.dev_reset_token);
                setStatusMsg("Reset token issued for active account. Enter your new strong password below.");
            } else {
                setStatusMsg(res.message || "If an active account matches, recovery instructions have been dispatched.");
            }
            setStep(2);
        } catch {
            setError("Failed to connect to authentication server for password reset.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmitReset = async () => {
        setError("");
        setStatusMsg("");
        if (!token.trim()) {
            setError("Reset token is required.");
            return;
        }
        if (!newPass) {
            setError("New password is required.");
            return;
        }
        if (newPass !== confirmPass) {
            setError("Passwords do not match.");
            return;
        }
        setSubmitting(true);
        try {
            const resp = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token: token.trim(),
                    new_password: newPass,
                    confirm_password: confirmPass,
                }),
            });
            const res = await resp.json().catch(() => ({}));
            if (!resp.ok) {
                setError(res.detail || "Password reset failed.");
                return;
            }
            toast && toast("Password reset successful! Please sign in with your new password.");
            resetModalState();
            onResetComplete && onResetComplete();
            onClose();
        } catch {
            setError("Network error while resetting password.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <ModalComponent title="Officer Account Password Recovery" onClose={handleClose}>
            {error && (
                <div
                    role="alert"
                    className="mb-3 px-3 py-2 rounded-lg text-[11.5px] border"
                    style={{ background: "#FDECEC", borderColor: "#FEB2B2", color: themeTokens.danger }}
                >
                    {error}
                </div>
            )}
            {statusMsg && (
                <div
                    role="status"
                    className="mb-3 px-3 py-2 rounded-lg text-[11.5px] border"
                    style={{ background: "#E6FFFA", borderColor: "#81E6D9", color: themeTokens.success }}
                >
                    {statusMsg}
                </div>
            )}

            {step === 1 ? (
                <div className="flex flex-col gap-3">
                    <p className="text-[12px]" style={{ color: themeTokens.inkSoft }}>
                        Enter your registered police email address or username. Only verified active accounts can issue a single-use 15-minute reset token.
                    </p>
                    <FieldComponent label="Email Address or Username">
                        <input
                            style={inputStyleObj}
                            placeholder="e.g. officer@police.gov.in"
                            value={ident}
                            onChange={(e) => setIdent(e.target.value)}
                            disabled={submitting}
                            autoFocus
                        />
                    </FieldComponent>
                    <div className="flex justify-end gap-2 mt-2">
                        <BtnComponent variant="ghost" onClick={handleClose} disabled={submitting}>
                            Cancel
                        </BtnComponent>
                        <BtnComponent icon={Mail} onClick={handleRequestToken} disabled={submitting}>
                            {submitting ? "Requesting…" : "Request Reset Token"}
                        </BtnComponent>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    <p className="text-[12px]" style={{ color: themeTokens.inkSoft }}>
                        Provide your single-use cryptographic reset token and choose a new strong password (12+ chars with upper, lower, number, and symbol).
                    </p>
                    <FieldComponent label="Reset Token *">
                        <input
                            style={inputStyleObj}
                            placeholder="Paste single-use token here"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            disabled={submitting}
                        />
                    </FieldComponent>
                    <FieldComponent label="New Password * (Min 12 chars, upper, lower, num, spec)">
                        <input
                            type="password"
                            style={inputStyleObj}
                            placeholder="Enter new strong password"
                            value={newPass}
                            onChange={(e) => setNewPass(e.target.value)}
                            disabled={submitting}
                        />
                    </FieldComponent>
                    <FieldComponent label="Confirm New Password *">
                        <input
                            type="password"
                            style={inputStyleObj}
                            placeholder="Repeat new password"
                            value={confirmPass}
                            onChange={(e) => setConfirmPass(e.target.value)}
                            disabled={submitting}
                        />
                    </FieldComponent>
                    <div className="flex justify-end gap-2 mt-2">
                        <BtnComponent variant="ghost" onClick={handleClose} disabled={submitting}>
                            Cancel
                        </BtnComponent>
                        <BtnComponent icon={KeyRound} onClick={handleSubmitReset} disabled={submitting}>
                            {submitting ? "Updating…" : "Reset Password & Revoke Sessions"}
                        </BtnComponent>
                    </div>
                </div>
            )}
        </ModalComponent>
    );
}
