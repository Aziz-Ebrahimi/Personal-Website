import { useId } from 'react';

export default function GenomicSelectionFigure() {
    const id = useId().replace(/:/g, '');
    const label = { fill: 'var(--foreground)', fontFamily: 'inherit', fontSize: 12 };

    // Left panel: Model validation (observed vs. predicted GEBV, -2 to +2 SD)
    const lx0 = 56, lx1 = 364, ly0 = 76, ly1 = 256;
    const mapLx = (v: number) => lx0 + ((v + 2) / 4) * (lx1 - lx0);
    const mapLy = (v: number) => ly1 - ((v + 2) / 4) * (ly1 - ly0);

    const scatter = Array.from({ length: 72 }, (_, i) => {
        const u1 = (((i * 2654435761 + 1013904223) >>> 0) % 10007) / 10007;
        const u2 = (((i * 1664525 + 374761393) >>> 0) % 10007) / 10007;
        const xVal = Number((-1.85 + (i / 71) * 3.7 + (u1 - 0.5) * 0.24).toFixed(3));
        const clampedX = Math.max(-1.92, Math.min(1.92, xVal));
        const noise = (u1 + u2 - 1) * 0.58;
        const yVal = Math.max(-1.9, Math.min(1.9, 0.72 * clampedX + noise));
        return { x: mapLx(clampedX), y: mapLy(yVal), selected: clampedX >= 1.0 };
    });

    // Right panel: Candidate GEBV distribution & truncation selection (-3 to +3 SD)
    const rx0 = 432, rx1 = 736, ry0 = 76, ry1 = 256;
    const mapRx = (v: number) => rx0 + ((v + 3) / 6) * (rx1 - rx0);
    const binCount = 24;
    const binStep = 6 / binCount;
    const binWidth = (rx1 - rx0) / binCount;
    const gaussian = (z: number) => Math.exp(-0.5 * z * z);

    const bins = Array.from({ length: binCount }, (_, i) => {
        const center = -3 + (i + 0.5) * binStep;
        const ripple = (((i * 7919 + 17) % 11) - 5) * 0.014;
        const density = Math.max(0.02, gaussian(center) * (1 + ripple));
        const h = density * 136;
        return {
            x: rx0 + i * binWidth + 1.2,
            y: ry1 - h,
            w: binWidth - 2.4,
            h,
            selected: center >= 1.0,
        };
    });

    const curvePoints = Array.from({ length: 61 }, (_, i) => {
        const z = -3 + (i / 60) * 6;
        return `${i === 0 ? 'M' : 'L'}${mapRx(z).toFixed(1)} ${(ry1 - gaussian(z) * 140).toFixed(1)}`;
    }).join(' ');

    const cutoffX = mapRx(1.0);
    const popMeanX = mapRx(0);
    const selMeanX = mapRx(1.52);

    return (
        <svg viewBox="0 0 760 330" role="img" aria-label="Illustrative genomic selection: model validation scatter plot comparing predicted GEBV to observed phenotypes, and candidate GEBV distribution showing selection cutoff and selection gain" className="w-full">
            <defs>
                <marker id={`${id}-gain`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                    <path d="M0 0L7 3.5L0 7" fill="#c88e54" />
                </marker>
            </defs>

            <text {...label} x="380" y="23" textAnchor="middle" fontWeight="bold">Genomic prediction and candidate selection</text>
            <text {...label} x="210" y="55" textAnchor="middle" fontWeight="bold">Model validation (observed vs. GEBV)</text>
            <text {...label} x="584" y="55" textAnchor="middle" fontWeight="bold">Candidate GEBV distribution &amp; selection</text>

            {/* Left Panel: Validation Scatter */}
            {[-2, -1, 0, 1, 2].map(n => (
                <g key={`l-${n}`}>
                    <path d={`M${lx0} ${mapLy(n)}H${lx1}`} stroke="var(--neutral-500)" strokeOpacity=".15" />
                    <path d={`M${mapLx(n)} ${ly0}V${ly1}`} stroke="var(--neutral-500)" strokeOpacity=".12" />
                    <text {...label} x={lx0 - 8} y={mapLy(n) + 4} textAnchor="end" fontSize="10">{n > 0 ? `+${n}` : n}</text>
                    <text {...label} x={mapLx(n)} y="274" textAnchor="middle" fontSize="10">{n > 0 ? `+${n}` : n}</text>
                </g>
            ))}
            <path d={`M${lx0} ${ly0}V${ly1}H${lx1}`} stroke="var(--neutral-500)" fill="none" />
            <line x1={mapLx(-1.9)} y1={mapLy(-1.9 * 0.72)} x2={mapLx(1.9)} y2={mapLy(1.9 * 0.72)} stroke="#bf6e65" strokeWidth="1.6" strokeDasharray="5 4" />
            {scatter.map((p, i) => (
                <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="2.7" fill={p.selected ? '#c88e54' : 'var(--accent)'} opacity={p.selected ? '.95' : '.75'} />
            ))}
            <text {...label} x={lx0 + 8} y={ly0 + 16} fontSize="10">r ≈ 0.72 (CV)</text>
            <text {...label} x={lx1 - 4} y={ly1 - 8} textAnchor="end" fontSize="9.5" fill="#c88e54" fontWeight="bold">Top candidates (≥ +1 SD)</text>
            <text {...label} x="210" y="298" textAnchor="middle">Predicted GEBV (SD)</text>
            <text {...label} transform="translate(17 166) rotate(-90)" textAnchor="middle">Observed phenotype (SD)</text>

            {/* Right Panel: Candidate GEBV Distribution & Selection Gain */}
            {[0, 0.25, 0.5, 0.75, 1].map(frac => (
                <path key={`r-${frac}`} d={`M${rx0} ${ry1 - frac * 150}H${rx1}`} stroke="var(--neutral-500)" strokeOpacity=".12" />
            ))}
            {[-3, -2, -1, 0, 1, 2, 3].map(n => (
                <text key={`rx-${n}`} {...label} x={mapRx(n)} y="274" textAnchor="middle" fontSize="10">{n > 0 ? `+${n}` : n}</text>
            ))}
            <path d={`M${rx0} ${ry0}V${ry1}H${rx1}`} stroke="var(--neutral-500)" fill="none" />
            {bins.map((b, i) => (
                <rect key={i} x={b.x.toFixed(1)} y={b.y.toFixed(1)} width={b.w.toFixed(1)} height={b.h.toFixed(1)} rx="1.5"
                    fill={b.selected ? '#c88e54' : 'var(--accent)'} opacity={b.selected ? '.82' : '.35'} />
            ))}
            <path d={curvePoints} fill="none" stroke="var(--accent)" strokeWidth="1.8" />

            {/* Population mean, Selection cutoff, Selected mean, and Selection gain */}
            <line x1={popMeanX} y1={ry0 + 26} x2={popMeanX} y2={ry1} stroke="var(--neutral-500)" strokeWidth="1.2" strokeDasharray="3 3" />
            <text {...label} x={popMeanX - 4} y={ry0 + 22} textAnchor="end" fontSize="9.5">Pop. mean</text>

            <line x1={cutoffX} y1={ry0 + 6} x2={cutoffX} y2={ry1} stroke="#bf6e65" strokeWidth="1.6" strokeDasharray="5 4" />
            <text {...label} x={cutoffX + 4} y={ry0 + 16} fontSize="9.5" fill="#bf6e65" fontWeight="bold">Selection cutoff</text>

            <line x1={selMeanX} y1={ry0 + 52} x2={selMeanX} y2={ry1} stroke="#c88e54" strokeWidth="1.4" strokeDasharray="3 3" />
            <text {...label} x={selMeanX + 4} y={ry0 + 54} fontSize="9.5" fill="#c88e54" fontWeight="bold">Selected mean</text>

            <line x1={popMeanX + 2} y1={ry0 + 36} x2={selMeanX - 3} y2={ry0 + 36} stroke="#c88e54" strokeWidth="1.8" markerEnd={`url(#${id}-gain)`} />
            <text {...label} x={(popMeanX + selMeanX) / 2} y={ry0 + 30} textAnchor="middle" fontSize="9.5" fill="#c88e54" fontWeight="bold">Selection gain</text>

            <text {...label} x="584" y="298" textAnchor="middle">Predicted GEBV (SD)</text>
            <text {...label} transform="translate(414 166) rotate(-90)" textAnchor="middle">Candidates</text>

            <text {...label} x="380" y="324" textAnchor="middle" fontSize="10">Simulated example · illustrative genomic prediction and selection · not study results</text>
        </svg>
    );
}
