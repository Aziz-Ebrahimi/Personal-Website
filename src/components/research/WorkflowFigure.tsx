import { useId } from 'react';
import { assetPath } from '@/lib/assetPath';
import PhenotypeFigure from './PhenotypeFigure';
import MachineLearningFigure from './MachineLearningFigure';
import GwasFigure from './GwasFigure';
import GenomicSelectionFigure from './GenomicSelectionFigure';
import type { WorkflowStepId } from '@/types/researchProject';


export default function WorkflowFigure({ stage, label }: { stage: Exclude<WorkflowStepId, 'sensing'>; label: string }) {
    const id = useId().replace(/:/g, '');
    const text = { fill: 'var(--foreground)', fontSize: 12, fontFamily: 'inherit' };
    const box = (x: number, y: number, w: number, caption: string) => <g><rect x={x} y={y} width={w} height={42} rx={8} fill="var(--background)" stroke="var(--accent)" strokeOpacity=".5"/><text {...text} x={x+w/2} y={y+25} textAnchor="middle">{caption}</text></g>;
    const arrow = (x1: number, y1: number, x2: number, y2: number, dashed = false) => <path d={`M${x1} ${y1}L${x2} ${y2}`} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray={dashed ? '5 4' : undefined} markerEnd={`url(#${id}-arrow)`}/>;
    if (stage === 'features') return <PhenotypeFigure />;
    if (stage === 'ml') return <MachineLearningFigure />;
    if (stage === 'gwas') return <GwasFigure />;
    if (stage === 'selection') return <GenomicSelectionFigure />;
    return <svg viewBox="0 0 560 330" className="w-full" role="img" aria-labelledby={`${id}-title`}><title id={`${id}-title`}>{label} — illustrative research workflow</title><defs><marker id={`${id}-arrow`} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7" fill="var(--accent)"/></marker></defs>
        {stage === 'dl' && <><text {...text} x="280" y="30" textAnchor="middle" fontWeight="bold">Direct imagery → learned representations</text><svg x="15" y="89" width="110" height="120" viewBox="150 22 76 76" preserveAspectRatio="xMidYMid slice"><image href={assetPath('/models/sensing-rgb.webp')} width="374" height="154" /></svg><rect x="15" y="89" width="110" height="120" rx="3" fill="none" stroke="var(--accent)" strokeWidth="2"/><circle cx="70" cy="149" r="35" fill="none" stroke="#ffe600" strokeWidth="2" strokeDasharray="4 3"/><text {...text} x="70" y="232" textAnchor="middle" fontSize="10">Individual-tree patch</text><text {...text} x="70" y="248" textAnchor="middle" fontSize="10">Crown + buffer</text>{arrow(120,151,170,151)}{[0,1].flatMap(l=>[0,1,2,3].flatMap(a=>[0,1,2,3].map(b=><line key={`${l}-${a}-${b}`} x1={190+l*70} y1={85+a*45} x2={260+l*70} y2={85+b*45} stroke="var(--accent)" strokeOpacity=".2"/>)))}{[0,1,2].flatMap(l=>[0,1,2,3].map(i=><circle key={`${l}-${i}`} cx={190+l*70} cy={85+i*45} r="8" fill="var(--background)" stroke="var(--accent)"/>))}{arrow(345,151,385,151)}{box(390,130,155,'Predicted traits')}<text {...text} x="280" y="275" textAnchor="middle">No manual feature extraction</text><text {...text} x="280" y="302" textAnchor="middle">Training labels + independent evaluation</text></>}
    </svg>;
}
