"use client";

import { useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "id"> & {
  id: string;
  visibilityLabel?: string;
};

export default function AdminPasswordInput({ id, visibilityLabel = "senha", className = "", ...props }: Props) {
  const [visible, setVisible] = useState(false);
  return <div className="relative">
    <input {...props} id={id} type={visible ? "text" : "password"} autoCapitalize="none" spellCheck={false} className={`input-field pr-12 ${className}`} />
    <button type="button" aria-label={`${visible ? "Ocultar" : "Mostrar"} ${visibilityLabel}`} aria-pressed={visible} aria-controls={id}
      onClick={() => setVisible(value => !value)}
      className="absolute inset-y-0 right-0 flex min-h-11 w-12 items-center justify-center rounded-r-xl text-gray-500 hover:text-pink-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-600">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
        {visible && <path d="m3 3 18 18" />}
      </svg>
    </button>
  </div>;
}
