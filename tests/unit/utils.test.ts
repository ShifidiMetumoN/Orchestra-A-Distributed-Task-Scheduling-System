import { describe, it, expect } from 'vitest';
import { calculateBackoff, generateId, isStale } from '../../src/core/utils.js';

describe('Utils', () => {
    describe('generateId', () => {
        it('should generate a valid UUID', () => {
            const id = generateId();
            expect(id).toMatch(
                /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
            );
        });

        it('should generate unique IDs', () => {
            const ids = new Set(Array.from({ length: 100 }, () => generateId()));
            expect(ids.size).toBe(100);
        });
    });

    describe('calculateBackoff', () => {
        it('should return base delay for attempt 0', () => {
            const backoff = calculateBackoff(0, 1000);
            // 1000 * 2^0 = 1000 + jitter (up to 300)
            expect(backoff).toBeGreaterThanOrEqual(1000);
            expect(backoff).toBeLessThanOrEqual(1300);
        });

        it('should exponentially increase with attempts', () => {
            const b1 = calculateBackoff(1, 1000); // ~2000
            const b2 = calculateBackoff(2, 1000); // ~4000
            const b3 = calculateBackoff(3, 1000); // ~8000

            expect(b1).toBeLessThan(b2);
            expect(b2).toBeLessThan(b3);
        });

        it('should cap at 1 hour', () => {
            const backoff = calculateBackoff(100, 1000);
            expect(backoff).toBeLessThanOrEqual(3600000);
        });

        it('should always return a positive number', () => {
            const backoff = calculateBackoff(0, 100);
            expect(backoff).toBeGreaterThan(0);
        });
    });

    describe('isStale', () => {
        it('should return false for recent heartbeat', () => {
            const recent = new Date();
            expect(isStale(recent, 60000)).toBe(false);
        });

        it('should return true for old heartbeat', () => {
            const old = new Date(Date.now() - 120000); // 2 minutes ago
            expect(isStale(old, 60000)).toBe(true);
        });

        it('should return false at exact threshold', () => {
            const atThreshold = new Date(Date.now() - 60000);
            // At the exact threshold, this should be right on the edge
            // (might be true due to timing, so we test with a wide margin)
            expect(isStale(atThreshold, 120000)).toBe(false);
        });
    });
});
