import { useSegmentedIndicator } from "../../hooks/use-segmented-indicator";

/** Switches a list between active and archived items. */
export function ArchiveFilter({
  label,
  archived,
  activeLabel = "Ativos",
  archivedLabel = "Arquivados",
  onChange,
  block = false,
}: {
  id?: string;
  label: string;
  archived: boolean;
  activeLabel?: string;
  archivedLabel?: string;
  onChange: (archived: boolean) => void;
  block?: boolean;
}) {
  const indicator = useSegmentedIndicator<HTMLDivElement>();
  return (
    <div
      ref={indicator}
      className={block ? "segmented segmented-block" : "segmented"}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        aria-pressed={!archived}
        onClick={() => onChange(false)}
      >
        {activeLabel}
      </button>
      <button
        type="button"
        aria-pressed={archived}
        onClick={() => onChange(true)}
      >
        {archivedLabel}
      </button>
    </div>
  );
}
