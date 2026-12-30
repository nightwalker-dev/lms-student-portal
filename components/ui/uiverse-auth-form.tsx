"use client";

/**
 * From Uiverse.io by Praashoo7 - https://uiverse.io/Praashoo7/brave-moose-56
 * MIT License, Copyright (c) Praashoo7 (Prashant)
 */

import React from "react";
import { Lock, Mail, User } from "lucide-react";

export interface UiverseAuthFormProps {
  mode: "login" | "signup";
  fullName: string;
  email: string;
  password: string;
  loading?: boolean;
  disabled?: boolean;
  onFullNameChange: (val: string) => void;
  onEmailChange: (val: string) => void;
  onPasswordChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onSwitchMode: (next: "login" | "signup") => void;
  onForgotPassword: () => void;
  children?: React.ReactNode;
}

const AUTH_FORM_CSS = `
.uiv-moose-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 1.6em 1.8em 1.4em;
  background-color: #151921;
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 22px 48px -18px rgba(0, 0, 0, 0.55);
  transition: transform 0.3s ease, border-color 0.3s ease;
}
.uiv-moose-form:hover {
  border-color: color-mix(in srgb, var(--tt-accent, #0090d0) 50%, rgba(255,255,255,0.12));
}
.uiv-moose-heading {
  text-align: center;
  margin: 0.35em 0 0.7em;
  color: #ffffff;
  font-size: 1.35em;
  font-weight: 600;
  letter-spacing: -0.02em;
}
.uiv-moose-field {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.65em;
  border-radius: 999px;
  padding: 0.75em 1.1em;
  color: #ffffff;
  background-color: #11151c;
  box-shadow: inset 2px 5px 10px rgb(5, 5, 5);
  border: 1px solid rgba(255, 255, 255, 0.05);
}
.uiv-moose-input {
  background: transparent !important;
  border: none !important;
  outline: none !important;
  width: 100%;
  color: #e2e8f0 !important;
  font-size: 14px;
}
.uiv-moose-btns {
  display: flex;
  justify-content: center;
  gap: 0.6em;
  margin-top: 0.9em;
}
.uiv-moose-btn1,
.uiv-moose-btn2,
.uiv-moose-btn3 {
  padding: 0.65em 1.4em;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  outline: none;
  transition: 0.28s ease-in-out;
  background-color: #232a36;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.uiv-moose-btn1 {
  flex: 1;
  background: linear-gradient(135deg, var(--tt-accent, #0090d0), #106e4d);
}
.uiv-moose-btn1:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.uiv-moose-btn1:not(:disabled):hover,
.uiv-moose-btn2:hover {
  filter: brightness(1.12);
}
.uiv-moose-btn3 {
  width: 100%;
  background-color: #1c222c;
  color: #cbd5e1;
}
.uiv-moose-btn3:hover {
  background-color: #c53030;
  color: #ffffff;
}
`;

export function UiverseAuthForm({
  mode,
  fullName,
  email,
  password,
  loading,
  disabled,
  onFullNameChange,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onSwitchMode,
  onForgotPassword,
  children,
}: UiverseAuthFormProps) {
  return (
    <>
      <style>{AUTH_FORM_CSS}</style>
      <form className="uiv-moose-form" onSubmit={onSubmit}>
        <p className="uiv-moose-heading">
          {mode === "login" ? "Vault Sign In" : "Create Vault Account"}
        </p>

        {mode === "signup" && (
          <div className="uiv-moose-field">
            <User className="h-4 w-4 shrink-0 text-slate-300" />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => onFullNameChange(e.target.value)}
              placeholder="Full Name"
              className="uiv-moose-input"
            />
          </div>
        )}

        <div className="uiv-moose-field">
          <Mail className="h-4 w-4 shrink-0 text-slate-300" />
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="Email address"
            className="uiv-moose-input"
          />
        </div>

        <div className="uiv-moose-field">
          <Lock className="h-4 w-4 shrink-0 text-slate-300" />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Password"
            className="uiv-moose-input"
          />
        </div>

        {children}

        <div className="uiv-moose-btns">
          <button
            type="submit"
            disabled={disabled || loading}
            className="uiv-moose-btn1"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : "Create Account"}
          </button>
          <button
            type="button"
            onClick={() =>
              onSwitchMode(mode === "login" ? "signup" : "login")
            }
            className="uiv-moose-btn2"
          >
            {mode === "login" ? "Sign Up" : "Log In"}
          </button>
        </div>

        {mode === "login" && (
          <button
            type="button"
            onClick={onForgotPassword}
            className="uiv-moose-btn3"
          >
            Forgot Password
          </button>
        )}
      </form>
    </>
  );
}

export default UiverseAuthForm;
