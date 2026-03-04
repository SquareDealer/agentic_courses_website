import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type MarkdownProps = {
  content: string;
  className?: string;
};

export default function Markdown({ content, className = '' }: MarkdownProps) {
  return (
    <div
      className={`prose prose-sm max-w-none
        prose-headings:font-semibold prose-headings:text-text-primary
        prose-p:text-text-secondary prose-p:leading-relaxed
        prose-a:text-primary prose-a:no-underline hover:prose-a:underline
        prose-code:bg-neutral prose-code:rounded-sm prose-code:px-1.5 prose-code:py-0.5
        prose-code:font-mono prose-code:text-[13px]
        prose-pre:bg-neutral prose-pre:rounded-lg prose-pre:border prose-pre:border-border-light
        prose-strong:font-semibold
        prose-ul:text-text-secondary prose-ol:text-text-secondary
        ${className}`}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
