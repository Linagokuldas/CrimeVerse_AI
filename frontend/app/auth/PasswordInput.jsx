import React from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

export default function PasswordInput({
    id,
    label,
    placeholder,
    value,
    onChange,
    onBlur,
    show,
    onToggleShow,
    disabled = false,
    autoComplete = "new-password",
    error,
    helper,
    required = false,
}) {
    const describedBy = error ? `${id}-error` : helper ? `${id}-helper` : undefined;
    return (
        <div>
            <label htmlFor={id} className="sr-only">
                {label}
            </label>
            <div className="relative">
                <Lock
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    aria-hidden="true"
                />
                <input
                    id={id}
                    name={id}
                    type={show ? "text" : "password"}
                    placeholder={placeholder}
                    value={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    disabled={disabled}
                    autoComplete={autoComplete}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    className={`w-full pl-10 pr-10 py-2.5 text-[13px] rounded-xl border bg-slate-50/60 focus:bg-white focus:ring-2 outline-none transition-all text-slate-800 placeholder-slate-400 ${
                        error
                            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                            : "border-slate-200 focus:border-blue-500 focus:ring-blue-100"
                    }`}
                />
                <button
                    type="button"
                    onClick={onToggleShow}
                    aria-label={show ? `Hide ${label}` : `Show ${label}`}
                    aria-pressed={show}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-200 cursor-pointer"
                >
                    {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
            </div>
            {error && (
                <p id={`${id}-error`} role="alert" className="text-[11px] text-rose-600 font-medium mt-1 pl-1">
                    {error}
                </p>
            )}
            {!error && helper && (
                <p id={`${id}-helper`} className={`text-[11px] font-medium mt-1 pl-1 ${helper.className}`}>
                    {helper.text}
                </p>
            )}
        </div>
    );
}
