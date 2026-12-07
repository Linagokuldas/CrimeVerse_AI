export const COMMON_PASSWORDS = new Set([
    "password123!",
    "password1234!",
    "admin123456!",
    "police12345!",
    "qwertyuiop123!",
    "crimeverse123!",
    "welcome12345!",
    "letmein12345!",
    "iloveyou1234!",
    "changeme1234!",
    "123456789012!",
    "passw0rd1234!",
]);

export const DEFAULT_STATIONS = [
    "State Police HQ",
    "Bengaluru City Police",
    "Mumbai Police Commissionerate",
    "Delhi Police HQ",
    "Chennai Central Zone",
    "Coimbatore City Police",
    "Hyderabad Cyberabad HQ",
    "Pune Crime Branch",
];

export function evaluatePasswordChecks(password, username, email, confirmPassword) {
    const pStr = password || "";
    const uStr = (username || "").trim().toLowerCase();
    const emPrefix = ((email || "").split("@")[0] || "").trim().toLowerCase();

    const lenOk = pStr.length >= 12 && pStr.length <= 128;
    const upperOk = /[A-Z]/.test(pStr);
    const lowerOk = /[a-z]/.test(pStr);
    const numOk = /[0-9]/.test(pStr);
    const specOk = /[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\/;~`']/.test(pStr);
    const notUser = uStr.length < 3 || !pStr.toLowerCase().includes(uStr);
    const notEm = emPrefix.length < 3 || !pStr.toLowerCase().includes(emPrefix);
    const notCommon = !COMMON_PASSWORDS.has(pStr.toLowerCase());
    const matchOk = pStr.length > 0 && pStr === (confirmPassword || "");

    const req1 = lenOk;
    const req2 = upperOk && lowerOk;
    const req3 = numOk && specOk;

    let score = 0;
    let label = "Weak";
    let color = "#ef4444";

    if (pStr.length > 0) {
        const checksPassed = [lenOk, upperOk, lowerOk, numOk, specOk, notUser, notEm, notCommon].filter(Boolean).length;
        if (checksPassed <= 4 || !lenOk) {
            score = 1;
            label = "Weak";
            color = "#ef4444";
        } else if (checksPassed <= 6) {
            score = 2;
            label = "Fair";
            color = "#f59e0b";
        } else if (checksPassed < 8) {
            score = 3;
            label = "Strong";
            color = "#2563eb";
        } else {
            score = 4;
            label = "Very Strong";
            color = "#16a34a";
        }
    }

    const allReqsMet =
        lenOk &&
        upperOk &&
        lowerOk &&
        numOk &&
        specOk &&
        notUser &&
        notEm &&
        notCommon &&
        matchOk;

    return {
        lenOk,
        upperOk,
        lowerOk,
        numOk,
        specOk,
        notUser,
        notEm,
        notCommon,
        matchOk,
        req1,
        req2,
        req3,
        score,
        label,
        color,
        allReqsMet,
    };
}

export function validateSignupField(field, values) {
    const checks = evaluatePasswordChecks(
        values.password,
        values.username,
        values.email,
        values.confirmPassword
    );
    switch (field) {
        case "fullName": {
            const v = (values.fullName || "").trim();
            if (!v) return "Full name is required.";
            if (v.length < 2 || v.length > 100) return "Full name must be between 2 and 100 characters.";
            return "";
        }
        case "badgeNumber": {
            const v = (values.badgeNumber || "").trim();
            if (!v || v.length < 3) return "Valid police badge number is required (minimum 3 characters).";
            return "";
        }
        case "email": {
            const v = (values.email || "").trim().toLowerCase();
            if (!v || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return "Enter a valid official email address.";
            return "";
        }
        case "station": {
            const v = (values.station || "").trim();
            if (!v || v.length < 2) return "Station or region jurisdiction is required.";
            return "";
        }
        case "username": {
            const v = (values.username || "").trim().toLowerCase();
            if (!v || v.length < 4 || v.length > 30) return "Username must be 4 to 30 characters.";
            if (!/^[a-z0-9._]+$/.test(v)) return "Only letters, numbers, dots (.) and underscores (_) allowed.";
            return "";
        }
        case "password": {
            if (!values.password) return "Password is required.";
            if (!checks.lenOk) return "Password must be 12 to 128 characters long.";
            if (!checks.upperOk || !checks.lowerOk) return "Password must include uppercase and lowercase letters.";
            if (!checks.numOk || !checks.specOk) return "Password must include a number and a special character.";
            if (!checks.notUser) return "Password cannot contain your username.";
            if (!checks.notEm) return "Password cannot contain your email prefix.";
            if (!checks.notCommon) return "Password is too common. Choose a stronger passphrase.";
            return "";
        }
        case "confirmPassword": {
            if (!values.confirmPassword) return "Please confirm your password.";
            if (values.password !== values.confirmPassword) return "Passwords do not match.";
            return "";
        }
        default:
            return "";
    }
}

export function validateAllSignupFields(values) {
    const order = ["fullName", "badgeNumber", "email", "station", "username", "password", "confirmPassword"];
    const errors = {};
    for (const f of order) {
        const msg = validateSignupField(f, values);
        if (msg) errors[f] = msg;
    }
    return errors;
}
