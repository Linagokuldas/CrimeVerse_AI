import React, { useEffect, useState } from "react";
import AuthLayout from "./AuthLayout";
import LoginPage from "./LoginPage";
import SignupPage from "./SignupPage";
import { GoogleConfigModal } from "./GoogleAuthButton";

function resolveAuthRouteFromPath(pathname) {
    const p = (pathname || "").toLowerCase();
    return p.includes("/signup") ? "/signup" : "/login";
}

export default function AuthScreen({
    app,
    onLogin,
    toast,
    existingSession,
    onContinueToDashboard,
    onLogout,
    RegionPickerComponent,
    ModalComponent,
    FieldComponent,
    BtnComponent,
    themeTokens,
    inputStyleObj,
    rolesConst,
}) {
    const [route, setRoute] = useState(() =>
        typeof window !== "undefined" ? resolveAuthRouteFromPath(window.location.pathname) : "/login"
    );
    const [showGoogleModal, setShowGoogleModal] = useState(false);
    const { data, resolveRegion } = app;

    useEffect(() => {
        if (typeof window !== "undefined") {
            const p = window.location.pathname.toLowerCase();
            if (p === "/" || p === "") {
                window.history.replaceState(null, "", "/login");
                setRoute("/login");
            }
        }
        const onPopState = () => {
            setRoute(resolveAuthRouteFromPath(window.location.pathname));
        };
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    const navigateRoute = (targetRoute) => {
        const clean = targetRoute === "/signup" ? "/signup" : "/login";
        setRoute(clean);
        if (typeof window !== "undefined" && window.location.pathname.toLowerCase() !== clean) {
            window.history.pushState(null, "", clean);
        }
    };

    const handleCompleteLogin = (userData) => {
        if (typeof window !== "undefined") {
            window.history.replaceState(null, "", "/");
        }
        onLogin(userData);
    };

    const handleGoogleAuth = async () => {
        try {
            const resp = await fetch("/api/auth/google");
            const res = await resp.json().catch(() => ({}));
            if (res.status === "unconfigured") {
                setShowGoogleModal(true);
            } else if (res.auth_url) {
                window.location.href = res.auth_url;
            } else {
                setShowGoogleModal(true);
            }
        } catch {
            toast && toast("Failed to initialize Google Authentication.");
        }
    };

    const isSignupRoute = route === "/signup";

    return (
        <AuthLayout
            ariaLabel={isSignupRoute ? "Officer Registration" : "Officer Sign In"}
            existingSession={existingSession}
            onContinueToDashboard={onContinueToDashboard}
            onLogout={onLogout}
        >
            {isSignupRoute ? (
                <SignupPage
                    regions={data.regions}
                    resolveRegion={resolveRegion}
                    RegionPickerComponent={RegionPickerComponent}
                    onNavigateLogin={() => navigateRoute("/login")}
                    onGoogleAuth={handleGoogleAuth}
                    toast={toast}
                />
            ) : (
                <LoginPage
                    onLoginSuccess={handleCompleteLogin}
                    onNavigateSignup={() => navigateRoute("/signup")}
                    onGoogleAuth={handleGoogleAuth}
                    toast={toast}
                    ModalComponent={ModalComponent}
                    FieldComponent={FieldComponent}
                    BtnComponent={BtnComponent}
                    themeTokens={themeTokens}
                    inputStyleObj={inputStyleObj}
                    rolesConst={rolesConst}
                />
            )}

            <GoogleConfigModal
                open={showGoogleModal}
                onClose={() => setShowGoogleModal(false)}
                ModalComponent={ModalComponent}
                BtnComponent={BtnComponent}
                themeTokens={themeTokens}
            />
        </AuthLayout>
    );
}
