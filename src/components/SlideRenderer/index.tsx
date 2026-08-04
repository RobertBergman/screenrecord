import React, { useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import './styles.css';
import { Slide } from '../../types/slide';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vs } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface SlideRendererProps {
  slide: Slide;
  fullscreen?: boolean;
}

let mermaidPromise: Promise<(typeof import('mermaid'))['default']> | null = null;

function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'default',
        securityLevel: 'strict',
        flowchart: {
          htmlLabels: false,
        },
      });
      return mermaid;
    });
  }

  return mermaidPromise;
}

/**
 * Custom Mermaid component for rendering diagrams
 */
const MermaidRenderer: React.FC<{ content: string }> = ({ content }) => {
  const [svg, setSvg] = React.useState<string>('');
  const [error, setError] = React.useState<string | null>(null);
  const [id] = React.useState(`mermaid-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    let cancelled = false;

    const renderDiagram = async () => {
      try {
        const mermaid = await loadMermaid();
        const { svg } = await mermaid.render(id, content);
        if (!cancelled) {
          setSvg(svg);
          setError(null);
        }
      } catch (renderError) {
        if (!cancelled) {
          setSvg('');
          setError(renderError instanceof Error ? renderError.message : 'Unknown error');
        }
      }
    };

    renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [content, id]);

  return (
    <div className="mermaid-container">
      {svg ? (
        <iframe
          title="Mermaid diagram"
          sandbox=""
          srcDoc={svg}
          style={{ border: 0, minHeight: '240px', width: '100%' }}
        />
      ) : error ? (
        <div className="mermaid-error">Error rendering diagram: {error}</div>
      ) : (
        <div className="mermaid-loading">Loading diagram...</div>
      )}
    </div>
  );
};

/**
 * Component to render a slide with markdown content using react-markdown with enhanced features
 */
const SlideRenderer: React.FC<SlideRendererProps> = ({ slide, fullscreen = false }) => {
  if (!slide) {
    return <div className="slide-empty">No slide content</div>;
  }

  const getBackgroundStyle = (): React.CSSProperties => {
    const background = slide.background?.trim();
    if (!background) return {};

    if (/^(linear|radial|conic)-gradient\(/i.test(background)) {
      return { backgroundImage: background };
    }

    try {
      const url = new URL(background, window.location.origin);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        return { backgroundImage: `url("${url.href}")` };
      }
    } catch {
      // Invalid background values are ignored rather than interpolated into CSS.
    }

    return {};
  };

  const backgroundStyle = getBackgroundStyle();

  const layoutClass =
    slide.layout && /^[a-z0-9-]+$/i.test(slide.layout) ? `layout-${slide.layout}` : '';
  const fullscreenClass = fullscreen ? 'fullscreen' : '';

  return (
    <div className={`slide-container ${layoutClass} ${fullscreenClass}`} style={backgroundStyle}>
      <div className="slide-content">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            // Custom rendering for code blocks with syntax highlighting
            code(props) {
              const { children, className, node, ...rest } = props;
              const match = /language-(\w+)/.exec(className || '');

              // Handle Mermaid diagrams
              if (match && match[1] === 'mermaid') {
                return <MermaidRenderer content={String(children)} />;
              }

              // Handle regular code blocks with syntax highlighting
              if (match) {
                return (
                  <SyntaxHighlighter
                    PreTag="div"
                    children={String(children).replace(/\n$/, '')}
                    language={match[1]}
                    // @ts-expect-error - vs style has typing issues but works correctly
                    style={vs}
                    {...rest}
                  />
                );
              }

              return (
                <code className={className} {...rest}>
                  {children}
                </code>
              );
            },
            // Custom rendering for links to open in new tab
            a(props) {
              const { href, children, ...rest } = props;
              return (
                <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
                  {children}
                </a>
              );
            },
            // Custom image rendering to handle responsive images
            img(props) {
              const { src, alt, ...rest } = props;
              return (
                <img
                  src={src}
                  alt={alt || ''}
                  loading="lazy"
                  className="markdown-image"
                  {...rest}
                />
              );
            },
            // Enhanced table rendering
            table(props) {
              const { children, ...rest } = props;
              return (
                <div className="table-container">
                  <table {...rest}>{children}</table>
                </div>
              );
            },
            // Enhanced list rendering
            ul(props) {
              const { children, className, ...rest } = props;
              const classNameStr = className || '';
              const isTaskList = classNameStr.includes('contains-task-list');
              return (
                <ul className={`${classNameStr} ${isTaskList ? 'task-list' : ''}`} {...rest}>
                  {children}
                </ul>
              );
            },
          }}
        >
          {slide.content}
        </ReactMarkdown>
      </div>
    </div>
  );
};

export default SlideRenderer;
