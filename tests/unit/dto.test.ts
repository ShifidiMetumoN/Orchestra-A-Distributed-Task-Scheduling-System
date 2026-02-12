import { describe, it, expect } from 'vitest';
import { CreateJobSchema, ListJobsQuerySchema } from '../../src/core/dto.js';

describe('DTO Validation', () => {
    describe('CreateJobSchema', () => {
        it('should validate a valid job creation request', () => {
            const input = {
                name: 'send-welcome-email',
                type: 'email',
                payload: { to: 'user@example.com', template: 'welcome' },
                priority: 'high',
            };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.name).toBe('send-welcome-email');
                expect(result.data.type).toBe('email');
                expect(result.data.priority).toBe('high');
                // Defaults
                expect(result.data.retryPolicy?.maxRetries).toBe(3);
                expect(result.data.retryPolicy?.backoffMs).toBe(1000);
                expect(result.data.timeoutMs).toBe(300000);
            }
        });

        it('should reject empty name', () => {
            const input = { name: '', type: 'email' };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(false);
        });

        it('should reject empty type', () => {
            const input = { name: 'test', type: '' };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(false);
        });

        it('should reject invalid priority', () => {
            const input = { name: 'test', type: 'email', priority: 'ultra' };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(false);
        });

        it('should apply default values', () => {
            const input = { name: 'test', type: 'email' };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.priority).toBe('normal');
                expect(result.data.payload).toEqual({});
                expect(result.data.cronExpression).toBeNull();
                expect(result.data.scheduledAt).toBeNull();
            }
        });

        it('should accept cron expression', () => {
            const input = {
                name: 'weekly-report',
                type: 'report',
                cronExpression: '0 9 * * 1',
            };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.cronExpression).toBe('0 9 * * 1');
            }
        });

        it('should validate retry policy bounds', () => {
            const input = {
                name: 'test',
                type: 'email',
                retryPolicy: { maxRetries: 25, backoffMs: 500 },
            };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(false); // maxRetries > 20
        });

        it('should validate timeout bounds', () => {
            const input = { name: 'test', type: 'email', timeoutMs: 500 };
            const result = CreateJobSchema.safeParse(input);
            expect(result.success).toBe(false); // timeoutMs < 1000
        });
    });

    describe('ListJobsQuerySchema', () => {
        it('should apply defaults to empty query', () => {
            const result = ListJobsQuerySchema.safeParse({});
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.page).toBe(1);
                expect(result.data.limit).toBe(20);
                expect(result.data.sortBy).toBe('created_at');
                expect(result.data.sortOrder).toBe('desc');
            }
        });

        it('should accept valid filter parameters', () => {
            const result = ListJobsQuerySchema.safeParse({
                status: 'running',
                type: 'email',
                priority: 'high',
                page: '2',
                limit: '50',
            });
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.status).toBe('running');
                expect(result.data.page).toBe(2);
                expect(result.data.limit).toBe(50);
            }
        });

        it('should coerce string numbers', () => {
            const result = ListJobsQuerySchema.safeParse({ page: '3', limit: '10' });
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.page).toBe(3);
                expect(result.data.limit).toBe(10);
            }
        });

        it('should reject limit over 100', () => {
            const result = ListJobsQuerySchema.safeParse({ limit: '200' });
            expect(result.success).toBe(false);
        });
    });
});
