import { useEffect, useMemo, useState } from 'react';

import {
  createCourseMedia,
  createModuleMedia,
  createTaskMedia,
  deleteCourseMedia,
  deleteModuleMedia,
  deleteTaskMedia,
  listCourseMedia,
  listModuleMedia,
  listTaskMedia,
  prepareMediaUpload,
  updateCourseMedia,
  updateModuleMedia,
  updateTaskMedia,
  uploadFileToSignedUrl,
} from '../lib/api';
import type { MediaItem, MediaKind } from '../types';
import Button from './Button';
import Input from './Input';

type TargetType = 'COURSE' | 'MODULE' | 'TASK';

type AdminMediaManagerProps = {
  targetType: TargetType;
  targetId: string;
  title: string;
};

function inferKind(mimeType: string): MediaKind {
  if (mimeType.startsWith('image/')) {
    return 'IMAGE';
  }
  if (mimeType === 'video/mp4') {
    return 'VIDEO';
  }
  return 'FILE';
}

export default function AdminMediaManager({
  targetType,
  targetId,
  title,
}: AdminMediaManagerProps) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');

  const actions = useMemo(() => {
    if (targetType === 'COURSE') {
      return {
        list: () => listCourseMedia(targetId),
        create: (dto: Parameters<typeof createCourseMedia>[1]) =>
          createCourseMedia(targetId, dto),
        update: (mediaId: string, dto: Parameters<typeof updateCourseMedia>[2]) =>
          updateCourseMedia(targetId, mediaId, dto),
        remove: (mediaId: string) => deleteCourseMedia(targetId, mediaId),
      };
    }

    if (targetType === 'MODULE') {
      return {
        list: () => listModuleMedia(targetId),
        create: (dto: Parameters<typeof createModuleMedia>[1]) =>
          createModuleMedia(targetId, dto),
        update: (mediaId: string, dto: Parameters<typeof updateModuleMedia>[2]) =>
          updateModuleMedia(targetId, mediaId, dto),
        remove: (mediaId: string) => deleteModuleMedia(targetId, mediaId),
      };
    }

    return {
      list: () => listTaskMedia(targetId),
      create: (dto: Parameters<typeof createTaskMedia>[1]) =>
        createTaskMedia(targetId, dto),
      update: (mediaId: string, dto: Parameters<typeof updateTaskMedia>[2]) =>
        updateTaskMedia(targetId, mediaId, dto),
      remove: (mediaId: string) => deleteTaskMedia(targetId, mediaId),
    };
  }, [targetId, targetType]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await actions.list();
        if (!cancelled) {
          setItems(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load media');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [actions]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Select a file first.');
      return;
    }

    const kind = inferKind(selectedFile.type);

    setUploading(true);
    setError(null);
    try {
      const prepared = await prepareMediaUpload({
        kind,
        filename: selectedFile.name,
        mimeType: selectedFile.type,
        fileSize: selectedFile.size,
        targetType,
        targetId,
      });

      await uploadFileToSignedUrl(prepared.uploadUrl, selectedFile);

      const created = await actions.create({
        kind,
        storageKey: prepared.storageKey,
        title: titleInput.trim() || selectedFile.name,
        description: descriptionInput.trim(),
        mimeType: selectedFile.type,
        fileSize: selectedFile.size,
      });

      setItems((prev) => [...prev, created].sort((a, b) => a.order - b.order));
      setSelectedFile(null);
      setTitleInput('');
      setDescriptionInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(mediaId: string) {
    try {
      await actions.remove(mediaId);
      setItems((prev) => prev.filter((item) => item.id !== mediaId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleQuickUpdate(mediaId: string, order: number, titleValue: string, descriptionValue: string) {
    try {
      const updated = await actions.update(mediaId, {
        order,
        title: titleValue,
        description: descriptionValue,
      });
      setItems((prev) =>
        prev
          .map((item) => (item.id === mediaId ? updated : item))
          .sort((a, b) => a.order - b.order),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  return (
    <section className="rounded-xl border border-border-light bg-surface p-5">
      <h3 className="text-sm font-semibold text-text-primary mb-4">{title}</h3>

      <form onSubmit={(e) => void handleUpload(e)} className="grid gap-3 mb-4">
        <Input
          label="Title"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          placeholder="Optional display title"
        />
        <Input
          label="Description"
          value={descriptionInput}
          onChange={(e) => setDescriptionInput(e.target.value)}
          placeholder="Optional description"
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text-primary" htmlFor={`file-${targetType}-${targetId}`}>
            File
          </label>
          <input
            id={`file-${targetType}-${targetId}`}
            type="file"
            onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
            className="rounded-md border border-border-medium px-3 py-2.5 text-sm bg-surface"
          />
        </div>
        <div>
          <Button type="submit" loading={uploading}>
            Upload
          </Button>
        </div>
      </form>

      {loading ? <p className="text-sm text-text-tertiary">Loading media...</p> : null}
      {error ? <p className="text-sm text-error mb-3">{error}</p> : null}
      {!loading && items.length === 0 ? (
        <p className="text-sm text-text-tertiary">No media yet.</p>
      ) : null}

      <div className="grid gap-3">
        {items.map((item) => (
          <MediaEditorItem
            key={item.id}
            item={item}
            onDelete={() => void handleDelete(item.id)}
            onSave={(nextOrder, nextTitle, nextDescription) =>
              void handleQuickUpdate(item.id, nextOrder, nextTitle, nextDescription)
            }
          />
        ))}
      </div>
    </section>
  );
}

function MediaEditorItem(props: {
  item: MediaItem;
  onDelete: () => void;
  onSave: (order: number, title: string, description: string) => void;
}) {
  const { item, onDelete, onSave } = props;
  const [orderInput, setOrderInput] = useState(String(item.order));
  const [titleInput, setTitleInput] = useState(item.title);
  const [descriptionInput, setDescriptionInput] = useState(item.description);

  useEffect(() => {
    setOrderInput(String(item.order));
    setTitleInput(item.title);
    setDescriptionInput(item.description);
  }, [item.description, item.order, item.title]);

  return (
    <article className="rounded-lg border border-border-light p-3 bg-surface-alt">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-xs text-text-tertiary m-0">{item.kind} - {item.mimeType}</p>
        <a
          href={item.url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-primary no-underline hover:underline"
        >
          Open
        </a>
      </div>

      <div className="grid gap-2 md:grid-cols-[80px_1fr] mb-2">
        <Input
          label="Order"
          type="number"
          value={orderInput}
          onChange={(e) => setOrderInput(e.target.value)}
        />
        <Input
          label="Title"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
        />
      </div>

      <Input
        label="Description"
        value={descriptionInput}
        onChange={(e) => setDescriptionInput(e.target.value)}
      />

      <div className="flex gap-2 mt-2">
        <Button
          className="text-xs"
          onClick={() => onSave(Number(orderInput), titleInput, descriptionInput)}
        >
          Save
        </Button>
        <Button className="text-xs" variant="danger" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </article>
  );
}
