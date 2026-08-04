import { describe, expect, it } from 'vitest';
import { MarkdownParserService } from './MarkdownParserService';

describe('MarkdownParserService', () => {
  it('splits slides only on the explicit standalone delimiter', () => {
    const slides = MarkdownParserService.parseMarkdown(
      '# First\n\n---\n\n<!-- SLIDE -->\n\n# Second',
    );

    expect(slides).toHaveLength(2);
    expect(slides[0].content).toContain('---');
    expect(slides[1].content).toBe('# Second');
  });

  it('extracts leading metadata, notes, and narration without stripping body text', () => {
    const [slide] = MarkdownParserService.parseMarkdown(
      'layout: cover\nbackground: linear-gradient(to right, #111, #222)\n# Title\n\n' +
        'The body contains layout: prose and background: information.\n\n' +
        '<!-- Notes:\nPresenter note\n-->\n\n<!-- Script:\nNarration\n-->',
    );

    expect(slide.layout).toBe('cover');
    expect(slide.background).toBe('linear-gradient(to right, #111, #222)');
    expect(slide.content).toContain('layout: prose and background: information');
    expect(slide.notes).toBe('Presenter note');
    expect(slide.script).toBe('Narration');
  });

  it('round-trips slides using the explicit delimiter', () => {
    const markdown = '# One\n\n<!-- SLIDE -->\n\n# Two';
    const exported = MarkdownParserService.slideToMarkdown(
      MarkdownParserService.parseMarkdown(markdown),
    );

    expect(exported).toContain('<!-- SLIDE -->');
    expect(MarkdownParserService.parseMarkdown(exported)).toHaveLength(2);
  });

  it('migrates standalone legacy dash delimiters only', () => {
    expect(MarkdownParserService.migrateFromDashDelimiter('# One\n---\n# Two')).toBe(
      '# One\n<!-- SLIDE -->\n# Two',
    );
    expect(MarkdownParserService.migrateFromDashDelimiter('text --- text')).toBe('text --- text');
  });
});
