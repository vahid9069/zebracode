'use client';

import type { ChangeEvent } from 'react';
import { AudioLines, Headphones, Mic, Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import {
    formatSeconds,
    toPersianTimeText,
    useArticleAudio,
} from '@/components/ArticleAudioContext';

export default function ArticleAudioPlayer() {
    const {
        hasAudio,
        tracks,
        activeTrack,
        playing,
        expanded,
        currentTime,
        duration,
        audioDuration,
        speed,
        selectTrack,
        togglePlay,
        seekBy,
        seekTo,
        cycleSpeed,
    } = useArticleAudio();

    if (!hasAudio || !activeTrack) {
        return null;
    }

    const handleRangeChange = (e: ChangeEvent<HTMLInputElement>) => {
        const next = Number(e.target.value);
        if (!Number.isFinite(next)) return;
        seekTo(next);
    };

    const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const displayDuration = effectiveDuration > 0 ? formatSeconds(effectiveDuration) : toPersianTimeText(audioDuration);
    const hasMultipleTracks = tracks.length > 1;

    return (
        <div className="mt-4">
            {!expanded ? (
                <div className="flex flex-wrap items-center gap-2.5">
                    {tracks.map((track) => {
                        const isReview = track.id === 'review';
                        const trackDur = toPersianTimeText(track.duration);
                        const label =
                            tracks.length === 1 && !isReview
                                ? 'به مقاله گوش بده'
                                : track.label;

                        return (
                            <button
                                key={track.id}
                                type="button"
                                onClick={() => selectTrack(track.id, true)}
                                className={
                                    isReview
                                        ? 'inline-flex items-center gap-2.5 rounded-full border border-indigo-500/40 bg-indigo-950/90 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-900 dark:border-indigo-400/40'
                                        : 'inline-flex items-center gap-2.5 rounded-full border border-slate-700/80 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:border-slate-600 dark:bg-slate-800'
                                }
                            >
                                <span
                                    className={
                                        isReview
                                            ? 'grid h-7 w-7 place-items-center rounded-full bg-indigo-500 text-white'
                                            : 'grid h-7 w-7 place-items-center rounded-full bg-rose-600 text-white'
                                    }
                                >
                                    <Play size={13} fill="currentColor" aria-hidden="true" />
                                </span>
                                <span>
                                    {label}
                                    {trackDur ? ` (${trackDur})` : ''}
                                </span>
                                {isReview ? (
                                    <Mic size={14} className="opacity-85" aria-hidden="true" />
                                ) : (
                                    <AudioLines size={15} className="opacity-80" aria-hidden="true" />
                                )}
                            </button>
                        );
                    })}
                </div>
            ) : (
                <div className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5 shadow-sm">
                    {hasMultipleTracks && (
                        <div
                            className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] pb-2.5"
                            role="tablist"
                            aria-label="انتخاب نسخه صوتی"
                        >
                            {tracks.map((track) => {
                                const isActive = track.id === activeTrack.id;
                                const isReview = track.id === 'review';
                                const trackDur = toPersianTimeText(track.duration);

                                return (
                                    <button
                                        key={track.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => selectTrack(track.id, true)}
                                        className={
                                            isActive
                                                ? isReview
                                                    ? 'inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-sm transition'
                                                    : 'inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white shadow-sm transition'
                                                : 'inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--soft)] px-3 py-1 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--ink)]'
                                        }
                                    >
                                        {isReview ? (
                                            <Mic size={13} aria-hidden="true" />
                                        ) : (
                                            <Headphones size={13} aria-hidden="true" />
                                        )}
                                        <span>{track.label}</span>
                                        {trackDur && (
                                            <span className="opacity-80" dir="ltr">
                                                ({trackDur})
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={togglePlay}
                                aria-label={playing ? 'توقف پخش' : 'پخش صوت'}
                                className={
                                    activeTrack.id === 'review'
                                        ? 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-600 text-white transition hover:bg-indigo-700'
                                        : 'grid h-9 w-9 shrink-0 place-items-center rounded-full bg-rose-600 text-white transition hover:bg-rose-700'
                                }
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
                                className={
                                    activeTrack.id === 'review'
                                        ? 'h-2 flex-1 cursor-pointer accent-indigo-600'
                                        : 'h-2 flex-1 cursor-pointer accent-rose-600'
                                }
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
                </div>
            )}
        </div>
    );
}
