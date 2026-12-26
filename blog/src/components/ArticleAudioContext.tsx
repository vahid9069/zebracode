'use client';

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { formatNumber } from '@/lib/site';

const SPEEDS = [1, 1.25, 1.5] as const;

export type AudioTrackId = 'summary' | 'review';

export interface AudioTrack {
    id: AudioTrackId;
    label: string;
    shortLabel: string;
    url: string;
    duration?: string;
}

export function formatSeconds(sec: number): string {
    if (!Number.isFinite(sec) || sec < 0) return '۰۰:۰۰';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const pad = (n: number) => formatNumber(n).padStart(2, '۰');
    return `${pad(mins)}:${pad(secs)}`;
}

export function toPersianTimeText(value?: string): string {
    if (!value) return '';
    return value.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
}

interface ArticleAudioContextValue {
    hasAudio: boolean;
    tracks: AudioTrack[];
    activeTrack: AudioTrack | null;
    playing: boolean;
    expanded: boolean;
    currentTime: number;
    duration: number;
    audioDuration?: string;
    speed: number;
    setExpanded: (expanded: boolean) => void;
    selectTrack: (trackId: AudioTrackId, autoPlay?: boolean) => Promise<void>;
    togglePlay: () => Promise<void>;
    seekBy: (delta: number) => void;
    seekTo: (time: number) => void;
    cycleSpeed: () => void;
}

const DEFAULT_CONTEXT: ArticleAudioContextValue = {
    hasAudio: false,
    tracks: [],
    activeTrack: null,
    playing: false,
    expanded: false,
    currentTime: 0,
    duration: 0,
    audioDuration: undefined,
    speed: 1,
    setExpanded: () => {},
    selectTrack: async () => {},
    togglePlay: async () => {},
    seekBy: () => {},
    seekTo: () => {},
    cycleSpeed: () => {},
};

const ArticleAudioContext = createContext<ArticleAudioContextValue>(DEFAULT_CONTEXT);

interface ArticleAudioProviderProps {
    audioUrl?: string;
    audioDuration?: string;
    reviewAudioUrl?: string;
    reviewAudioDuration?: string;
    title: string;
    children: ReactNode;
}

function getMaxSeekableTime(audio: HTMLAudioElement, stateDuration: number): number {
    const rawDuration = stateDuration || audio.duration;
    const seekableEnd =
        audio.seekable && audio.seekable.length > 0
            ? audio.seekable.end(audio.seekable.length - 1)
            : 0;
    if (Number.isFinite(rawDuration) && rawDuration > 0) {
        return rawDuration;
    }
    if (Number.isFinite(seekableEnd) && seekableEnd > 0) {
        return seekableEnd;
    }
    return 0;
}

export function ArticleAudioProvider({
    audioUrl,
    audioDuration,
    reviewAudioUrl,
    reviewAudioDuration,
    title,
    children,
}: ArticleAudioProviderProps) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const pendingAutoPlayRef = useRef(false);

    const tracks = useMemo<AudioTrack[]>(() => {
        const list: AudioTrack[] = [];
        if (audioUrl) {
            list.push({
                id: 'summary',
                label: 'خلاصه مقاله',
                shortLabel: 'خلاصه',
                url: audioUrl,
                duration: audioDuration,
            });
        }
        if (reviewAudioUrl) {
            list.push({
                id: 'review',
                label: 'نقد و بررسی عمیق',
                shortLabel: 'نقد عمیق',
                url: reviewAudioUrl,
                duration: reviewAudioDuration,
            });
        }
        return list;
    }, [audioUrl, audioDuration, reviewAudioUrl, reviewAudioDuration]);

    const [activeTrackId, setActiveTrackId] = useState<AudioTrackId>(
        audioUrl ? 'summary' : 'review'
    );
    const [expanded, setExpanded] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [speedIdx, setSpeedIdx] = useState(0);

    const activeTrack = useMemo<AudioTrack | null>(() => {
        if (tracks.length === 0) return null;
        return tracks.find((t) => t.id === activeTrackId) ?? tracks[0];
    }, [tracks, activeTrackId]);

    const hasAudio = tracks.length > 0;
    const speed = SPEEDS[speedIdx];
    const activeUrl = activeTrack?.url;

    // Reset state when article audio sources change
    useEffect(() => {
        setActiveTrackId(audioUrl ? 'summary' : 'review');
        setExpanded(false);
        setPlaying(false);
        setCurrentTime(0);
        setDuration(0);
        setSpeedIdx(0);
        pendingAutoPlayRef.current = false;
    }, [audioUrl, reviewAudioUrl]);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.playbackRate = speed;
    }, [speed, activeUrl]);

    // When active track URL changes, reload and optionally auto-play
    useEffect(() => {
        const audio = audioRef.current;
        setCurrentTime(0);
        setDuration(0);
        if (!audio || !activeUrl) {
            setPlaying(false);
            return;
        }
        audio.load();
        if (pendingAutoPlayRef.current) {
            pendingAutoPlayRef.current = false;
            audio
                .play()
                .then(() => setPlaying(true))
                .catch(() => setPlaying(false));
        } else {
            setPlaying(false);
        }
    }, [activeUrl]);

    const syncDuration = useCallback((el: HTMLAudioElement) => {
        if (Number.isFinite(el.duration) && el.duration > 0) {
            setDuration(el.duration);
        }
    }, []);

    const togglePlay = useCallback(async () => {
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
    }, [expanded, playing]);

    const selectTrack = useCallback(
        async (trackId: AudioTrackId, autoPlay = false) => {
            const target = tracks.find((t) => t.id === trackId);
            if (!target) return;
            if (!expanded) setExpanded(true);

            if (activeTrack?.id === trackId) {
                if (autoPlay && !playing) {
                    const audio = audioRef.current;
                    if (audio) {
                        try {
                            await audio.play();
                            setPlaying(true);
                        } catch {
                            setPlaying(false);
                        }
                    }
                }
                return;
            }

            pendingAutoPlayRef.current = autoPlay || playing;
            setActiveTrackId(trackId);
        },
        [tracks, expanded, activeTrack?.id, playing]
    );

    const seekBy = useCallback(
        (delta: number) => {
            if (!Number.isFinite(delta)) return;
            const audio = audioRef.current;
            if (!audio) return;
            const max = getMaxSeekableTime(audio, duration);
            const target = Math.max(0, audio.currentTime + delta);
            const next = Number.isFinite(max) && max > 0 ? Math.min(target, max) : target;
            audio.currentTime = next;
            setCurrentTime(next);
        },
        [duration]
    );

    const seekTo = useCallback(
        (time: number) => {
            if (!Number.isFinite(time)) return;
            const audio = audioRef.current;
            const target = Math.max(0, time);
            if (audio) {
                const max = getMaxSeekableTime(audio, duration);
                const next = Number.isFinite(max) && max > 0 ? Math.min(target, max) : target;
                audio.currentTime = next;
                setCurrentTime(next);
            } else {
                setCurrentTime(target);
            }
        },
        [duration]
    );

    const cycleSpeed = useCallback(() => {
        setSpeedIdx((prev) => (prev + 1) % SPEEDS.length);
    }, []);

    const value = useMemo<ArticleAudioContextValue>(
        () => ({
            hasAudio,
            tracks,
            activeTrack,
            playing,
            expanded,
            currentTime,
            duration,
            audioDuration: activeTrack?.duration,
            speed,
            setExpanded,
            selectTrack,
            togglePlay,
            seekBy,
            seekTo,
            cycleSpeed,
        }),
        [
            hasAudio,
            tracks,
            activeTrack,
            playing,
            expanded,
            currentTime,
            duration,
            speed,
            selectTrack,
            togglePlay,
            seekBy,
            seekTo,
            cycleSpeed,
        ]
    );

    return (
        <ArticleAudioContext.Provider value={value}>
            {activeUrl && (
                <audio
                    ref={audioRef}
                    src={activeUrl}
                    preload={expanded ? 'auto' : 'metadata'}
                    onLoadedMetadata={(e) => syncDuration(e.currentTarget)}
                    onDurationChange={(e) => syncDuration(e.currentTarget)}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onEnded={() => setPlaying(false)}
                    aria-label={`${activeTrack?.label ?? 'نسخه صوتی'}: ${title}`}
                />
            )}
            {children}
        </ArticleAudioContext.Provider>
    );
}

export function useArticleAudio(): ArticleAudioContextValue {
    return useContext(ArticleAudioContext);
}
