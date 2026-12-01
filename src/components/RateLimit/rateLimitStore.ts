import {useSyncExternalStore} from "react";

export const DEFAULT_RETRY_AFTER_SECONDS = 10;

let blockedUntil = 0;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

export const parseRetryAfterSeconds = (value: unknown) => {
    const seconds = Number(value);
    return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : DEFAULT_RETRY_AFTER_SECONDS;
};

export const reportRateLimited = (retryAfter?: unknown, now = Date.now()) => {
    const until = now + parseRetryAfterSeconds(retryAfter) * 1000;
    if (until <= blockedUntil) {
        return;
    }
    blockedUntil = until;
    emit();
};

export const clearRateLimit = () => {
    if (blockedUntil === 0) {
        return;
    }
    blockedUntil = 0;
    emit();
};

export const getRateLimitedUntil = () => blockedUntil;

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};

export const useRateLimitedUntil = () => useSyncExternalStore(subscribe, getRateLimitedUntil, getRateLimitedUntil);

export const isRateLimitResponse = (status?: number) => status === 429;
