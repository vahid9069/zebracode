'use client';

import { useEffect, useRef, useState } from 'react';
import { AudioLines, Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import { formatNumber } from '@/lib/site';

interface ArticleAudioPlayerProps {
    audioUrl?: string;
    audioDuration?: string;
    title: string;
}

function formatSeconds(sec: number): string {
    if (!Number.isFinite(sec) || sec < 0) return '۰۰:۰۰';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const pad = (n: number) => formatNumber(n).padStart(2, '۰');
    return `${pad(mins)}:${pad(secs)}`;
}

function toPersianTimeText(value?: string): string {
    if (!value) return '';
    return value.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
}

const SPEEDS = [1, 1.25, 1.5] as const;

export default function ArticleAudioPlayer({ audioUrl, audioDuration, title }: ArticleAudioPlayerProps) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [expanded, setExpanded] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [speedIdx, setSpeedIdx] = useState(0);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.playbackRate = SPEEDS[speedIdx];
    }, [speedIdx]);

    if (!audioUrl) {
        return null;
    }

    const togglePlay = async () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (!expanded) setExpanded(true);
        if (playing) {
            audio.pause();
            setPlaying(false);
        } else {
            try {
                await audio.play();
                setPlaying(true);
            } catch {
                setPlaying(false);
            }
        }
    };

    const syncDuration = (el: HTMLAudioElement) => {
        if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
        }
    };

    const seekBy = (delta: number) => {
        const audio = audioRef.current;
        if (!audio) return;
        const rawDuration = duration || audio.duration;
        const seekableEnd = audio.seekable && audio.seekable.length > 0
            ? audio.seekable.end(audio.seekable.length - 1)
            : 0;
        const max = Number.isFinite(rawDuration) && rawDuration > 0
            ? rawDuration
            : (Number.isFinite(seekableEnd) && seekableEnd > 0 ? seekableEnd : 0);
        const target = Math.max(0, audio.currentTime + delta);
        const next = Number.isFinite(max) && max > 0 ? Math.min(target, max) : target;
        audio.currentTime = next;
        setCurrentTime(next);
    };

    const handleRangeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const audio = audioRef.current;
        const next = Number(e.target.value);
        if (!Number.isFinite(next)) return;
        if (audio) {
            audio.currentTime = next;
        }
        setCurrentTime(next);
    };

    const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const displayDuration = effectiveDuration > 0 ? formatSeconds(effectiveDuration) : toPersianTimeText(audioDuration);

    return (
        <div className="mt-4">
            <audio
                ref={audioRef}
                src={audioUrl}
                preload={expanded ? 'auto' : 'metadata'}
                onLoadedMetadata={(e) => syncDuration(e.currentTarget)}
                onDurationChange={(e) => syncDuration(e.currentTarget)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onEnded={() => setPlaying(false)}
                aria-label={`نسخه صوتی: ${title}`}
            />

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
                        onClick={() => setSpeedIdx((prev) => (prev + 1) % SPEEDS.length)}
                        className="self-start rounded-lg border border-[var(--line)] bg-[var(--soft)] px-2.5 py-1 text-xs font-bold text-[var(--ink)] transition hover:border-[var(--brand)] sm:self-auto"
                        dir="ltr"
                        title="تغییر سرعت پخش"
                    >
                        {SPEEDS[speedIdx]}x
                    </button>
                </div>
            )}
        </div>
    );
}
