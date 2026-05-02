import { describe, expect, it } from 'vitest';
import { buildFallbackMapsUrl } from '../src/googleLinks.js';

describe('buildFallbackMapsUrl', () => {
  it('creates a Google Maps search URL from restaurant address data', () => {
    const url = buildFallbackMapsUrl({
      name: 'Test Bistro',
      address: '1 Walnut St',
      city: 'Philadelphia',
      state: 'PA'
    });

    expect(url).toContain('google.com/maps/search/');
    expect(url).toContain(encodeURIComponent('Test Bistro, 1 Walnut St, Philadelphia, PA'));
  });
});
