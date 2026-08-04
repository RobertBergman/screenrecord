import { v4 as uuidv4 } from 'uuid';
import { Slide } from '../types/slide';

const SLIDE_SEPARATOR = '<!-- SLIDE -->';
const METADATA_PATTERN = /^(layout|background):[ \t]*(.+)[ \t]*(?:\r?\n|$)/;

function extractCommentSection(content: string, label: 'Notes' | 'Script') {
  const pattern = new RegExp(`<!--[ \\t]*${label}:[ \\t]*([\\s\\S]*?)-->`);
  const match = content.match(pattern);

  return {
    content: match ? content.replace(match[0], '').trim() : content,
    value: match?.[1]?.trim(),
  };
}

/**
 * Service responsible for parsing Markdown into slide data
 */
export class MarkdownParserService {
  /**
   * Parse markdown content into an array of slides
   * @param markdownContent The raw markdown content with slide separators
   * @returns Array of Slide objects
   */
  public static parseMarkdown(markdownContent: string): Slide[] {
    if (!markdownContent) {
      return [];
    }

    return markdownContent
      .split(/^[ \t]*<!-- SLIDE -->[ \t]*\r?$/m)
      .map((content) => content.trim())
      .filter(Boolean)
      .map((content) => this.parseSlideContent(content));
  }

  /**
   * Parse a single slide's content
   * @param content The raw content for a single slide
   * @returns A Slide object
   */
  private static parseSlideContent(content: string): Slide {
    const slide: Slide = {
      id: uuidv4(),
      content,
    };

    let remainingContent = content;
    let metadataMatch = remainingContent.match(METADATA_PATTERN);
    while (metadataMatch) {
      const [, key, value] = metadataMatch;
      if (key === 'layout') {
        slide.layout = value.trim();
      } else {
        slide.background = value.trim();
      }
      remainingContent = remainingContent.slice(metadataMatch[0].length);
      metadataMatch = remainingContent.match(METADATA_PATTERN);
    }

    const notes = extractCommentSection(remainingContent, 'Notes');
    const script = extractCommentSection(notes.content, 'Script');
    slide.content = script.content;
    slide.notes = notes.value;
    slide.script = script.value;

    return slide;
  }

  /**
   * Convert slides back to markdown format
   * @param slides Array of Slide objects
   * @returns Markdown string representing the slides
   */
  public static slideToMarkdown(slides: Slide[]): string {
    return slides
      .map((slide) => {
        let slideContent = '';

        // Add layout if present
        if (slide.layout) {
          slideContent += `layout: ${slide.layout}\n`;
        }

        // Add background if present
        if (slide.background) {
          slideContent += `background: ${slide.background}\n`;
        }

        // Add content
        slideContent += slide.content;

        // Add notes if present
        if (slide.notes) {
          slideContent += `\n\n<!-- Notes:\n${slide.notes}\n-->`;
        }

        // Add script if present
        if (slide.script) {
          slideContent += `\n\n<!-- Script:\n${slide.script}\n-->`;
        }

        return slideContent;
      })
      .join(`\n\n${SLIDE_SEPARATOR}\n\n`);
  }

  /**
   * Utility function to migrate content from the old '---' delimiter to the new '<!-- SLIDE -->' delimiter
   * @param markdownContent The markdown content with old '---' delimiters
   * @returns The markdown content with new '<!-- SLIDE -->' delimiters
   */
  public static migrateFromDashDelimiter(markdownContent: string): string {
    if (!markdownContent) {
      return '';
    }

    return markdownContent.replace(/(^|\r?\n)[ \t]*---[ \t]*(?=\r?\n|$)/g, `$1${SLIDE_SEPARATOR}`);
  }
}
