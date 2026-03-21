import { ReactNode } from "react";

type Props = {
  children: ReactNode;
};

export function FilterBar({ children }: Props) {
  return (
    <div className="flex flex-wrap gap-3 items-end border border-slate-700/60 rounded-xl px-5 py-4" style={{ backgroundColor: "#1e293b" }}>
      {children}
    </div>
  );
}

type FilterFieldProps = {
  label: string;
  children: ReactNode;
};

export function FilterField({ label, children }: FilterFieldProps) {
  return (
    <div className="flex flex-col gap-1 min-w-36">
      <label className="uppercase tracking-wide">
        {label}
      </label>
      {children}
    </div>
  );
}

type SelectProps = {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
};

export function FilterSelect({ value, onChange, options }: SelectProps) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

type InputProps = {
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
};

export function FilterInput({
  type = "text",
  value,
  onChange,
  placeholder,
}: InputProps) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  );
}
