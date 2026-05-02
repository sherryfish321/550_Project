import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getOptimizationReportsSnapshot, refreshOptimizationReports } from '../src/api.js';

describe('optimization report refresh', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('loads recent optimization reports from the backend feed', async () => {
    const reports = [
      {
        path: '/api/businesses/search?city=Philadelphia',
        status: 'success',
        mode: 'enabled',
        summary: 'Planner used index scan nodes.',
        details: ['Referenced indexes: idx_business_city_state.'],
        durationMs: 123,
        capturedAt: '2026-05-02T20:10:00.000Z'
      }
    ];

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => reports
    });

    const snapshot = await refreshOptimizationReports();

    expect(snapshot).toEqual(reports);
    expect(getOptimizationReportsSnapshot()).toEqual(reports);
  });
});
