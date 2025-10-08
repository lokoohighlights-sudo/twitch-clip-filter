import React from "react";

export function Button({ children, onClick, disabled, className }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 ${className || ''}`}
    >
      {children}
    </button>
  );
}
