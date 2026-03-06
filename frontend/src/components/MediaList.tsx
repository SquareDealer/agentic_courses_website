import type { MediaItem } from '../types';

type MediaListProps = {
  title: string;
  items: MediaItem[];
  compact?: boolean;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaList({ title, items, compact = false }: MediaListProps) {
  if (!items.length) {
    return null;
  }

  return (
    <section>
      <h3 className="text-xs font-semibold text-text-tertiary uppercase tracking-wide mb-3">
        {title}
      </h3>
      <div className="grid gap-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-xl border border-border-light bg-surface p-4">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div>
                <h4 className="text-sm font-semibold text-text-primary m-0">{item.title}</h4>
                {item.description ? (
                  <p className="text-sm text-text-secondary mt-1 mb-0">{item.description}</p>
                ) : null}
              </div>
              <span className="text-xs text-text-tertiary">{formatBytes(item.fileSize)}</span>
            </div>

            {item.kind === 'IMAGE' ? (
              <img
                src={item.url}
                alt={item.title}
                className="w-full rounded-lg border border-border-light object-cover max-h-[320px]"
              />
            ) : null}

            {item.kind === 'VIDEO' ? (
              <video
                controls
                preload="metadata"
                className="w-full rounded-lg border border-border-light"
                src={item.url}
              />
            ) : null}

            {item.kind === 'FILE' ? (
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center rounded-md border border-border-medium px-3 py-2 text-sm text-primary no-underline hover:bg-surface-alt"
              >
                Open file
              </a>
            ) : null}

            {!compact ? (
              <p className="text-xs text-text-tertiary mt-2 mb-0">{item.mimeType}</p>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
