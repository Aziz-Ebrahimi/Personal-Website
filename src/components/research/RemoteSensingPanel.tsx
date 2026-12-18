'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Check } from 'lucide-react';
import type { FlightAssets } from '@/types/researchProject';
import FlightExperience from './FlightExperience';
import { assetPath } from '@/lib/assetPath';

const modes = [
    { id: 'rgb', name: 'RGB', detail: 'Natural canopy' },
    { id: 'multispectral', name: 'Multispectral', detail: 'Vegetation vigor' },
    { id: 'hyperspectral', name: 'Hyperspectral', detail: 'Spectral swath' },
    { id: 'lidar', name: 'LiDAR', detail: 'Canopy height' },
] as const;

export type SensingMode = typeof modes[number]['id'];

export default function RemoteSensingPanel({ flight, preview = true }: { flight?: FlightAssets; preview?: boolean }) {
    const [mode, setMode] = useState<SensingMode>('rgb');
    if (!flight) return null;
    return <div className={`grid gap-3 ${preview ? 'lg:grid-cols-[minmax(0,1fr)_260px]' : 'lg:grid-cols-[minmax(0,1fr)_280px]'}`}>
        <FlightExperience assets={flight} preview={preview} mode={mode} />
        <div role="group" aria-label="Sensing layer" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1 lg:grid-rows-4 lg:gap-3">
            {modes.map(({ id, name, detail }) => <button key={id} type="button" aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className={`relative flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border p-2 transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:p-3 lg:text-left ${mode === id ? 'border-accent bg-accent/10 ring-1 ring-inset ring-accent' : 'border-primary/15 hover:border-accent hover:bg-accent/5'}`}>
                <span className="relative h-12 w-[90px] shrink-0 lg:h-14">
                    <Image src={assetPath('/models/sensing-' + id + '.webp')} alt="" unoptimized fill sizes="90px"
                        className={id === 'rgb' ? 'rounded-md object-cover' : 'object-contain'} />
                </span>
                <span className="block text-[13px] font-bold leading-5 text-primary sm:text-sm">{name}
                    <span className="block text-xs font-normal text-neutral-600">{detail}</span>
                </span>
                {mode === id && <span className="absolute right-1.5 top-1.5 rounded-full bg-accent-dark p-0.5 text-white"><Check size={12} strokeWidth={3} aria-hidden /></span>}
            </button>)}
        </div>
    </div>;
}
