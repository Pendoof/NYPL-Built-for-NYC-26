export function TabBar<T extends string>({
  options,
  active,
  onSelect,
}: {
  options: { id: T; label: string }[]
  active: T
  onSelect: (id: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onSelect(o.id)}
          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            active === o.id ? 'bg-dept text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}