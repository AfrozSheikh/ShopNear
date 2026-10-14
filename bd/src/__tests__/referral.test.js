import {
  classifyReferral,
  isBotUserAgent,
  normalizeLandingPath,
  normalizeSlug,
  PRIVATE_PATH,
} from '../utils/referral.js';

describe('classifyReferral', () => {
  it('recognises every Reddit host as reddit/social', () => {
    for (const host of ['reddit.com', 'www.reddit.com', 'old.reddit.com', 'out.reddit.com', 'redd.it']) {
      expect(classifyReferral({ referrerHost: host })).toMatchObject({ source: 'reddit', medium: 'social' });
    }
  });

  it('prefers utm tags, which survive Reddit apps that send no referrer', () => {
    expect(classifyReferral({ utmSource: 'reddit', utmMedium: 'referral', utmCampaign: 'r/pune answers' }))
      .toEqual({ source: 'reddit', medium: 'referral', campaign: 'rpune-answers', otherHost: '' });
  });

  it('treats no referrer, and navigation within Buyntra, as direct', () => {
    expect(classifyReferral({})).toMatchObject({ source: 'direct', medium: 'none' });
    expect(classifyReferral({ referrerHost: 'www.buyntra.in' })).toMatchObject({ source: 'direct' });
  });

  it('classifies search engines as organic, including country domains', () => {
    expect(classifyReferral({ referrerHost: 'www.google.co.in' })).toMatchObject({ source: 'google', medium: 'organic' });
    expect(classifyReferral({ referrerHost: 'bing.com' })).toMatchObject({ source: 'bing', medium: 'organic' });
  });

  it('keeps the host of unrecognised referrers only', () => {
    expect(classifyReferral({ referrerHost: 'news.ycombinator.com' }))
      .toEqual({ source: 'other', medium: 'referral', campaign: '', otherHost: 'news.ycombinator.com' });
    expect(classifyReferral({ referrerHost: 'reddit.com' }).otherHost).toBe('');
  });

  it('drops values that are not plausible hosts or slugs', () => {
    expect(classifyReferral({ referrerHost: '<script>' })).toMatchObject({ source: 'direct' });
    expect(classifyReferral({ utmSource: '{"$ne":1}' }).source).toBe('other');
    expect(normalizeSlug('x'.repeat(100))).toHaveLength(40);
    // What mongoSanitize leaves of {"$ne":1}: an object, not text.
    expect(classifyReferral({ utmSource: {}, referrerHost: ['reddit.com'] })).toMatchObject({ source: 'direct', otherHost: '' });
    expect(normalizeLandingPath({ $gt: '' })).toBe('/');
  });
});

describe('normalizeLandingPath', () => {
  it('keeps public routes without their query string', () => {
    expect(normalizeLandingPath('/locations/maharashtra/pune?utm_source=reddit')).toBe('/locations/maharashtra/pune');
    expect(normalizeLandingPath('/compare/products/a-vs-b')).toBe('/compare/products/a-vs-b');
    expect(normalizeLandingPath('/sell/')).toBe('/sell');
    expect(normalizeLandingPath('/')).toBe('/');
  });

  it('never stores private or token-bearing paths', () => {
    expect(normalizeLandingPath('/reset-password?token=abc')).toBe(PRIVATE_PATH);
    expect(normalizeLandingPath('/orders/64ab12cd34ef56ab78cd90ef')).toBe(PRIVATE_PATH);
    expect(normalizeLandingPath('/admin/dashboard')).toBe(PRIVATE_PATH);
    expect(normalizeLandingPath(`/shops/${'a'.repeat(200)}`)).toBe(PRIVATE_PATH);
  });
});

describe('isBotUserAgent', () => {
  it('flags crawlers and empty user agents, not browsers', () => {
    expect(isBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)')).toBe(true);
    expect(isBotUserAgent('')).toBe(true);
    expect(isBotUserAgent('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/128 Mobile Safari/537.36')).toBe(false);
  });
});
