"use client";

import { SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";

import {
  Button,
  ButtonGroup,
  Card,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import {
  PERIODS,
  STATUS_LABELS,
  TRANSACTION_TYPE_LABELS,
  type Category,
  type LedgerParams,
  type MoneySource,
} from "@/lib/finance";

const SEARCH_DELAY_MS = 350;

type Option = { value: string; label: string };

type LedgerFiltersProps = {
  params: LedgerParams;
  sources: MoneySource[];
  categories: Category[];
  /** Receives the changed filters; the page always resets to 1. */
  onChange: (changes: Partial<LedgerParams>) => void;
};

function FilterSelect({ id, label, value, options, onValueChange }: {
  id: string;
  label: string;
  value: string;
  options: Option[];
  onValueChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
      </Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger id={id} size="sm" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function LedgerFilters({ params, sources, categories, onChange }: LedgerFiltersProps) {
  const [search, setSearch] = useState(params.q);
  const [appliedQ, setAppliedQ] = useState(params.q);

  // Follow outside changes to the search (e.g. "Clear filters") without fighting the user's typing.
  if (params.q !== appliedQ) {
    setAppliedQ(params.q);
    if (params.q !== search.trim()) setSearch(params.q);
  }

  // Debounce typing so each keystroke doesn't trigger a request.
  useEffect(() => {
    if (search.trim() === params.q) return;
    const timer = setTimeout(() => onChange({ q: search.trim() }), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search, params.q, onChange]);

  return (
    <Card className="gap-3 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <InputGroup className="lg:max-w-md">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            aria-label="Search transactions"
            placeholder="Search title or description…"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </InputGroup>
        <ButtonGroup aria-label="Period">
          {PERIODS.map((period) => (
            <Button
              key={period.value}
              size="sm"
              variant={params.period === period.value ? "default" : "outline"}
              aria-pressed={params.period === period.value}
              onClick={() => onChange({ period: period.value })}
            >
              {period.label}
            </Button>
          ))}
        </ButtonGroup>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <FilterSelect
          id="filter-source"
          label="Money source"
          value={params.source}
          onValueChange={(source) => onChange({ source })}
          options={[{ value: "all", label: "All sources" }, ...sources.map((s) => ({ value: s.id, label: s.name }))]}
        />
        <FilterSelect
          id="filter-type"
          label="Type"
          value={params.type}
          onValueChange={(type) => onChange({ type: type as LedgerParams["type"] })}
          options={[
            { value: "all", label: "All types" },
            ...Object.entries(TRANSACTION_TYPE_LABELS).map(([value, label]) => ({ value, label })),
          ]}
        />
        <FilterSelect
          id="filter-status"
          label="Status"
          value={params.status}
          onValueChange={(status) => onChange({ status: status as LedgerParams["status"] })}
          options={[
            { value: "all", label: "All statuses" },
            ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
          ]}
        />
        <FilterSelect
          id="filter-category"
          label="Category"
          value={params.category}
          onValueChange={(category) => onChange({ category })}
          options={[
            { value: "all", label: "All categories" },
            ...categories.map((c) => ({ value: c.id, label: `${c.name} (${c.category_type})` })),
          ]}
        />
      </div>
    </Card>
  );
}
