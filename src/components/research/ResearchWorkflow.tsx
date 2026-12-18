'use client';

import { useId, useRef, useState } from 'react';
import { ChartSpline, ChevronDown, Dna, Layers, Scan } from 'lucide-react';
import type { FlightAssets, ResearchWorkflowContent, WorkflowStepId } from '@/types/researchProject';
import WorkflowFigure from './WorkflowFigure';
import RemoteSensingPanel from './RemoteSensingPanel';

function WorkflowIcon({ name, size, className }: { name: 'leaf' | 'breeding'; size: number; className: string }) {
    return <svg aria-hidden="true" viewBox="0 0 20 20" width={size} height={size} className={className}
        fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {name === 'leaf' && <path d="M3 12C-1 3 10 5 13 2Q14 14 3 12ZM1.5 16L9 8M10 18v-3m4 3v-6m4 6V8" />}
        {name === 'breeding' && <path d="M2 2c0 9 8 7 8 16M10 2c0 9-8 7-8 16M3 5h6M3 15h6M15 18v-7m0 1Q11 11 11 8q4 0 4 4Zm0-3q0-5 4-5 0 4-4 5Z" />}
    </svg>;
}

const stages = {
    sensing: { icon: Scan, summary: 'RGB · Multispectral · Hyperspectral · LiDAR', badge: 'Entry · Sensing data' },
    features: { icon: 'leaf', summary: 'Indices & structural tree traits', badge: 'Path A · Feature-based' },
    ml: { icon: ChartSpline, summary: 'Feature-to-trait prediction & validation', badge: 'Path A · Feature-based' },
    dl: { icon: Layers, summary: 'End-to-end learning from canopy patches', badge: 'Path B · Direct from imagery (bypasses Step 02)' },
    gwas: { icon: Dna, summary: 'Marker–trait genetic associations', badge: 'Path A · Phenotypes' },
    selection: { icon: 'breeding', summary: 'Genomic breeding value prediction', badge: 'Path A · Phenotypes' },
} as const;

export default function ResearchWorkflow({ content, flight }: { content: ResearchWorkflowContent; flight?: FlightAssets }) {
    const [selected, setSelected] = useState<WorkflowStepId | null>('sensing');
    const [expanded, setExpanded] = useState(false);
    const buttons = useRef<(HTMLButtonElement | null)[]>([]);
    const uid = useId();
    const markers = expanded || selected === 'gwas' || selected === 'selection';

    function activate(index: number, keyboard = false) {
        const id = content.steps[index].id;
        const collapse = !keyboard && !expanded && selected === id;
        setSelected(collapse ? null : id);
        if (!keyboard) setExpanded(false);
        // Collapsing a panel above the target can move it behind the navbar.
        requestAnimationFrame(() => {
            const button = buttons.current[index];
            if (!button) return;
            if (keyboard) button.focus({ preventScroll: true });
            const rect = button.getBoundingClientRect();
            const details = document.getElementById(uid + '-' + id);
            if (rect.top < 96 || Math.max(rect.bottom, details?.getBoundingClientRect().bottom ?? 0) > window.innerHeight - 16) {
                button.scrollIntoView({ block: 'start' });
            }
        });
    }

    return <section aria-label="Forest research workflow" className="scroll-mt-24">
        <header className="mb-5">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold tracking-tight text-primary sm:text-2xl">{content.title}</h2>
                <button type="button" aria-pressed={expanded} onClick={() => {
                    if (!selected) setSelected('sensing');
                    setExpanded(!expanded);
                }} className="shrink-0 rounded-lg border border-accent/40 px-3 py-2 text-xs font-bold text-accent-dark hover:bg-accent/10 dark:text-accent">
                    {expanded ? 'Single step' : 'Expand all'}
                </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-600" aria-label="Pathway legend">
                <span><b className="text-accent-dark dark:text-accent">A</b> · {content.feature_path_label}</span>
                <span><b className="text-indigo-700 dark:text-indigo-300">B</b> · {content.image_path_label}</span>
                <span className={`inline-flex items-center gap-1.5 rounded-md ${markers ? 'bg-amber-400/20 px-2 py-1 font-bold text-amber-900 dark:text-amber-200' : ''}`}>
                    <Dna size={15} aria-hidden /> {content.genomic_input_label} → 05 & 06
                </span>
            </div>
        </header>
        <ol className="space-y-3">
            {content.steps.map((step, index) => {
                const { icon: Icon, summary, badge } = stages[step.id];
                const icon = (size: number, className: string) => typeof Icon === 'string'
                    ? <WorkflowIcon name={Icon} size={size} className={className} />
                    : <Icon size={size} className={className} aria-hidden />;
                const open = expanded || step.id === selected;
                const genomic = step.id === 'gwas' || step.id === 'selection';
                const panel = uid + '-' + step.id;
                return <li key={step.id} className="relative sm:pl-14">
                    {index < content.steps.length - 1 && <span aria-hidden className="absolute -bottom-10 left-5 top-10 hidden w-px bg-accent/35 sm:block" />}
                    <div className={`rounded-2xl border transition-colors ${open ? 'border-accent/50 bg-white/55 shadow-sm dark:bg-white/[.035]' : 'border-primary/15 hover:border-accent/60'}`}>
                        <h3>
                            <button type="button" ref={el => { buttons.current[index] = el; }} id={panel + '-button'}
                                aria-expanded={open} aria-controls={panel} onClick={() => activate(index)}
                                onKeyDown={event => {
                                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                                    event.preventDefault();
                                    activate((index + (event.key === 'ArrowDown' ? 1 : -1) + content.steps.length) % content.steps.length, true);
                                }}
                                className="flex w-full scroll-mt-24 items-center gap-3 rounded-2xl p-3 text-left sm:gap-4 sm:px-5 sm:py-4">
                                <span className={`grid size-10 shrink-0 place-items-center rounded-full border text-sm font-bold tabular-nums sm:absolute sm:left-0 sm:top-6 ${open ? 'border-accent-dark bg-accent-dark text-white' : 'border-accent/40 bg-background text-accent-dark dark:text-accent'}`}>
                                    {String(index+1).padStart(2, '0')}
                                </span>
                                {icon(23, 'hidden shrink-0 text-accent-dark sm:block dark:text-accent')}
                                <span className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                                    <span>
                                        <span className="flex items-center gap-1.5 text-base font-bold text-primary sm:text-lg">
                                            {icon(18, 'shrink-0 text-accent sm:hidden')}{step.label}
                                        </span>
                                        <span className="mt-0.5 block text-xs leading-5 text-neutral-600 sm:text-sm">{summary}</span>
                                    </span>
                                    <span className="flex flex-wrap items-start gap-1 text-[11px] font-bold leading-4 lg:max-w-[43%] lg:flex-col lg:items-end">
                                        <span className={`rounded-md px-2 py-1 ${step.id === 'dl' ? 'bg-indigo-500/10 text-indigo-800 dark:text-indigo-300' : 'bg-accent/10 text-accent-dark dark:text-accent'}`}>{badge}</span>
                                        {genomic && <span className={`rounded-md px-2 py-1 ${open ? 'bg-amber-400/20 text-amber-900 dark:text-amber-200' : 'text-neutral-600'}`}>+ {content.genomic_input_label}</span>}
                                    </span>
                                </span>
                                <ChevronDown aria-hidden size={18} className={`shrink-0 text-neutral-600 ${open ? 'rotate-180' : ''}`} />
                            </button>
                        </h3>
                        <div hidden={!open} id={panel} role="region" aria-labelledby={panel + '-button'}>
                            {open && <div className="px-3 pb-4 sm:px-5 sm:pb-5">
                                {genomic && <p className="mb-3 flex items-center gap-2 pt-2 text-sm text-neutral-600"><Dna size={18} className="shrink-0 text-accent" />{content.genomic_input_description}</p>}
                                {step.id === 'sensing' ? <RemoteSensingPanel flight={flight} /> :
                                    step.id === 'features' || step.id === 'ml' ?
                                        <figure className="rounded-xl bg-accent/[.045] p-3 sm:p-4">
                                            <WorkflowFigure stage={step.id} label={step.label} />
                                            <figcaption className="mt-3 text-center text-xs text-neutral-600">Illustrative simulation · not measured study results</figcaption>
                                        </figure> :
                                        <figure className="rounded-xl bg-accent/[.045] p-3">
                                            <div className="overflow-x-auto" tabIndex={0} aria-label="Workflow diagram, scroll horizontally on small screens">
                                                <div className={`mx-auto ${step.id === 'gwas' || step.id === 'selection' ? 'min-w-[680px] max-w-[860px]' : 'min-w-[470px] max-w-[620px]'}`}>
                                                    <WorkflowFigure stage={step.id} label={step.label} />
                                                </div>
                                            </div>
                                            <figcaption className="mt-2 text-center text-xs text-neutral-600">Illustrative diagram<span className="sm:hidden"> · Swipe to explore</span></figcaption>
                                        </figure>}
                                <p className="mt-4 text-sm leading-6 text-neutral-600">{step.description}</p>
                                <p className="mt-2 text-sm font-bold leading-6 text-primary">
                                    {step.application}
                                    {step.publication && <a className="ml-2 text-accent-dark underline underline-offset-4 dark:text-accent" href={step.publication.url}>{step.publication.label} ↗</a>}
                                </p>
                            </div>}
                        </div>
                    </div>
                </li>;
            })}
        </ol>
    </section>;
}
