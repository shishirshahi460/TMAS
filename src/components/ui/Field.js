export function Input({ label, error, ...props }) {
  return (
    <div>
      {label && <label className="block text-sm font-medium mb-1.5">{label}</label>}
      <input
        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
        {...props}
      />
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

export function Select({ label, children, ...props }) {
  return (
    <div>
      {label && <label className="block text-sm font-medium mb-1.5">{label}</label>}
      <select
        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}