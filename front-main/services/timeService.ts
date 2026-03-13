/**
 * Time service
 * Provides server time for validation (Tashkent timezone UTC+5)
 */

import { api } from './api';

export interface ServerTime {
    iso: string;
    date: string; // YYYY-MM-DD
    time: string; // HH:MM
    timestamp: number;
    timezone: string;
    utc_offset: string;
}

let cachedServerTime: ServerTime | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 60000; // 1 minute cache

/**
 * Get current server time (Tashkent timezone)
 * Uses caching to avoid excessive API calls
 */
export async function getServerTime(): Promise<ServerTime> {
    const now = Date.now();

    // Return cached value if still valid
    if (cachedServerTime && (now - cacheTimestamp) < CACHE_DURATION) {
        // Adjust cached time by elapsed seconds
        const elapsedSeconds = Math.floor((now - cacheTimestamp) / 1000);
        const adjustedDate = new Date(cachedServerTime.timestamp * 1000 + elapsedSeconds * 1000);

        return {
            ...cachedServerTime,
            date: adjustedDate.toISOString().split('T')[0],
            time: adjustedDate.toTimeString().slice(0, 5),
            timestamp: cachedServerTime.timestamp + elapsedSeconds
        };
    }

    try {
        const response: any = await api.get('/system/time');
        cachedServerTime = response.data;
        cacheTimestamp = now;
        return cachedServerTime!;
    } catch (error) {
        console.error('[timeService] Failed to fetch server time, using local time:', error);
        // Fallback to local time if server is unavailable
        const localNow = new Date();
        return {
            iso: localNow.toISOString(),
            date: localNow.toISOString().split('T')[0],
            time: localNow.toTimeString().slice(0, 5),
            timestamp: Math.floor(localNow.getTime() / 1000),
            timezone: 'Local',
            utc_offset: 'unknown'
        };
    }
}

/**
 * Get server date only (YYYY-MM-DD)
 */
export async function getServerDate(): Promise<string> {
    const time = await getServerTime();
    return time.date;
}

/**
 * Get server time only (HH:MM)
 */
export async function getServerTimeOnly(): Promise<string> {
    const time = await getServerTime();
    return time.time;
}

/**
 * Clear cached time (useful for forcing refresh)
 */
export function clearTimeCache(): void {
    cachedServerTime = null;
    cacheTimestamp = 0;
}

export default {
    getServerTime,
    getServerDate,
    getServerTimeOnly,
    clearTimeCache
};
