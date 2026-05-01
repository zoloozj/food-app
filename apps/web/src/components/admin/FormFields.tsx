"use client";

import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const inputClass = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500";

export function Input(props: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const { label, error, ...rest } = props;

  return (
    <label className="block text-sm font-medium text-gray-800">
      {label}
      <input className={`${inputClass} mt-2`} {...rest} />
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : null}
    </label>
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const { label, children, ...rest } = props;

  return (
    <label className="block text-sm font-medium text-gray-800">
      {label}
      <select className={`${inputClass} mt-2`} {...rest}>
        {children}
      </select>
    </label>
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const { label, ...rest } = props;

  return (
    <label className="block text-sm font-medium text-gray-800">
      {label}
      <textarea className={`${inputClass} mt-2`} {...rest} />
    </label>
  );
}
