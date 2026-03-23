import type { TimeWindow } from "@career-trends/core";

const tabOptions: Array<{ value: TimeWindow; label: string }> = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
];

interface TimeRangeTabsProps {
  value: TimeWindow;
  onChange: (value: TimeWindow) => void;
}

export function TimeRangeTabs({ value, onChange }: TimeRangeTabsProps) {
  return (
    <div
      className="time-range-tabs"
      role="tablist"
      aria-label="Trend time range"
    >
      {tabOptions.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            className={isSelected ? "time-range-tab is-active" : "time-range-tab"}
            aria-selected={isSelected}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
