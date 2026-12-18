'use client';

import { useState } from 'react';
import { assetPath } from '@/lib/assetPath';

interface TreeSample {
    id: string;
    label: string;
    status: string;
    tone: 'healthy' | 'stressed' | 'young';
    cx: number;
    cy: number;
    baseR: number;
    variPct: number;
    ndviPct: number;
    ndrePct: number;
    heightLabel: string;
    crownLabel: string;
    densityLabel: string;
    spectrum: number[];
}

const TREES: TreeSample[] = [
    {
        id: 'T14',
        label: 'T14 · Healthy tall',
        status: 'Vigorous crown',
        tone: 'healthy',
        cx: 196,
        cy: 72,
        baseR: 38,
        variPct: 84,
        ndviPct: 90,
        ndrePct: 80,
        heightLabel: 'Tall',
        crownLabel: 'Broad',
        densityLabel: 'Dense',
        spectrum: [0.06, 0.14, 0.09, 0.24, 0.56, 0.68, 0.66, 0.63],
    },
    {
        id: 'T27',
        label: 'T27 · Moderate stress',
        status: 'Early canopy stress',
        tone: 'stressed',
        cx: 262,
        cy: 166,
        baseR: 34,
        variPct: 44,
        ndviPct: 58,
        ndrePct: 42,
        heightLabel: 'Medium',
        crownLabel: 'Moderate',
        densityLabel: 'Moderate',
        spectrum: [0.08, 0.15, 0.14, 0.27, 0.42, 0.47, 0.45, 0.42],
    },
    {
        id: 'T42',
        label: 'T42 · Young open',
        status: 'Open small crown',
        tone: 'young',
        cx: 106,
        cy: 174,
        baseR: 26,
        variPct: 66,
        ndviPct: 74,
        ndrePct: 60,
        heightLabel: 'Young',
        crownLabel: 'Compact',
        densityLabel: 'Open',
        spectrum: [0.07, 0.14, 0.11, 0.25, 0.49, 0.58, 0.56, 0.53],
    },
];

const BUFFERS = [
    { id: 'tight', label: 'Inner crown', radiusPx: 26, bgRatio: 0.06 },
    { id: 'std', label: 'Full canopy', radiusPx: 40, bgRatio: 0.22 },
    { id: 'wide', label: 'Canopy + margin', radiusPx: 50, bgRatio: 0.44 },
] as const;

type BufferId = (typeof BUFFERS)[number]['id'];

function levelLabel(pct: number) {
    if (pct >= 72) return 'High';
    if (pct >= 48) return 'Moderate';
    return 'Lower';
}

export default function PhenotypeFigure() {
    const [treeId, setTreeId] = useState<string>('T14');
    const [bufferId, setBufferId] = useState<BufferId>('std');
    const [maskOn, setMaskOn] = useState(true);

    const tree = TREES.find(t => t.id === treeId) || TREES[0];
    const buffer = BUFFERS.find(b => b.id === bufferId) || BUFFERS[1];

    // Build deterministic 9x9 circularly clipped pixel grid inside the buffer
    const gridN = 9;
    const cellSize = 20;
    const offset = 22;
    const center = (gridN - 1) / 2;
    const crownLimit = (tree.baseR / buffer.radiusPx) * 3.85;

    const pixels: { key: string; x: number; y: number; fill: string; opacity: number; masked: boolean }[] = [];

    for (let r = 0; r < gridN; r++) {
        for (let c = 0; c < gridN; c++) {
            const dist = Math.hypot(c - center, r - center);
            if (dist > 4.25) continue;
            const hash = ((r * 31 + c * 17 + tree.cx) % 13) / 13;
            const edgeFactor = dist / Math.max(1.8, crownLimit);
            const isShadowSoil = edgeFactor > 1.0 - buffer.bgRatio * 0.42 + (hash - 0.5) * 0.25;

            let fill = 'var(--accent)';
            let opacity = 0.85;
            let masked = false;

            if (isShadowSoil) {
                masked = true;
                fill = 'var(--neutral-400)';
                opacity = maskOn ? 0.28 : 0.72;
            } else if (tree.tone === 'stressed' && (hash > 0.38 || edgeFactor > 0.65)) {
                fill = '#c88e54';
                opacity = 0.88;
            } else {
                fill = hash > 0.55 ? 'var(--accent)' : '#4da67b';
                opacity = 0.82;
            }

            pixels.push({
                key: `${r}-${c}`,
                x: offset + c * cellSize,
                y: offset + r * cellSize,
                fill,
                opacity,
                masked,
            });
        }
    }

    const penalty = maskOn ? 0 : buffer.bgRatio * 0.42;
    const variAdj = Math.max(12, Math.round(tree.variPct * (1 - penalty)));
    const ndviAdj = Math.max(16, Math.round(tree.ndviPct * (1 - penalty * 0.85)));
    const ndreAdj = Math.max(14, Math.round(tree.ndrePct * (1 - penalty * 0.8)));

    const specPath = tree.spectrum
        .map((v, i) => {
            const adj = v * (1 - penalty * 0.6);
            const x = 10 + (i / 7) * 180;
            const y = 44 - adj * 48;
            return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');

    const pillBtn = (active: boolean) =>
        `rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
            active
                ? 'bg-accent-dark text-white dark:bg-accent dark:text-background'
                : 'text-neutral-600 hover:text-primary'
        }`;

    return (
        <div className="space-y-4">
            {/* Interactive Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                    <div role="group" aria-label="Select GPS tree" className="inline-flex flex-wrap gap-1 rounded-lg border border-primary/15 bg-background p-1">
                        {TREES.map(t => (
                            <button key={t.id} type="button" aria-pressed={tree.id === t.id} onClick={() => setTreeId(t.id)} className={pillBtn(tree.id === t.id)}>
                                {t.label}
                            </button>
                        ))}
                    </div>
                    <div role="group" aria-label="Buffer extent" className="inline-flex flex-wrap gap-1 rounded-lg border border-primary/15 bg-background p-1">
                        {BUFFERS.map(b => (
                            <button key={b.id} type="button" aria-pressed={buffer.id === b.id} onClick={() => setBufferId(b.id)} className={pillBtn(buffer.id === b.id)}>
                                {b.label}
                            </button>
                        ))}
                    </div>
                </div>
                <button
                    type="button"
                    aria-pressed={maskOn}
                    onClick={() => setMaskOn(!maskOn)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                        maskOn
                            ? 'border-accent bg-accent/10 text-accent-dark dark:text-accent'
                            : 'border-primary/15 bg-background text-neutral-600 hover:border-accent'
                    }`}
                >
                    Mask soil &amp; shadow: {maskOn ? 'ON' : 'OFF'}
                </button>
            </div>

            {/* 3-Panel Georeferenced Extraction Pipeline */}
            <div className="grid gap-3 lg:grid-cols-12">
                {/* Panel 1: Overhead Canopy + GPS Pins + Adjustable Buffers */}
                <div className="flex flex-col justify-between rounded-xl border border-primary/15 bg-background p-3.5 lg:col-span-4 dark:bg-white/[.03]">
                    <div>
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">1. Canopy + GPS + Buffers</h4>
                            <span className="text-xs font-semibold text-accent-dark dark:text-accent">GPS tree center</span>
                        </div>
                        <div className="overflow-hidden rounded-lg border border-primary/15 bg-neutral-900">
                            <svg viewBox="0 0 374 220" className="block h-auto w-full" role="img" aria-label="Overhead canopy image with clickable GPS tree pins and buffer rings centered on tree crowns">
                                <image href={assetPath('/models/sensing-rgb.webp')} width="374" height="220" preserveAspectRatio="xMidYMid slice" />
                                <rect width="374" height="220" fill="#0f172a" fillOpacity=".12" />

                                {TREES.map(t => {
                                    const isSel = t.id === tree.id;
                                    const ringR = isSel ? buffer.radiusPx : 34;
                                    const labelAbove = t.cy - ringR - 22 >= 4;
                                    const badgeY = labelAbove ? t.cy - ringR - 22 : Math.min(198, t.cy + ringR + 5);
                                    return (
                                        <g key={t.id} onClick={() => setTreeId(t.id)} className="cursor-pointer" role="button" tabIndex={0}
                                            aria-label={`Select ${t.label}`}
                                            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTreeId(t.id); } }}>
                                            <circle cx={t.cx} cy={t.cy} r={ringR} fill={isSel ? '#ffe600' : 'none'} fillOpacity={isSel ? '.14' : '0'}
                                                stroke={isSel ? '#ffe600' : '#ffffff'} strokeWidth={isSel ? 2.5 : 1.4} strokeDasharray={isSel ? '5 3' : '3 3'} opacity={isSel ? 1 : 0.78} />
                                            <line x1={t.cx - 6} y1={t.cy} x2={t.cx + 6} y2={t.cy} stroke="#ffffff" strokeWidth="1.5" />
                                            <line x1={t.cx} y1={t.cy - 6} x2={t.cx} y2={t.cy + 6} stroke="#ffffff" strokeWidth="1.5" />
                                            <circle cx={t.cx} cy={t.cy} r="3.5" fill={isSel ? '#ffe600' : '#2f8a78'} stroke="#0f172a" strokeWidth="1.2" />
                                            <rect x={t.cx - 17} y={badgeY} width="34" height="18" rx="4"
                                                fill={isSel ? '#ffe600' : '#0f172a'} fillOpacity={isSel ? 1 : 0.82} stroke={isSel ? '#0f172a' : '#ffffff'} strokeOpacity=".45" />
                                            <text x={t.cx} y={badgeY + 13} textAnchor="middle" fill={isSel ? '#0f172a' : '#ffffff'} fontSize="12" fontWeight="700">
                                                {t.id}
                                            </text>
                                        </g>
                                    );
                                })}

                                {/* North indicator */}
                                <g transform="translate(346, 22)">
                                    <circle cx="0" cy="0" r="12" fill="#0f172a" fillOpacity=".78" stroke="#ffffff" strokeOpacity=".5" />
                                    <text x="0" y="4" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="700">N</text>
                                </g>
                            </svg>
                        </div>
                    </div>
                    <p className="mt-2.5 text-xs text-neutral-600">
                        Click any GPS pin (<strong className="text-primary">T14</strong>, <strong className="text-primary">T27</strong>, <strong className="text-primary">T42</strong>) centered directly on a tree crown.
                    </p>
                </div>

                {/* Panel 2: Zoomed Pixel Extraction Grid */}
                <div className="flex flex-col justify-between rounded-xl border border-primary/15 bg-background p-3.5 lg:col-span-4 dark:bg-white/[.03]">
                    <div>
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">2. Buffer Pixel Filtering</h4>
                            <span className="text-xs font-bold text-primary">
                                {maskOn ? 'Canopy pixels kept' : 'Includes background'}
                            </span>
                        </div>
                        <div className="flex justify-center rounded-lg border border-primary/10 bg-accent/[.04] p-2">
                            <svg viewBox="0 0 224 224" className="block h-auto w-full max-w-[216px]" role="img" aria-label="Zoomed pixel grid inside selected tree buffer">
                                <circle cx="112" cy="112" r="96" fill="var(--background)" stroke="#ffe600" strokeWidth="2.2" strokeDasharray="5 3" />
                                {pixels.map(p => (
                                    <g key={p.key}>
                                        <rect x={p.x} y={p.y} width={cellSize - 2} height={cellSize - 2} rx="3"
                                            fill={p.fill} fillOpacity={p.opacity} stroke="var(--background)" strokeWidth="1" />
                                        {p.masked && maskOn && (
                                            <line x1={p.x + 3} y1={p.y + 3} x2={p.x + cellSize - 5} y2={p.y + cellSize - 5}
                                                stroke="var(--foreground)" strokeOpacity=".45" strokeWidth="1.2" />
                                        )}
                                    </g>
                                ))}
                                <circle cx="112" cy="112" r="3" fill="var(--foreground)" />
                            </svg>
                        </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-accent" /> Sunlit canopy
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#c88e54]" /> Stressed / edge
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-neutral-400/60" /> Shadow / soil
                        </span>
                    </div>
                </div>

                {/* Panel 3: Extracted Per-Tree Trait Profile */}
                <div className="flex flex-col justify-between rounded-xl border border-primary/15 bg-background p-3.5 lg:col-span-4 dark:bg-white/[.03]">
                    <div>
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">3. Extracted Tree Traits</h4>
                            <span className={`rounded-md border px-2 py-0.5 text-xs font-bold ${
                                tree.tone === 'stressed'
                                    ? 'border-[#c88e54]/50 bg-[#c88e54]/15 text-[#9a632b] dark:text-[#e3b07c]'
                                    : 'border-accent/40 bg-accent/10 text-accent-dark dark:text-accent'
                            }`}>
                                {tree.status}
                            </span>
                        </div>

                        <div className="space-y-2.5">
                            <div className="space-y-2 rounded-lg border border-primary/10 bg-accent/[.035] p-2.5">
                                <div className="flex items-center justify-between text-xs font-bold text-primary">
                                    <span>RGB &amp; Multispectral</span>
                                    <span className="font-normal text-neutral-600">{maskOn ? 'Canopy mean' : 'Soil-diluted'}</span>
                                </div>
                                {[
                                    { label: 'VARI / ExG (RGB)', val: levelLabel(variAdj), pct: variAdj, color: 'var(--accent)' },
                                    { label: 'NDVI (Multispectral)', val: levelLabel(ndviAdj), pct: ndviAdj, color: '#4a85b8' },
                                    { label: 'NDRE / RTVI (Red edge)', val: levelLabel(ndreAdj), pct: ndreAdj, color: '#7764a2' },
                                ].map(row => (
                                    <div key={row.label} className="space-y-1">
                                        <div className="flex justify-between text-xs">
                                            <span className="text-neutral-600">{row.label}</span>
                                            <span className="font-bold text-primary">{row.val}</span>
                                        </div>
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-primary/10">
                                            <div className="h-full rounded-full transition-all duration-200" style={{ width: `${row.pct}%`, background: row.color }} />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="rounded-lg border border-primary/10 bg-accent/[.035] p-2.5">
                                <div className="mb-1 flex items-center justify-between text-xs font-bold text-primary">
                                    <span>Hyperspectral (200+ bands)</span>
                                    <span className="font-normal text-neutral-600">400–1000 nm</span>
                                </div>
                                <svg viewBox="0 0 200 50" className="h-11 w-full" role="img" aria-label="Illustrative hyperspectral reflectance profile">
                                    <path d="M10 44H190" stroke="var(--neutral-500)" strokeOpacity=".35" strokeWidth="1" />
                                    <path d={specPath} fill="none" stroke="#7764a2" strokeWidth="2.2" strokeLinecap="round" />
                                    <text x="12" y="14" fill="var(--foreground)" fontSize="12">Reflectance</text>
                                </svg>
                            </div>

                            <div className="rounded-lg border border-primary/10 bg-accent/[.035] p-2.5">
                                <div className="mb-1.5 text-xs font-bold text-primary">LiDAR Structural Traits</div>
                                <div className="grid grid-cols-3 gap-1.5 text-center">
                                    <div className="rounded bg-background px-1.5 py-1.5">
                                        <div className="text-xs text-neutral-600">Height</div>
                                        <div className="text-sm font-bold text-primary">{tree.heightLabel}</div>
                                    </div>
                                    <div className="rounded bg-background px-1.5 py-1.5">
                                        <div className="text-xs text-neutral-600">Crown</div>
                                        <div className="text-sm font-bold text-primary">{tree.crownLabel}</div>
                                    </div>
                                    <div className="rounded bg-background px-1.5 py-1.5">
                                        <div className="text-xs text-neutral-600">Density</div>
                                        <div className="text-sm font-bold text-primary">{tree.densityLabel}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <p className="mt-2.5 text-xs text-neutral-600">
                        Clean crown pixels reduce soil/shadow bias before ML or GWAS.
                    </p>
                </div>
            </div>
        </div>
    );
}
