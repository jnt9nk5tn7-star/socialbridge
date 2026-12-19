/** Page title block used by Schvalování and Knihovna in the prototype (34 px bold + 15 px muted line). */
export function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mt-[29px]">
      <h1 className="text-[34px] leading-[46px] font-bold tracking-[-0.038em] text-ink">{title}</h1>
      {subtitle && <p className="mt-[5px] pl-px text-[15px] leading-[21px] font-medium tracking-[-0.014em] text-muted">{subtitle}</p>}
      <p className="mt-10 rounded-[18px] border border-dashed border-line p-10 text-center text-[15px] font-semibold text-muted">
        Tahle sekce se staví v dalších fázích.
      </p>
    </div>
  );
}
