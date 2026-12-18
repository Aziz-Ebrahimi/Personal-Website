import type { CardPageConfig } from '@/types/page';

export default function TeachingPage({ config }: { config: CardPageConfig }) {
    return (
        <div>
            <h1 className="mb-6 text-3xl font-bold font-serif text-primary">{config.title}</h1>
            {config.items.map(course => (
                <article key={course.title} className="overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
                    <header className="bg-emerald-950 px-5 py-6 text-white sm:p-7">
                        <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-emerald-200">{course.date} · University of Georgia</p>
                        <h2 className="max-w-xl text-3xl font-bold font-serif sm:text-4xl">{course.title}</h2>
                        <p className="mt-3 text-sm text-emerald-100">{course.subtitle}</p>
                        <p className="mt-5 max-w-2xl leading-relaxed text-emerald-50">{course.content}</p>
                        {course.description && <p className="mt-4 max-w-2xl leading-relaxed text-emerald-100">{course.description}</p>}
                        <div className="mt-6 flex flex-wrap gap-2">{course.tags?.map(tag => <span key={tag} className="rounded-full border border-emerald-700 px-3 py-1 text-xs text-emerald-100">{tag}</span>)}</div>
                    </header>
                </article>
            ))}
        </div>
    );
}
