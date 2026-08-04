import React, { useState, useEffect } from 'react';
import { MarkdownParserService } from '../../services/MarkdownParserService';
import SlideRenderer from '../SlideRenderer';
import './styles.css';
import { Slide } from '../../types/slide';

/**
 * A test component to verify the slide parsing logic and rendering with react-markdown
 */
const SlideParserTest: React.FC = () => {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlideIndex, setSelectedSlideIndex] = useState<number>(0);

  const [isShowcaseMode, setIsShowcaseMode] = useState<boolean>(true);

  useEffect(() => {
    const loadMarkdownFile = async () => {
      try {
        // Load either the test file or the showcase file based on mode
        // Use relative paths for Vite dev server
        const filePath = isShowcaseMode
          ? './src/react-markdown-showcase.md'
          : './src/test-slides-separators.md';

        console.log(`Attempting to fetch: ${filePath}`);
        const response = await fetch(filePath);
        if (!response.ok) {
          throw new Error(`Failed to load markdown file: ${filePath}`);
        }

        const content = await response.text();

        // Parse the markdown into slides
        const parsedSlides = MarkdownParserService.parseMarkdown(content);
        setSlides(parsedSlides);

        // Reset to first slide when changing files
        setSelectedSlideIndex(0);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        console.error('Loading error:', err);
      }
    };

    loadMarkdownFile();
  }, [isShowcaseMode]);

  // Create a sample slide with rich markdown to showcase react-markdown features
  const sampleMarkdown = `
# Rich Markdown Example

This slide showcases the capabilities of **react-markdown** with various features:

## Code Highlighting

\`\`\`javascript
// This is a code block with syntax highlighting
function greet(name) {
  return \`Hello, \${name}!\`;
}
console.log(greet('World'));
\`\`\`

## Tables (via remark-gfm)

| Feature | Supported |
|---------|-----------|
| Tables | ✅ |
| Links | ✅ |
| Images | ✅ |
| Code blocks | ✅ |

## Lists and Task Lists

* Regular list item
* Another item
  * Nested item

- [x] Completed task
- [ ] Pending task

## Links and Images

[React Markdown Documentation](https://github.com/remarkjs/react-markdown)

![Example Image](https://via.placeholder.com/150)

> This is a blockquote showing another markdown feature.
`;

  // Add the sample slide if there are no slides
  useEffect(() => {
    if (slides.length === 0) {
      const sampleSlide: Slide = {
        id: 'sample-slide',
        content: sampleMarkdown,
        layout: 'default',
      };
      setSlides([sampleSlide]);
    }
  }, [slides.length, sampleMarkdown]);

  return (
    <div className="slide-parser-test">
      <h1>React Markdown Slide Renderer</h1>

      <div className="mode-toggle">
        <button className={isShowcaseMode ? 'active' : ''} onClick={() => setIsShowcaseMode(true)}>
          Showcase Mode
        </button>
        <button
          className={!isShowcaseMode ? 'active' : ''}
          onClick={() => setIsShowcaseMode(false)}
        >
          Test Mode
        </button>
      </div>

      <div className="info-panel">
        <p>This component demonstrates the enhanced rendering capabilities using react-markdown.</p>
        <p>
          Features include: syntax highlighting, tables via remark-gfm, automatic link handling, and
          responsive images.
        </p>
      </div>

      {error && (
        <div className="error-panel">
          <h3>Error:</h3>
          <p>{error}</p>
        </div>
      )}

      <div className="slide-navigation">
        <h2>Slide Navigation:</h2>
        <div className="slide-buttons">
          {slides.map((_, index) => (
            <button
              key={index}
              className={selectedSlideIndex === index ? 'active' : ''}
              onClick={() => setSelectedSlideIndex(index)}
            >
              Slide {index + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="slide-preview-container">
        <h2>Rendered Slide Preview:</h2>
        {slides.length > 0 && (
          <div className="slide-preview">
            <SlideRenderer slide={slides[selectedSlideIndex]} />
          </div>
        )}
      </div>

      <div className="markdown-section">
        <h2>Markdown Source:</h2>
        <pre className="markdown-display">{slides[selectedSlideIndex]?.content || ''}</pre>
      </div>

      <div className="slides-container">
        <h2>All Parsed Slides:</h2>
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`slide-box ${selectedSlideIndex === index ? 'selected' : ''}`}
            onClick={() => setSelectedSlideIndex(index)}
          >
            <div className="slide-header">
              <h3>Slide {index + 1}</h3>
              {slide.layout && <span className="slide-layout">Layout: {slide.layout}</span>}
            </div>
            <pre className="slide-content">{slide.content.substring(0, 100)}...</pre>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SlideParserTest;
