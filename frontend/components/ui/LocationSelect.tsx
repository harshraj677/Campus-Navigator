"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { CATEGORY_META } from "@/lib/categories";
import { cn } from "@/lib/utils";
import type { CampusLocation } from "@/types";

/** Searchable dropdown of campus locations (keyboard: arrows, Enter, Escape). */
export function LocationSelect({
  label,
  value,
  onChange,
  locations,
  exclude,
  placeholder = "Search locations…",
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  locations: CampusLocation[];
  /** A location that cannot be picked, such as the other end of the route. */
  exclude?: string;
  placeholder?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const input = useRef<HTMLInputElement>(null);
  const selected = locations.find((l) => l.id === value);
  const options = locations
    .filter((l) => `${l.name} ${CATEGORY_META[l.category].label}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  const disabledReason = (l: CampusLocation) =>
    l.id === exclude ? "Already selected" : !l.available ? "Closed" : null;

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
  };

  // After a choice the input keeps focus: select the name so that typing replaces it.
  useEffect(() => {
    if (!open && document.activeElement === input.current) input.current?.select();
  }, [open, value]);

  const choose = (location: CampusLocation | undefined) => {
    if (!location || disabledReason(location)) return;
    onChange(location.id);
    close();
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
        {label}
      </label>
      <input
        ref={input}
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && options[active] ? `${id}-${options[active].id}` : undefined}
        autoComplete="off"
        className="input pr-9"
        placeholder={selected ? selected.name : placeholder}
        value={open ? query : (selected?.name ?? "")}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={close}
        onChange={(e) => {
          setOpen(true);
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((i) => (options.length ? (i + step + options.length) % options.length : 0));
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            choose(options[active]);
          } else if (e.key === "Escape") {
            close();
          }
        }}
      />
      <ChevronDown className="pointer-events-none absolute right-3 bottom-2.5 size-4 text-slate-400" />
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {options.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">No matching location</li>}
          {options.map((option, index) => {
            const Icon = CATEGORY_META[option.category].icon;
            const reason = disabledReason(option);
            return (
              <li
                key={option.id}
                id={`${id}-${option.id}`}
                role="option"
                aria-selected={option.id === value}
                aria-disabled={reason !== null}
                ref={index === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                // Keeps the input focused so the click is not lost to onBlur.
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(option)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 px-3 py-2 text-sm",
                  index === active && "bg-blue-50",
                  reason && "cursor-not-allowed opacity-45",
                )}
              >
                <Icon className="size-4 text-slate-400" />
                <span className="flex-1">{option.name}</span>
                {reason && <span className="text-xs text-slate-500">{reason}</span>}
                {option.id === value && <Check className="size-4 text-blue-600" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
