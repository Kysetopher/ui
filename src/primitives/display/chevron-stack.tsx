/** The tier mark shared by plans and priorities: stacked ^ chevrons, one per tier, centred in a 12×12 box (draw it
 * inside an svg with viewBox "0 0 12 12"). 0 draws a hollow dot (a free trial, no priority). */
export function ChevronStackShapes({ chevrons }: { chevrons: number }) {
  if (chevrons <= 0) return <circle cx="6" cy="6" r="3" fill="none" stroke="currentColor" strokeWidth="1.6" />;
  // four still fit the box: flatter, finer and closer together, so they stay apart at icon size
  const four = chevrons > 3;
  const step = four ? 2.75 : 3.5;
  const rise = four ? 2.5 : 3.5;
  const width = four ? 1.25 : 1.6;
  const top = (12 - (rise + 0.5 + step * (chevrons - 1))) / 2;
  return (
    <>
      {Array.from({ length: chevrons }, (_, i) => {
        const y = top + i * step;
        return <path key={i} d={`M2.5 ${y + rise + 0.5} L6 ${y + 0.5} L9.5 ${y + rise + 0.5}`} fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
      })}
    </>
  );
}
