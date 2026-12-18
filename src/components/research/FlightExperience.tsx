'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Download, Maximize2 } from 'lucide-react';
import { assetPath } from '@/lib/assetPath';
import type { FlightAssets } from '@/types/researchProject';
import type { SensingMode } from './RemoteSensingPanel';

const FlightViewer = dynamic(() => import('./FlightViewer'), { ssr: false, loading: () =>
    <p role="status" className="row-start-1 p-3 text-xs text-neutral-600">Loading flight viewer…</p>
});

export default function FlightExperience({ assets, preview = false, mode = 'rgb' }: {
    assets: FlightAssets; preview?: boolean; mode?: SensingMode;
}) {
    return <section aria-label="Illustrative drone survey" className="grid min-w-0 grid-cols-1 grid-rows-[auto_1fr_auto_auto] overflow-hidden rounded-xl border border-primary/15 bg-background">
        <div className={`relative col-start-1 row-start-2 bg-[var(--survey-sky)] ${preview ? 'min-h-[230px] sm:min-h-[310px] lg:min-h-[340px]' : 'min-h-[42svh] sm:min-h-[58svh]'}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={assetPath(assets.poster)} alt="Simulated forest plot with planting rows, woodland, and a curved road" className="absolute inset-0 h-full w-full object-contain" />
        </div>
        <FlightViewer assets={assets} preview={preview} mode={mode} />
        <div className="row-start-4 flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 px-3 py-2.5 text-xs">
            <span className="text-neutral-600">Simulated flight · illustrative data</span>
            {preview ? <Link href={assets.viewer_url} className="inline-flex items-center gap-1.5 font-bold text-accent-dark hover:underline dark:text-accent">
                <Maximize2 size={14} aria-hidden /> Explore full flight
            </Link> : <a href={assetPath(assets.model)} download className="inline-flex items-center gap-1.5 font-bold text-accent-dark hover:underline dark:text-accent">
                <Download size={14} aria-hidden /> Download 3D model (.glb)
            </a>}
        </div>
    </section>;
}
