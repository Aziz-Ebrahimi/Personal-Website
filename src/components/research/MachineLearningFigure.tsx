'use client';

import { useState } from 'react';

interface ModelRank {
    id: string;
    name: string;
    scorePct: number;
    lowPct: number;
    highPct: number;
    summary: string;
}

interface FeatureDriver {
    name: string;
    levelPct: number;
    src: string;
}

interface TargetTrait {
    id: string;
    label: string;
    taskNote: string;
    models: ModelRank[];
    importance: FeatureDriver[];
}

const TRAITS: TargetTrait[] = [
    {
        id: 'basal',
        label: 'Basal Area / Stocking',
        taskNote: 'Ebrahimi et al. (2022) compared Random Forest, XGBoost, and linear regression across 10,162 forest inventory plots and selected Random Forest.',
        models: [
            { id: 'rf', name: 'Random Forest', scorePct: 86, lowPct: 81, highPct: 91, summary: 'Best cross-validated accuracy and generalization across sites.' },
            { id: 'xgb', name: 'XGBoost', scorePct: 80, lowPct: 74, highPct: 86, summary: 'Strong gradient-boosted baseline with slightly wider fold variance.' },
            { id: 'svr', name: 'SVM / SVR', scorePct: 71, lowPct: 65, highPct: 77, summary: 'Captures nonlinear boundaries but trails tree-ensemble performance.' },
            { id: 'lm', name: 'Linear / Logistic baseline', scorePct: 56, lowPct: 49, highPct: 63, summary: 'Interpretable linear baseline; misses nonlinear canopy–climate interactions.' },
        ],
        importance: [
            { name: 'Narrow-band spectral indices', levelPct: 95, src: 'Hyperspectral' },
            { name: 'NDRE / NDVI (spectral)', levelPct: 70, src: 'Multispectral' },
            { name: 'VARI / ExG (greenness)', levelPct: 38, src: 'RGB' },
            { name: 'Canopy height & crown', levelPct: 36, src: 'LiDAR' },
            { name: 'Climate / site index', levelPct: 30, src: 'Bioclimate' },
        ],
    },
    {
        id: 'health',
        label: 'Canopy Health / Stress',
        taskNote: 'Classifies or scores tree condition using narrow-band reflectance, red-edge indices, and canopy structure across field trials.',
        models: [
            { id: 'rf', name: 'Random Forest', scorePct: 89, lowPct: 84, highPct: 94, summary: 'Top CV accuracy for separating healthy and stressed crowns across seasons.' },
            { id: 'xgb', name: 'XGBoost', scorePct: 83, lowPct: 78, highPct: 88, summary: 'Competitive ensemble performance on multi-sensor crown features.' },
            { id: 'svr', name: 'SVM / SVR', scorePct: 74, lowPct: 68, highPct: 80, summary: 'Effective margin classifier on standardized spectral features.' },
            { id: 'lm', name: 'Linear / Logistic baseline', scorePct: 59, lowPct: 52, highPct: 66, summary: 'Useful linear reference; limited on complex stress symptoms.' },
        ],
        importance: [
            { name: 'Red-edge slope (710 nm)', levelPct: 96, src: 'Hyperspectral' },
            { name: 'NDRE (red edge)', levelPct: 68, src: 'Multispectral' },
            { name: 'VARI / ExG (greenness)', levelPct: 40, src: 'RGB' },
            { name: 'Canopy density', levelPct: 39, src: 'LiDAR' },
        ],
    },
];

export default function MachineLearningFigure() {
    const [traitId, setTraitId] = useState<string>('basal');
    const [modelId, setModelId] = useState<string>('rf');

    const trait = TRAITS.find(t => t.id === traitId) || TRAITS[0];
    const activeModel = trait.models.find(m => m.id === modelId) || trait.models[0];

    const pillBtn = (active: boolean) =>
        `rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
            active
                ? 'bg-accent-dark text-white dark:bg-accent dark:text-background'
                : 'text-neutral-600 hover:text-primary'
        }`;

    return (
        <div className="space-y-4">
            {/* Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 pb-3">
                <div role="group" aria-label="Target trait" className="inline-flex flex-wrap gap-1 rounded-lg border border-primary/15 bg-background p-1">
                    {TRAITS.map(t => (
                        <button key={t.id} type="button" aria-pressed={trait.id === t.id} onClick={() => setTraitId(t.id)} className={pillBtn(trait.id === t.id)}>
                            {t.label}
                        </button>
                    ))}
                </div>
                <span className="text-xs font-semibold text-neutral-600">
                    Supports both regression &amp; classification workflows
                </span>
            </div>

            {/* Clean 2-Panel Layout */}
            <div className="grid gap-3 md:grid-cols-2">
                {/* Panel 1: Cross-Validated Model Comparison */}
                <div className="flex flex-col justify-between rounded-xl border border-primary/15 bg-background p-4 dark:bg-white/[.03]">
                    <div>
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">1. Cross-Validated Model Comparison</h4>
                            <span className="text-xs font-bold text-accent-dark dark:text-accent">Held-out CV rank</span>
                        </div>
                        <div className="space-y-2.5" role="radiogroup" aria-label="Select machine learning model">
                            {trait.models.map((m, idx) => {
                                const selected = m.id === activeModel.id;
                                const isBest = idx === 0;
                                return (
                                    <button
                                        key={m.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={selected}
                                        onClick={() => setModelId(m.id)}
                                        className={`w-full rounded-lg border p-3 text-left transition-all ${
                                            selected
                                                ? 'border-accent bg-accent/10 ring-1 ring-inset ring-accent'
                                                : 'border-primary/15 bg-background hover:border-accent'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="flex items-center gap-2 font-bold text-primary">
                                                {m.name}
                                                {isBest && (
                                                    <span className="rounded bg-[#c88e54]/20 px-1.5 py-0.5 text-[11px] font-bold text-[#9a632b] dark:text-[#e3b07c]">
                                                        Top CV
                                                    </span>
                                                )}
                                            </span>
                                            <span className="text-xs font-semibold text-neutral-600">
                                                {isBest ? 'Highest' : `#${idx + 1}`}
                                            </span>
                                        </div>
                                        <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-primary/10">
                                            <div
                                                className="h-full rounded-full transition-all duration-200"
                                                style={{ width: `${m.scorePct}%`, background: isBest ? '#c88e54' : 'var(--accent)' }}
                                            />
                                            <div
                                                className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-primary"
                                                style={{ left: `${m.lowPct}%`, width: `${m.highPct - m.lowPct}%` }}
                                            />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="mt-3 rounded-lg border-l-2 border-accent bg-accent/[.04] px-3 py-2 text-xs leading-5 text-primary">
                            <strong>{activeModel.name}:</strong> {activeModel.summary}
                        </p>
                    </div>
                    <p className="mt-3 text-xs text-neutral-600">
                        {trait.taskNote} · Relative held-out CV performance (classification &amp; regression).
                    </p>
                </div>

                {/* Panel 2: Relative Feature Importance (Hyperspectral > Multispectral > RGB ~ LiDAR) */}
                <div className="flex flex-col justify-between rounded-xl border border-primary/15 bg-background p-4 dark:bg-white/[.03]">
                    <div>
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-primary">2. Relative Feature Importance</h4>
                            <span className="text-xs font-semibold text-neutral-600">From Step 02</span>
                        </div>
                        <div className="space-y-3.5">
                            {trait.importance.map(f => {
                                const barColor = f.src === 'Hyperspectral' ? '#7764a2' : f.src === 'Multispectral' ? '#4a85b8' : 'var(--accent)';
                                return (
                                    <div key={f.name} className="space-y-1.5">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <span className="font-bold text-primary">{f.name}</span>
                                            <span className="shrink-0 rounded border border-primary/15 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-600">
                                                {f.src}
                                            </span>
                                        </div>
                                        <div className="h-3 w-full overflow-hidden rounded-full bg-primary/10">
                                            <div className="h-full rounded-full transition-all duration-200" style={{ width: `${f.levelPct}%`, background: barColor }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    <p className="mt-3 text-xs text-neutral-600">
                        Relative contribution: Hyperspectral &gt; Multispectral &gt; RGB ≈ LiDAR.
                    </p>
                </div>
            </div>
        </div>
    );
}
