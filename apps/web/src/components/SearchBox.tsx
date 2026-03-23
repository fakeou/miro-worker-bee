interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBox({ value, onChange }: SearchBoxProps) {
  return (
    <label className="search-box">
      <span className="search-box-label">Search career families</span>
      <input
        aria-label="Search career families"
        className="search-box-input"
        type="search"
        value={value}
        placeholder="Filter the board without leaving this page"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
