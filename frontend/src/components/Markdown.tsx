import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type MarkdownProps = {
  content: string;
  className?: string;
};

const TEXT_COLOR = '#EFE6BD';

export default function Markdown({ content, className = '' }: MarkdownProps) {
  return (
    <div
      style={{ color: TEXT_COLOR, fontSize: '16px' }}
      className={`prose max-w-none antialiased
        prose-p:leading-relaxed
        prose-a:text-primary prose-a:no-underline hover:prose-a:underline
        prose-code:bg-neutral prose-code:rounded-sm prose-code:px-1.5 prose-code:py-0.5
        prose-code:font-mono prose-code:text-[15px]
        prose-pre:bg-neutral prose-pre:rounded-lg prose-pre:border prose-pre:border-border-light prose-pre:font-mono
        ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 style={{ color: '#CC241D', fontWeight: 600 }}>{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 style={{ color: '#D39921', fontWeight: 600 }}>{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 style={{ color: '#98971D', fontWeight: 600 }}>{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 style={{ color: '#689D60', fontWeight: 600 }}>{children}</h4>
          ),
          strong: ({ children }) => (
            <strong style={{ color: '#D39921', fontWeight: 600 }}>{children}</strong>
          ),
          p: ({ children }) => (
            <p style={{ color: TEXT_COLOR }}>{children}</p>
          ),
          li: ({ children }) => (
            <li style={{ color: TEXT_COLOR }}>{children}</li>
          ),
          ul: ({ children }) => (
            <ul style={{ color: TEXT_COLOR }}>{children}</ul>
          ),
          ol: ({ children }) => (
            <ol style={{ color: TEXT_COLOR }}>{children}</ol>
          ),
          code: ({ className: codeClass, children, ...props }) => {
            const isBlock = codeClass?.includes('language-');
            return (
              <code
                className={codeClass}
                style={{
                  fontFamily: "'Courier New', monospace",
                  color: isBlock ? TEXT_COLOR : TEXT_COLOR,
                }}
                {...props}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
