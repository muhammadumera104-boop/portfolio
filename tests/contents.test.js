import { describe, it, expect } from 'vitest';
import { withContents } from '../src/render/blog.js';

describe('withContents (table of contents for posts)', () => {
  it('adds ids to h2 headings, keeps existing ones and lists them once there are three or more', () => {
    const { html, toc } = withContents('<h2>First part</h2><p>x</p><h2 id="kept">Second <em>part</em></h2><h2>First part</h2>');
    expect(html).toContain('<h2 id="first-part">First part</h2>');
    expect(html).toContain('<h2 id="kept">');
    expect(html).toContain('<h2 id="first-part-2">');
    expect(toc).toContain('href="#first-part"');
    expect(toc).toContain('href="#kept"');
    expect(toc).toContain('In this post');
  });
  it('shows no table of contents for short posts', () => {
    expect(withContents('<h2>Only</h2><p>x</p>').toc).toBe('');
  });
  it('makes ids only from letters, digits and dashes', () => {
    const { html } = withContents('<h2>"><img src=x onerror=alert(1)> Hi</h2>');
    expect(html).toMatch(/<h2 id="[a-z0-9-]+">/);
  });
});
