export function SectionHeading({
  title,
  description,
  centered = false,
  inverse = false,
}: {
  title: string;
  description?: string;
  centered?: boolean;
  inverse?: boolean;
}) {
  return (
    <div className={centered ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      <h2 className={`text-3xl font-bold leading-tight sm:text-4xl lg:text-[44px] ${inverse ? "text-white" : "text-[var(--text-strong)]"}`}>{title}</h2>
      {description && <p className={`mt-5 text-base leading-7 sm:text-lg ${inverse ? "text-[var(--brand-tint)]" : "text-[var(--text-secondary)]"}`}>{description}</p>}
    </div>
  );
}
