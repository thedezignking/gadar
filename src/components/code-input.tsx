"use client";

import { useId, useState } from "react";

export function CodeInput() {
  const id = useId();
  const [value, setValue] = useState("");
  const [position, setPosition] = useState(0);
  return (
    <div>
      <label htmlFor={id}>Confirmation code</label>
      <div className="code-input">
        <input
          id={id}
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          aria-describedby={`${id}-hint`}
          value={value}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 6);
            setValue(digits);
            setPosition(
              Math.min(event.target.selectionStart ?? digits.length, 5),
            );
          }}
          onSelect={(event) =>
            setPosition(Math.min(event.currentTarget.selectionStart ?? 0, 5))
          }
          onPaste={(event) => {
            event.preventDefault();
            const digits = event.clipboardData
              .getData("text")
              .replace(/\D/g, "")
              .slice(0, 6);
            setValue(digits);
            setPosition(Math.min(digits.length, 5));
          }}
        />
        <div className="code-slots" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} data-active={position === index}>
              {value[index] || ""}
            </span>
          ))}
        </div>
      </div>
      <p id={`${id}-hint`} className="code-hint">
        Enter the 6-digit code from your email.
      </p>
    </div>
  );
}
