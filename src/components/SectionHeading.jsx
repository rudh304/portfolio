export default function SectionHeading({ index, label, title, intro, Icon }) {
  return (
    <div className="max-w-2xl">
      <p className="flex items-center gap-2.5 text-sm font-medium text-teal">
        <span className="grid size-9 place-items-center rounded-lg bg-teal/10">
          <Icon className="size-[18px]" />
        </span>
        <span dir="ltr" className="font-mono text-[13px]">
          {String(index).padStart(2, '0')}
        </span>
        <span className="text-subtle">/</span>
        {label}
      </p>
      <h2 className="tracking-display leading-heading mt-4 font-display text-3xl font-semibold text-balance text-heading sm:text-4xl">
        {title}
      </h2>
      {intro && <p className="text-body mt-4 text-lg text-pretty text-muted">{intro}</p>}
    </div>
  )
}
