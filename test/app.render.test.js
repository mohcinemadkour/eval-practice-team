import { SELF } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { content } from '../app/src/content.js';
import { esc, renderPage } from '../app/src/render.js';
import { resetRateLimit } from '../app/src/ratelimit.js';

const BASE = 'https://clinic.test';
const XSS = `<script>alert("x")</script><img src=x onerror='alert(1)'>&`;

/** @param {Record<string, unknown>} body */
async function create(body) {
  const res = await SELF.fetch(`${BASE}/api/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.0.0.${Math.random()}` },
    body: JSON.stringify(body)
  });
  expect(res.status).toBe(201);
  return /** @type {any} */ (await res.json());
}

/** @param {string} [path] */
async function page(path = '/') {
  const res = await SELF.fetch(BASE + path);
  expect(res.status).toBe(200);
  expect(res.headers.get('Content-Type')).toContain('text/html');
  return res.text();
}

/** @type {any} */
const row = {
  id: 1,
  title: 'T',
  description: '',
  system_type: 'rag',
  stage: 'idea',
  status: 'new',
  status_note: '',
  votes: 0,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z'
};

beforeEach(async () => {
  resetRateLimit();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM votes'),
    env.DB.prepare('DELETE FROM leads'),
    env.DB.prepare('DELETE FROM requests')
  ]);
});

describe('esc', () => {
  it('escapes HTML special characters', () => {
    expect(esc(`<a href="x" title='y'>&</a>`)).toBe(
      '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;'
    );
    expect(esc(null)).toBe('');
    expect(esc(undefined)).toBe('');
    expect(esc(5)).toBe('5');
  });
});

describe('GET /', () => {
  it('renders the offer, the form, the privacy note and the empty state', async () => {
    const html = await page();
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain(esc(content.headline));
    expect(html).toContain(esc(content.offer));
    expect(html).toContain('<form method="post" action="/api/requests">');
    expect(html).toContain('name="consent"');
    expect(html).toContain('class="privacy"');
    expect(html).toContain('only to reply');
    expect(html).toContain('No public questions yet');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('Thank you');
  });

  it('renders the owner copy and book-a-call link, never a placeholder', async () => {
    const html = await page();
    expect(html).not.toContain('TODO(owner)');
    expect(html).toContain(esc(content.ownerName));
    expect(html).toContain(`href="${esc(content.bookCallUrl)}"`);
  });

  it('hides placeholder owner copy and an empty book-a-call link', () => {
    const html = renderPage({ requests: [], content: { ...content, ownerName: 'TODO(owner)', ownerBio: '', bookCallUrl: '' } });
    expect(html).not.toContain('TODO(owner)');
    expect(html).not.toContain('Run by');
    expect(html).not.toContain('Book a call');
  });

  it('shows a confirmation after a form submission', async () => {
    const html = await page('/?submitted=1');
    expect(html).toContain('Thank you, your question was submitted.');
  });

  it('escapes every user string on the public board', async () => {
    await create({ title: `T ${XSS}`, description: `D ${XSS}` });
    const html = await page();
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    expect(html).toContain('onerror=&#39;alert(1)&#39;');
    expect(html).not.toContain('No public questions yet');
  });

  it('escapes the admin status note on the board', async () => {
    const r = await create({ title: 'Has a note' });
    await SELF.fetch(`${BASE}/api/admin/requests/${r.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-admin-token' },
      body: JSON.stringify({ status: 'answered', status_note: `<i>${XSS}</i>` })
    });
    const html = await page();
    expect(html).toContain('&lt;i&gt;');
    expect(html).not.toContain('<i>');
    expect(html).toContain('Answered');
  });

  it('renders vote forms with counts, most votes first', async () => {
    const a = await create({ title: 'Less popular' });
    const b = await create({ title: 'More popular' });
    await SELF.fetch(`${BASE}/api/requests/${b.id}/vote`, {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '10.1.1.1' }
    });
    const html = await page();
    expect(html).toContain(`action="/api/requests/${b.id}/vote"`);
    expect(html).toContain(`action="/api/requests/${a.id}/vote"`);
    expect(html.indexOf('More popular')).toBeLessThan(html.indexOf('Less popular'));
    expect(html).toContain('aria-label="1 vote"');
    expect(html).toContain('aria-label="0 votes"');
  });
});

describe('renderPage', () => {
  it('renders owner name, bio and book-a-call link once configured', () => {
    const html = renderPage({
      requests: [],
      content: {
        ...content,
        ownerName: 'Ada <Owner>',
        ownerBio: 'Builds evals.',
        bookCallUrl: 'https://cal.example.com/ada?x=1&y="2"'
      }
    });
    expect(html).toContain('Run by <strong>Ada &lt;Owner&gt;</strong>');
    expect(html).toContain('Builds evals.');
    expect(html).toContain('href="https://cal.example.com/ada?x=1&amp;y=&quot;2&quot;"');
    expect(html).toContain('Book a call');
  });

  it('hides non-https book-a-call URLs', () => {
    const html = renderPage({
      requests: [],
      content: { ...content, bookCallUrl: 'javascript:alert(1)' }
    });
    expect(html).not.toContain('Book a call');
    expect(html).not.toContain('javascript:');
  });

  it('re-displays escaped form values and errors', () => {
    const html = renderPage({
      requests: [],
      errors: [{ field: '<f>', message: '<m>' }],
      values: {
        title: XSS,
        description: XSS,
        email: '"><x',
        system_type: 'agent',
        stage: 'production',
        is_public: '0',
        consent: '1'
      }
    });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('"><x');
    expect(html).toContain('&lt;f&gt;: &lt;m&gt;');
    expect(html).toContain('<option value="agent" selected>');
    expect(html).toContain('<option value="production" selected>');
    expect(html).toMatch(/name="is_public" value="1">/);
    expect(html).toMatch(/name="consent" value="1" checked>/);
  });

  it('renders descriptions, status notes and unknown labels safely', () => {
    const html = renderPage({
      requests: [{ ...row, description: 'line1\nline2', status_note: 'note', votes: 3, system_type: 'mystery' }]
    });
    expect(html).toContain('line1\nline2');
    expect(html).toContain('<strong>Update:</strong> note');
    expect(html).toContain('mystery');
    expect(html).toContain('aria-label="3 votes"');
  });
});
