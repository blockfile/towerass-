/** A labelled text field in a stone frame. An `error` takes the place of the `hint`; both are read out with the field. */
export function Field({ label, hint, error, id, leading, trailing, ...input }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-bold">{label}</label>
      <div className="slab slab-field [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]" style={error ? { '--edge': 'var(--color-blood)' } : undefined}>
        {leading}
        <input id={id} className="h-12 w-full bg-transparent px-4 text-bone outline-none placeholder:text-dusk-500" aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} {...input} />
        {trailing}
      </div>
      {(error || hint) && <p id={`${id}-note`} className={error ? 'mt-1.5 text-sm text-[#ff9aa9]' : 'mt-1.5 text-sm text-dusk-300'}>{error ?? hint}</p>}
    </div>
  );
}
