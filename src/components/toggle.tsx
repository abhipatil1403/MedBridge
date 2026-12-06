"use client";
export function Toggle({
  checked,
  onChange,
  disabled,
  label,
  onLabel = "Active",
  offLabel = "Paused",
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label: string;
  onLabel?: string;
  offLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className="portal-toggle"
    >
      <span className="portal-toggle-track" aria-hidden="true">
        <span />
      </span>
      <span>{checked ? onLabel : offLabel}</span>
    </button>
  );
}
