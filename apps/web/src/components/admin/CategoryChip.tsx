type CategoryChipProps = {
  label: string
  emoji: string
  onRemove: () => void
}

export function CategoryChip({ label, emoji, onRemove }: CategoryChipProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-sm font-medium text-orange-700">
      <span>{emoji}</span>
      <span>{label}</span>
      <button
        aria-label={`${label} хасах`}
        className="ml-1 flex h-4 w-4 items-center justify-center rounded-full text-orange-500 hover:bg-orange-200 hover:text-orange-800"
        onClick={onRemove}
        type="button"
      >
        ✕
      </button>
    </span>
  )
}
