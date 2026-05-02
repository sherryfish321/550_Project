import { beforeAll, describe, expect, it } from 'vitest';

let buildGoogleMapsSearchUrl;
let buildGoogleWriteReviewUrl;
let requestWantsOptimizations;
let summarizePlan;

beforeAll(async () => {
  process.env.PGHOST = process.env.PGHOST || 'localhost';
  process.env.PGDATABASE = process.env.PGDATABASE || 'testdb';
  process.env.PGUSER = process.env.PGUSER || 'tester';
  process.env.PGPASSWORD = process.env.PGPASSWORD || 'secret';
  process.env.GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || 'test-google-client-id';

  ({
    buildGoogleMapsSearchUrl,
    buildGoogleWriteReviewUrl,
    requestWantsOptimizations,
    summarizePlan
  } = await import('../server.js'));
});

describe('server helper utilities', () => {
  it('builds a Google Maps search URL from restaurant fields', () => {
    const url = buildGoogleMapsSearchUrl({
      name: 'Test Bistro',
      address: '1 Walnut St',
      city: 'Philadelphia',
      state: 'PA'
    });

    expect(url).toContain('google.com/maps/search/');
    expect(url).toContain(encodeURIComponent('Test Bistro, 1 Walnut St, Philadelphia, PA'));
  });

  it('builds a Google review deep link from a place id', () => {
    expect(buildGoogleWriteReviewUrl('place-123')).toBe('https://search.google.com/local/writereview?placeid=place-123');
  });

  it('treats the optimization header as enabled unless explicitly false', () => {
    expect(requestWantsOptimizations({ get: () => undefined })).toBe(true);
    expect(requestWantsOptimizations({ get: () => 'false' })).toBe(false);
  });

  it('summarizes index and join planner features from a query plan', () => {
    const summary = summarizePlan({
      'Node Type': 'Nested Loop',
      Plans: [
        {
          'Node Type': 'Index Scan',
          'Index Name': 'idx_business_city_state'
        },
        {
          'Node Type': 'Memoize'
        }
      ]
    });

    expect(summary.mode).toBe('enabled');
    expect(summary.details.join(' ')).toContain('index scan');
    expect(summary.details.join(' ')).toContain('idx_business_city_state');
    expect(summary.details.join(' ')).toContain('nested loop');
    expect(summary.details.join(' ')).toContain('memoize');
  });
});
