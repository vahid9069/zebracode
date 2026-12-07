'use client';

import type { ChangeEvent } from 'react';
import { AudioLines, Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import {
    formatSeconds,
    toPersianTimeText,
    useArticleAudio,
} from '@/components/ArticleAudioContext';

export default function ArticleAudioPlayer() {
    const {
        hasAudio,
        playing,
        expanded,
        currentTime,
        duration,
        audioDuration,
        speed,
        togglePlay,
        seekBy,
        seekTo,
        cycleSpeed,
    } = useArticleAudio();

    if (!hasAudio) {
        return null;
    }

    const handleRangeChange = (e: ChangeEvent<HTMLInputElement>) => {
        const next = Number(e.target.value);
        if (!Number.isFinite(next)) return;
        seekTo(next);
    };

    const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const displayDuration = effectiveDuration > 0 ? formatSeconds(effectiveDuration) : toPersianTimeText(audioDuration);

    return (
        <div className="mt-4">
            {!expanded ? (
                <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-3 rounded-full border border-slate-700/80 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:border-slate-600 dark:bg-slate-800"
                >
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-rose-600 text-white">
                        <Play size={13} fill="currentColor" aria-hidden="true" />
                    </span>
                    <span>
                        به مقاله گوش بده{displayDuration ? ` (${displayDuration})` : ''}
                    </span>
                    <AudioLines size={15} className="opacity-80" aria-hidden="true" />
                </button>
            ) : (
                <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5 shadow-sm sm:flex-row sm:items-center sm:gap-4">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={togglePlay}
                            aria-label={playing ? 'توقف پخش' : 'پخش صوت'}
                            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rose-600 text-white transition hover:bg-rose-700"
                        >
                            {playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                        </button>
                        <button
                            type="button"
                            onClick={() => seekBy(-15)}
                            aria-label="۱۵ ثانیه به عقب"
                            title="۱۵ ثانیه عقب"
                            className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition hover:text-[var(--ink)]"
                        >
                            <RotateCcw size={14} />
                        </button>
                        <button
                            type="button"
                            onClick={() => seekBy(15)}
                            aria-label="۱۵ ثانیه به جلو"
                            title="۱۵ ثانیه جلو"
                            className="grid h-8 w-8 place-items-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition hover:text-[var(--ink)]"
                        >
                            <RotateCw size={14} />
                        </button>
                    </div>

                    <div className="flex flex-1 items-center gap-2.5" dir="ltr">
                        <span className="min-w-[40px] text-center text-[11px] font-medium text-[var(--muted)]">
                            {formatSeconds(currentTime)}
                        </span>
                        <input
                            type="range"
                            min={0}
                            max={effectiveDuration || 0}
                            step={0.5}
                            value={effectiveDuration > 0 ? Math.min(currentTime, effectiveDuration) : 0}
                            onChange={handleRangeChange}
                            dir="ltr"
                            aria-label="نوار پیشرفت صوت"
                            className="h-2 flex-1 cursor-pointer accent-rose-600"
                        />
                        <span className="min-w-[40px] text-center text-[11px] font-medium text-[var(--muted)]">
                            {displayDuration || '۰۰:۰۰'}
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={cycleSpeed}
                        className="self-start rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--brand)] sm:self-auto"
                        dir="ltr"
                        title="تغییر سرعت پخش"
                    >
                        {speed}x
                    </button>
                </div>
            )}
        </div>
    );
}
