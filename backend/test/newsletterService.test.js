const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildDailyNewsletter,
  parseTravelAdviceFeed,
} = require('../services/newsletterService');

test('parses recent GOV.UK travel updates and rejects stale or external links', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  const feed = `
    <feed>
      <entry>
        <title>New Zealand</title>
        <updated>2026-12-10T10:00:00Z</updated>
        <link rel="alternate" href="https://www.gov.uk/foreign-travel-advice/new-zealand"/>
        <summary type="xhtml"><div><p>Check warnings &amp; insurance.</p></div></summary>
      </entry>
      <entry>
        <title>Old update</title>
        <updated>2026-11-01T10:00:00Z</updated>
        <link rel="alternate" href="https://www.gov.uk/foreign-travel-advice/old"/>
      </entry>
      <entry>
        <title>External page</title>
        <updated>2026-12-10T10:00:00Z</updated>
        <link rel="alternate" href="https://example.com/travel"/>
      </entry>
    </feed>`;

  const updates = parseTravelAdviceFeed(feed, now);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].title, 'New Zealand');
  assert.equal(updates[0].summary, 'Check warnings & insurance.');
  assert.equal(updates[0].link, 'https://www.gov.uk/foreign-travel-advice/new-zealand');
});

test('builds a hotel-branded digest with rates, attribution, and unsubscribe link', () => {
  const unsubscribeUrl = 'https://villadavincihotel.com/newsletter/unsubscribe?token=sample';
  const newsletter = buildDailyNewsletter({
    date: '2026-12-10',
    travelUpdates: [{
      title: 'Travel advisory',
      summary: 'Updated guidance.',
      link: 'https://www.gov.uk/foreign-travel-advice/example',
    }],
    travelSourceUrl: 'https://www.gov.uk/foreign-travel-advice',
    roomRates: [{ category: 'Standard', price: 55000 }],
    exchangeRate: 1383.52,
  }, unsubscribeUrl);

  assert.match(newsletter.text, /Villa Da Vinci Hotels/);
  assert.match(newsletter.text, /Standard: from ₦55,000 per night/);
  assert.match(newsletter.text, /Open Government Licence v3\.0/);
  assert.match(newsletter.html, /Frankfurter API/);
  assert.match(newsletter.html, /Unsubscribe from daily emails/);
  assert.ok(newsletter.text.includes(unsubscribeUrl));
});
