import React, { useRef } from "react";

export default function OtpDigitInput({
  value = "",
  onChange,
  length = 6,
  disabled = false,
  autoFocus = true
}) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  const emitChange = (nextDigits) => {
    if (onChange) onChange(nextDigits.join("").slice(0, length));
  };

  const handleDigitChange = (idx, raw) => {
    const cleaned = String(raw || "").replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[idx] = "";
      emitChange(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      cleaned.slice(0, length - idx).split("").forEach((ch, offset) => {
        next[idx + offset] = ch;
      });
      emitChange(next);
      const focusIdx = Math.min(length - 1, idx + cleaned.length);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[idx] = cleaned[0];
    emitChange(next);
    if (idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === "Backspace") {
      if (!digits[idx] && idx > 0) {
        const next = [...digits];
        next[idx - 1] = "";
        emitChange(next);
        inputsRef.current[idx - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < length - 1) {
      e.preventDefault();
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData?.getData("text")?.replace(/\D/g, "") || "";
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length }, (_, i) => pasted[i] || "");
    emitChange(next);
    const focusIdx = Math.min(length - 1, pasted.length - 1);
    if (focusIdx >= 0) inputsRef.current[focusIdx]?.focus();
  };

  return (
    <div
      className="flex items-center justify-between gap-2 sm:gap-2.5"
      onPaste={handlePaste}
      role="group"
      aria-label={`${length}-digit verification code`}
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={1}
          autoFocus={autoFocus && idx === 0}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          aria-label={`Digit ${idx + 1}`}
          className="w-11 h-12 sm:w-12 sm:h-13 text-center text-lg sm:text-xl font-bold font-mono text-slate-900 bg-white border border-slate-300 rounded-xl shadow-2xs transition-all focus:outline-none focus:border-[#00a99d] focus:ring-2 focus:ring-[#00a99d]/25 disabled:opacity-60"
        />
      ))}
    </div>
  );
}
