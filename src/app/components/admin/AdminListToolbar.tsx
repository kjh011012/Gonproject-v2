import { useRef, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";

export function AdminListToolbar({ children, placeholder, onSearch }: {
  children?: ReactNode;
  placeholder: string;
  onSearch: (query: string) => void;
}) {
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  return <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
    {children}
    <form role="search" aria-label="목록 검색" className="ml-auto flex min-h-11 w-full max-w-[22rem] items-center gap-1 rounded-xl border border-slate-200 bg-white py-1 pl-3.5 pr-1.5 shadow-sm transition focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-100"
      onSubmit={(event) => { event.preventDefault(); onSearch(text.trim()); }}>
      <input ref={field} type="search" aria-label={placeholder} placeholder={placeholder} maxLength={100}
        className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500 [&::-webkit-search-cancel-button]:hidden"
        value={text} onChange={(event) => {
          const value = event.target.value;
          setText(value);
          if (!value) onSearch("");
        }} />
      {text && <button type="button" aria-label="검색어 지우기"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
        onClick={() => { setText(""); onSearch(""); field.current?.focus(); }}>
        <X size={16} aria-hidden="true" />
      </button>}
      <button type="submit" aria-label="검색"
        className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700 hover:bg-sky-100 hover:text-sky-800 focus-visible:outline-2 focus-visible:outline-sky-600">
        <Search size={17} aria-hidden="true" />
      </button>
    </form>
  </div>;
}

export function AdminCheckboxFilter({ label, options, selected, onChange }: {
  label: string;
  options: readonly (readonly [string, string])[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  return <fieldset className="flex min-w-0 flex-wrap items-center gap-1.5 border-0 p-0">
    <legend className="sr-only">{label}</legend>
    {options.map(([value, name]) => <label key={value}
      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:border-slate-400 has-[:checked]:border-sky-300 has-[:checked]:bg-sky-50 has-[:checked]:text-sky-900">
      <input type="checkbox" value={value} checked={selected.includes(value)} className="size-3.5 accent-sky-700"
        onChange={(event) => onChange(event.target.checked ? [...selected, value] : selected.filter((key) => key !== value))} />
      {name}
    </label>)}
  </fieldset>;
}
