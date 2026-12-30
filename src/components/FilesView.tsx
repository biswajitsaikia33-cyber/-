import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  File as FileIcon,
  FileCode,
  FileSpreadsheet,
  FileText,
  Film,
  FolderOpen,
  Image as ImageIcon,
  MessageSquare,
  Music,
  Pause,
  Play,
  Repeat,
  RotateCw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { MessageAttachment } from '../types.ts';
import { formatBytes } from '../lib/api.ts';
import { MarkdownMessage } from './MarkdownMessage.tsx';

export type FileCategory = 'all' | 'pdf' | 'doc' | 'image' | 'video' | 'audio' | 'other';

interface IndexedFile {
  id: string;
  file: File;
  name: string;
  relativePath: string;
  ext: string;
  size: number;
  lastModified: number;
  category: Exclude<FileCategory, 'all'>;
  mimeType: string;
  objectUrl: string;
  textPreview?: string;
}

interface FilesViewProps {
  onAskAboutFile?: (prompt: string, attachments?: MessageAttachment[]) => void;
}

const PDF_EXTS = new Set(['pdf']);
const DOC_EXTS = new Set([
  'doc', 'docx', 'rtf', 'odt', 'txt', 'md', 'markdown', 'csv', 'tsv', 'json',
  'xml', 'log', 'ini', 'yaml', 'yml', 'html', 'htm', 'css', 'js', 'jsx',
  'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'h', 'go', 'rs', 'sh', 'bat', 'sql',
  'xls', 'xlsx', 'ppt', 'pptx',
]);
const PLAIN_TEXT_EXTS = new Set([
  'txt', 'md', 'markdown', 'csv', 'tsv', 'json', 'xml', 'log', 'ini', 'yaml',
  'yml', 'html', 'htm', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c',
  'cpp', 'h', 'go', 'rs', 'sh', 'bat', 'sql', 'rtf',
]);
const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'avif', 'ico', 'jfif']);
const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv', 'ogg', 'mkv', 'avi', '3gp']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'm4a', 'aac', 'flac', 'opus', 'wma', 'oga', 'weba']);

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
}

function classifyFile(file: File): Exclude<FileCategory, 'all'> {
  const ext = getExtension(file.name);
  const mime = (file.type || '').toLowerCase();
  if (PDF_EXTS.has(ext) || mime === 'application/pdf') return 'pdf';
  if (IMAGE_EXTS.has(ext) || mime.startsWith('image/')) return 'image';
  if (AUDIO_EXTS.has(ext) || mime.startsWith('audio/')) return 'audio';
  if (VIDEO_EXTS.has(ext) || mime.startsWith('video/')) return 'video';
  if (DOC_EXTS.has(ext) || mime.startsWith('text/')) return 'doc';
  return 'other';
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function extractReadableLegacyDocText(buffer: ArrayBuffer): string {
  // Best-effort text run extraction for legacy binary .doc files (no server upload)
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder('latin1');
  const raw = decoder.decode(bytes);
  const chunks = raw.match(/[\x20-\x7E\u00A0-\u00FF\n\r\t]{6,}/g) || [];
  const filtered = chunks
    .map((c) => c.replace(/\s+/g, ' ').trim())
    .filter((c) => /[a-zA-Z]{3,}/.test(c) && !/^(Root Entry|WordDocument|SummaryInformation|Microsoft|Normal\.dot|Times New Roman|Calibri)/i.test(c));
  return filtered.slice(0, 300).join('\n\n').slice(0, 40000);
}

function parseCsvRows(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .slice(0, 80)
    .map((line) => {
      const cells: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          cells.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    });
}

function CategoryIcon({ category, ext }: { category: Exclude<FileCategory, 'all'>; ext: string }) {
  if (category === 'pdf') return <FileText className="h-5 w-5 text-red-600 dark:text-red-400" />;
  if (category === 'image') return <ImageIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />;
  if (category === 'video') return <Film className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />;
  if (category === 'audio') return <Music className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
  if (category === 'doc') {
    if (ext === 'csv' || ext === 'tsv' || ext === 'xls' || ext === 'xlsx') {
      return <FileSpreadsheet className="h-5 w-5 text-[#0F766E] dark:text-teal-400" />;
    }
    if (['js', 'jsx', 'ts', 'tsx', 'py', 'java', 'json', 'xml', 'html', 'css', 'sql', 'sh'].includes(ext)) {
      return <FileCode className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
    }
    return <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
  }
  return <FileIcon className="h-5 w-5 text-slate-500 dark:text-slate-400" />;
}

export const FilesView: React.FC<FilesViewProps> = ({ onAskAboutFile }) => {
  const [files, setFiles] = useState<IndexedFile[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FileCategory>('all');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size' | 'type'>('name');
  const [isDragging, setIsDragging] = useState(false);

  // Active reader/viewer modal state
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [docText, setDocText] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docNotice, setDocNotice] = useState<string | null>(null);
  const [isReadingAloud, setIsReadingAloud] = useState(false);

  // Image viewer controls
  const [imgZoom, setImgZoom] = useState(1);
  const [imgRotate, setImgRotate] = useState(0);

  // Video playback controls
  const [videoSpeed, setVideoSpeed] = useState(1);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Persistent Audio / Music player state
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackTime, setTrackTime] = useState(0);
  const [trackDuration, setTrackDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesRef = useRef<IndexedFile[]>([]);
  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Cleanup all ObjectURLs and speech on unmount
  useEffect(() => {
    return () => {
      for (const f of filesRef.current) {
        try {
          URL.revokeObjectURL(f.objectUrl);
        } catch {
          // ignore
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopReadingAloud = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsReadingAloud(false);
  }, []);

  const addFileList = useCallback((incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    if (arr.length === 0) return;

    const existingKeys = new Set(
      filesRef.current.map((f) => `${f.relativePath}|${f.size}|${f.lastModified}`)
    );

    const added: IndexedFile[] = [];
    for (const file of arr) {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      const key = `${rel}|${file.size}|${file.lastModified}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);

      const categoryType = classifyFile(file);
      const entry: IndexedFile = {
        id: `lf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        name: file.name,
        relativePath: rel,
        ext: getExtension(file.name),
        size: file.size,
        lastModified: file.lastModified || Date.now(),
        category: categoryType,
        mimeType: file.type || '',
        objectUrl: URL.createObjectURL(file),
      };
      added.push(entry);
    }

    if (added.length === 0) return;
    setFiles((prev) => [...added, ...prev]);

    // Fast background text indexing for small plain-text files (< 400KB) to enable full-content search
    for (const item of added) {
      if (PLAIN_TEXT_EXTS.has(item.ext) && item.size > 0 && item.size < 400_000) {
        item.file
          .text()
          .then((txt) => {
            const snippet = txt.slice(0, 12000).toLowerCase();
            setFiles((prev) =>
              prev.map((p) => (p.id === item.id ? { ...p, textPreview: snippet } : p))
            );
          })
          .catch(() => {
            // ignore
          });
      }
    }
  }, []);

  const counts = useMemo(() => {
    const map: Record<FileCategory, number> = {
      all: files.length,
      pdf: 0,
      doc: 0,
      image: 0,
      video: 0,
      audio: 0,
      other: 0,
    };
    for (const f of files) {
      map[f.category] += 1;
    }
    return map;
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = files.filter((f) => {
      if (category !== 'all' && f.category !== category) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.relativePath.toLowerCase().includes(q) ||
        f.ext.toLowerCase().includes(q) ||
        f.category.includes(q) ||
        Boolean(f.textPreview && f.textPreview.includes(q))
      );
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'date') return b.lastModified - a.lastModified;
      if (sortBy === 'size') return b.size - a.size;
      if (sortBy === 'type') return a.ext.localeCompare(b.ext) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [files, query, category, sortBy]);

  const audioPlaylist = useMemo(
    () => files.filter((f) => f.category === 'audio'),
    [files]
  );

  const currentTrack = useMemo(
    () => files.find((f) => f.id === currentTrackId) || null,
    [files, currentTrackId]
  );

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) || null,
    [files, activeFileId]
  );

  // Sync audio element volume/mute
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Sync video playback speed
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = videoSpeed;
  }, [videoSpeed, activeFileId]);

  // Open a file inside the built-in viewer/player
  const handleOpenFile = useCallback(
    async (item: IndexedFile) => {
      stopReadingAloud();
      if (item.category === 'audio') {
        setCurrentTrackId(item.id);
        setIsPlaying(true);
        return;
      }

      setActiveFileId(item.id);
      setImgZoom(1);
      setImgRotate(0);
      setVideoSpeed(1);
      setDocText('');
      setDocNotice(null);

      if (item.category === 'doc') {
        setDocLoading(true);
        try {
          if (item.ext === 'docx') {
            const buf = await item.file.arrayBuffer();
            const mammothMod = await import('mammoth');
            const extractor = mammothMod.extractRawText || mammothMod.default?.extractRawText;
            if (extractor) {
              const result = await extractor({ arrayBuffer: buf });
              const raw = (result.value || '').trim();
              if (raw) {
                setDocText(raw);
              } else {
                setDocNotice('This Word document appears to be empty or image-only.');
              }
            } else {
              setDocNotice('Could not initialize Word document reader. Use Download to open locally.');
            }
          } else if (item.ext === 'doc') {
            const buf = await item.file.arrayBuffer();
            const extracted = extractReadableLegacyDocText(buf);
            if (extracted) {
              setDocText(extracted);
              setDocNotice('Legacy .doc format: showing extracted readable text. Download for full original layout.');
            } else {
              setDocNotice('Legacy binary .doc layout cannot be previewed directly. Use Download to open in Word/LibreOffice.');
            }
          } else if (PLAIN_TEXT_EXTS.has(item.ext) || item.mimeType.startsWith('text/')) {
            const txt = await item.file.text();
            setDocText(txt.slice(0, 200_000));
            if (txt.length > 200_000) {
              setDocNotice('Showing first 200,000 characters for fast reading.');
            }
          } else {
            setDocNotice(
              `Spreadsheet/presentation format (.${item.ext}) cannot be rendered natively in browser. Click Download to open it locally.`
            );
          }
        } catch {
          setDocNotice('Could not read this file format directly. Click Download to open it with your device app.');
        } finally {
          setDocLoading(false);
        }
      }
    },
    [stopReadingAloud]
  );

  // Navigate prev/next inside viewer for images & videos
  const handleStepViewer = useCallback(
    (dir: -1 | 1) => {
      if (!activeFile) return;
      const siblings = filteredFiles.filter((f) => f.category === activeFile.category);
      if (siblings.length <= 1) return;
      const idx = siblings.findIndex((f) => f.id === activeFile.id);
      const next = siblings[(idx + dir + siblings.length) % siblings.length];
      if (next) void handleOpenFile(next);
    },
    [activeFile, filteredFiles, handleOpenFile]
  );

  // Keyboard shortcuts for viewer
  useEffect(() => {
    if (!activeFile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopReadingAloud();
        setActiveFileId(null);
      } else if (e.key === 'ArrowRight' && (activeFile.category === 'image' || activeFile.category === 'video')) {
        handleStepViewer(1);
      } else if (e.key === 'ArrowLeft' && (activeFile.category === 'image' || activeFile.category === 'video')) {
        handleStepViewer(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeFile, handleStepViewer, stopReadingAloud]);

  // Audio player controls
  const playTrackByOffset = useCallback(
    (dir: -1 | 1) => {
      if (audioPlaylist.length === 0) return;
      if (shuffle && audioPlaylist.length > 1) {
        const candidates = audioPlaylist.filter((t) => t.id !== currentTrackId);
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        setCurrentTrackId(pick.id);
        setIsPlaying(true);
        return;
      }
      const idx = audioPlaylist.findIndex((t) => t.id === currentTrackId);
      const next = audioPlaylist[(idx + dir + audioPlaylist.length) % audioPlaylist.length];
      setCurrentTrackId(next.id);
      setIsPlaying(true);
    },
    [audioPlaylist, currentTrackId, shuffle]
  );

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    if (isPlaying) {
      el.load();
      void el.play().catch(() => {});
    }
  }, [currentTrack?.id]);

  const togglePlayPause = () => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    if (el.paused) {
      void el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleReadDoc = () => {
    if (!docText.trim()) return;
    if (isReadingAloud) {
      stopReadingAloud();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    stopReadingAloud();
    const utter = new SpeechSynthesisUtterance(docText.slice(0, 6000));
    utter.rate = 0.98;
    utter.onend = () => setIsReadingAloud(false);
    utter.onerror = () => setIsReadingAloud(false);
    setIsReadingAloud(true);
    window.speechSynthesis.speak(utter);
  };

  const handleAskBitu = async () => {
    if (!activeFile || !onAskAboutFile) return;
    stopReadingAloud();
    if (activeFile.category === 'image' && activeFile.size <= 6 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        const dataBase64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
        if (!dataBase64) return;
        const att: MessageAttachment = {
          id: `file-att-${Date.now()}`,
          name: activeFile.name,
          mimeType: activeFile.mimeType || 'image/jpeg',
          dataBase64,
          previewUrl: result,
        };
        setActiveFileId(null);
        onAskAboutFile(`Analyze and describe this image (${activeFile.name}).`, [att]);
      };
      reader.onerror = () => {
        setDocNotice('Could not read this image file for AI analysis.');
      };
      reader.readAsDataURL(activeFile.file);
      return;
    }
    if (docText.trim()) {
      const snippet = docText.slice(0, 4500);
      setActiveFileId(null);
      onAskAboutFile(
        `Please read and summarize this local file "${activeFile.name}":\n\n${snippet}`
      );
    }
  };

  const handleRemoveFile = (id: string) => {
    const target = files.find((f) => f.id === id);
    if (target) {
      try {
        URL.revokeObjectURL(target.objectUrl);
      } catch {
        // ignore
      }
    }
    if (activeFileId === id) {
      stopReadingAloud();
      setActiveFileId(null);
    }
    if (currentTrackId === id) {
      setCurrentTrackId(null);
      setIsPlaying(false);
    }
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleClearAll = () => {
    stopReadingAloud();
    for (const f of files) {
      try {
        URL.revokeObjectURL(f.objectUrl);
      } catch {
        // ignore
      }
    }
    setFiles([]);
    setActiveFileId(null);
    setCurrentTrackId(null);
    setIsPlaying(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFileList(e.dataTransfer.files);
    }
  };

  const csvRows = useMemo(() => {
    if (activeFile && (activeFile.ext === 'csv' || activeFile.ext === 'tsv') && docText) {
      return parseCsvRows(docText);
    }
    return null;
  }, [activeFile, docText]);

  const formattedJson = useMemo(() => {
    if (activeFile && activeFile.ext === 'json' && docText) {
      try {
        return JSON.stringify(JSON.parse(docText), null, 2);
      } catch {
        return docText;
      }
    }
    return null;
  }, [activeFile, docText]);

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setIsDragging(false);
      }}
      onDrop={handleDrop}
    >
      {/* Hidden multi-file and folder pickers */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => {
          if (e.target.files) addFileList(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        webkitdirectory=""
        onChange={(e) => {
          if (e.target.files) addFileList(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Hidden shared HTML5 audio element for uninterrupted music playback */}
      <audio
        ref={audioRef}
        src={currentTrack?.objectUrl || undefined}
        onTimeUpdate={(e) => setTrackTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setTrackDuration(e.currentTarget.duration || 0)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (repeat && audioRef.current) {
            audioRef.current.currentTime = 0;
            void audioRef.current.play().catch(() => {});
          } else if (audioPlaylist.length > 1) {
            playTrackByOffset(1);
          } else {
            setIsPlaying(false);
          }
        }}
      />

      <div className="flex-1 min-h-0 overflow-y-auto mesh-scroll px-4 sm:px-6 lg:px-10 py-6">
        <div className="mx-auto max-w-5xl space-y-5 pb-10">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1
                className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <FolderOpen className="h-6 w-6 text-[#0F766E] dark:text-teal-400" />
                Local Files &amp; Media Player
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Search, open, read, and play PDFs, Word docs, text, images, videos, and music right inside the app. Files stay private on your device.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-3 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-400" />
                Open folder
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-3.5 text-xs font-medium text-white cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Add files
              </button>
            </div>
          </div>

          {/* Search & format filters */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search filename, folder, format (pdf, docx, mp3, mp4, jpg), or text inside docs..."
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'date' | 'size' | 'type')}
                aria-label="Sort files"
                className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-3 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="name">Sort: Name</option>
                <option value="date">Sort: Recent</option>
                <option value="size">Sort: Size</option>
                <option value="type">Sort: Format</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
                {(
                  [
                    { id: 'all', label: `All (${counts.all})` },
                    { id: 'pdf', label: `PDF (${counts.pdf})` },
                    { id: 'doc', label: `Docs (${counts.doc})` },
                    { id: 'image', label: `Images (${counts.image})` },
                    { id: 'video', label: `Videos (${counts.video})` },
                    { id: 'audio', label: `Music (${counts.audio})` },
                    ...(counts.other > 0 ? [{ id: 'other' as const, label: `Other (${counts.other})` }] : []),
                  ] as Array<{ id: FileCategory; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      category === item.id
                        ? 'bg-white dark:bg-[#182028] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {files.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                >
                  Clear list
                </button>
              )}
            </div>
          </div>

          {/* Empty / drop zone state */}
          {files.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-10 text-center space-y-3 transition-colors cursor-pointer ${
                isDragging
                  ? 'border-[#0F766E] bg-teal-50/50 dark:bg-teal-950/20'
                  : 'border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-[#131920]/70 hover:border-slate-400'
              }`}
            >
              <FolderOpen className="h-10 w-10 mx-auto text-[#0F766E] dark:text-teal-400 opacity-80" />
              <div className="space-y-1">
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Drop files or a folder here to search &amp; open
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Supports PDF, Word (.docx / .doc), TXT, Markdown, CSV, JSON, code files, JPG/PNG/WebP/GIF images, MP4/WebM/MOV videos, and MP3/WAV/M4A/FLAC music — nothing is uploaded anywhere.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-4 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  Choose files
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    folderInputRef.current?.click();
                  }}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Index entire folder
                </button>
              </div>
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No files match “{query}”.
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-xl transition-colors ${
                isDragging ? 'ring-2 ring-[#0F766E]' : ''
              }`}
            >
              {filteredFiles.map((item) => {
                const isCurrentAudio = item.id === currentTrackId;
                return (
                  <div
                    key={item.id}
                    className={`group flex flex-col justify-between rounded-xl border bg-white dark:bg-[#131920] p-3.5 transition-colors ${
                      isCurrentAudio
                        ? 'border-[#0F766E] dark:border-teal-500'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleOpenFile(item)}
                      className="flex items-start gap-3 text-left w-full cursor-pointer min-w-0"
                    >
                      {item.category === 'image' ? (
                        <img
                          src={item.objectUrl}
                          alt={item.name}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800/80">
                          <CategoryIcon category={item.category} ext={item.ext} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.ext ? `.${item.ext.toUpperCase()}` : 'FILE'} · {formatBytes(item.size) || `${item.size} B`}
                          {isCurrentAudio ? (isPlaying ? ' · Playing' : ' · Paused') : ''}
                        </div>
                        {item.relativePath !== item.name && (
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            {item.relativePath}
                          </div>
                        )}
                      </div>
                    </button>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/70 pt-2">
                      <button
                        type="button"
                        onClick={() => void handleOpenFile(item)}
                        className="text-xs font-medium text-[#0F766E] dark:text-teal-400 hover:underline cursor-pointer"
                      >
                        {item.category === 'audio'
                          ? isCurrentAudio && isPlaying
                            ? 'Playing now'
                            : 'Play music'
                          : item.category === 'video'
                          ? 'Play video'
                          : item.category === 'image'
                          ? 'View image'
                          : item.category === 'pdf'
                          ? 'Open PDF'
                          : item.category === 'doc'
                          ? 'Read file'
                          : 'Open / Info'}
                      </button>
                      <div className="flex items-center gap-1">
                        <a
                          href={item.objectUrl}
                          download={item.name}
                          title="Download"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(item.id)}
                          title="Remove from list"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Persistent Built-in Music Player Bar */}
      {currentTrack && (
        <div className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10161C] px-4 py-2.5">
          <div className="mx-auto max-w-5xl flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
            <div className="flex items-center gap-2.5 min-w-0 sm:w-56">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">
                <Music className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {currentTrack.name}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatDuration(trackTime)} / {formatDuration(trackDuration)}
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-1">
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShuffle((v) => !v)}
                  title="Shuffle"
                  className={`p-1.5 rounded-md cursor-pointer ${shuffle ? 'text-[#0F766E] dark:text-teal-400' : 'text-slate-400'}`}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => playTrackByOffset(-1)}
                  title="Previous track"
                  className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0F766E] hover:bg-[#0D655E] text-white cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => playTrackByOffset(1)}
                  title="Next track"
                  className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRepeat((v) => !v)}
                  title="Repeat track"
                  className={`p-1.5 rounded-md cursor-pointer ${repeat ? 'text-[#0F766E] dark:text-teal-400' : 'text-slate-400'}`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="range"
                min={0}
                max={trackDuration || 100}
                step={0.1}
                value={trackTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setTrackTime(val);
                  if (audioRef.current) audioRef.current.currentTime = val;
                }}
                aria-label="Seek audio"
                className="w-full h-1 accent-[#0F766E] cursor-pointer"
              />
            </div>

            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                aria-label={muted ? 'Unmute' : 'Mute'}
              >
                {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setMuted(false);
                  setVolume(Number(e.target.value));
                }}
                aria-label="Audio volume"
                className="w-20 h-1 accent-[#0F766E] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => {
                  audioRef.current?.pause();
                  setCurrentTrackId(null);
                  setIsPlaying(false);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Close music player"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Built-in File Reader / Media Viewer Modal */}
      {activeFile && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-xs"
          onClick={() => {
            stopReadingAloud();
            setActiveFileId(null);
          }}
        >
          <div
            className="flex h-full w-full flex-col bg-white dark:bg-[#0F141A] sm:m-4 sm:h-[calc(100%-2rem)] sm:w-[calc(100%-2rem)] sm:rounded-2xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Viewer Toolbar */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] px-4 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <CategoryIcon category={activeFile.category} ext={activeFile.ext} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {activeFile.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {activeFile.ext ? `.${activeFile.ext.toUpperCase()}` : 'FILE'} · {formatBytes(activeFile.size) || `${activeFile.size} B`}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {activeFile.category === 'image' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setImgZoom((z) => Math.max(0.4, Number((z - 0.25).toFixed(2))))}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      title="Zoom out"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setImgZoom((z) => Math.min(3.5, Number((z + 0.25).toFixed(2))))}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      title="Zoom in"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setImgRotate((r) => (r + 90) % 360)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      title="Rotate 90°"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                {activeFile.category === 'video' && (
                  <select
                    value={videoSpeed}
                    onChange={(e) => setVideoSpeed(Number(e.target.value))}
                    aria-label="Video playback speed"
                    className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 text-xs text-slate-800 dark:text-slate-200"
                  >
                    {[0.75, 1, 1.25, 1.5, 2].map((s) => (
                      <option key={s} value={s}>
                        {s}×
                      </option>
                    ))}
                  </select>
                )}

                {activeFile.category === 'doc' && docText && (
                  <button
                    type="button"
                    onClick={handleToggleReadDoc}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {isReadingAloud ? <VolumeX className="h-3.5 w-3.5 text-red-600" /> : <Volume2 className="h-3.5 w-3.5 text-[#0F766E]" />}
                    <span className="hidden sm:inline">{isReadingAloud ? 'Stop' : 'Read aloud'}</span>
                  </button>
                )}

                {onAskAboutFile &&
                  ((activeFile.category === 'doc' && Boolean(docText)) ||
                    (activeFile.category === 'image' && activeFile.size <= 6 * 1024 * 1024)) && (
                    <button
                      type="button"
                      onClick={() => void handleAskBitu()}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-2.5 text-xs font-medium text-white cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Ask Bitu</span>
                    </button>
                  )}

                <a
                  href={activeFile.objectUrl}
                  download={activeFile.name}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  title="Download file"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    stopReadingAloud();
                    setActiveFileId(null);
                  }}
                  aria-label="Close viewer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Viewer Body */}
            <div className="relative flex-1 min-h-0 overflow-auto mesh-scroll flex items-center justify-center bg-slate-50 dark:bg-[#0B0F13]">
              {activeFile.category === 'pdf' && (
                <div className="flex h-full w-full flex-col">
                  <iframe
                    title={activeFile.name}
                    src={activeFile.objectUrl}
                    className="flex-1 min-h-0 w-full border-0 bg-white"
                  />
                  <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] px-4 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Blank PDF preview on mobile? Download it to open in your device PDF viewer.</span>
                    <a
                      href={activeFile.objectUrl}
                      download={activeFile.name}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </a>
                  </div>
                </div>
              )}

              {activeFile.category === 'image' && (
                <div className="relative flex h-full w-full items-center justify-center overflow-auto p-6">
                  <img
                    src={activeFile.objectUrl}
                    alt={activeFile.name}
                    style={{
                      transform: `scale(${imgZoom}) rotate(${imgRotate}deg)`,
                      transition: 'transform 150ms ease',
                    }}
                    className="max-h-full max-w-full object-contain select-none rounded-lg shadow-md"
                  />
                  {filteredFiles.filter((f) => f.category === 'image').length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleStepViewer(-1)}
                        aria-label="Previous image"
                        className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepViewer(1)}
                        aria-label="Next image"
                        className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 cursor-pointer"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>
              )}

              {activeFile.category === 'video' && (
                <div className="flex h-full w-full flex-col items-center justify-center bg-black p-3 gap-2">
                  <video
                    ref={videoRef}
                    src={activeFile.objectUrl}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-full max-w-full rounded-lg"
                  />
                  {filteredFiles.filter((f) => f.category === 'video').length > 1 && (
                    <div className="flex items-center gap-3 text-xs text-white/80">
                      <button
                        type="button"
                        onClick={() => handleStepViewer(-1)}
                        className="inline-flex items-center gap-1 rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Previous video
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepViewer(1)}
                        className="inline-flex items-center gap-1 rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25 cursor-pointer"
                      >
                        Next video
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeFile.category === 'doc' && (
                <div className="h-full w-full overflow-y-auto mesh-scroll p-5 sm:p-8">
                  <div className="mx-auto max-w-3xl space-y-4">
                    {docLoading ? (
                      <div className="py-12 text-center text-sm text-slate-500">Reading document...</div>
                    ) : (
                      <>
                        {docNotice && (
                          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                            {docNotice}
                          </div>
                        )}
                        {csvRows && csvRows.length > 0 ? (
                          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920]">
                            <table className="min-w-full text-xs">
                              <thead className="bg-slate-100 dark:bg-slate-800">
                                <tr>
                                  {csvRows[0].map((cell, ci) => (
                                    <th key={ci} className="px-3 py-2 text-left font-semibold text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-700">
                                      {cell}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {csvRows.slice(1).map((row, ri) => (
                                  <tr key={ri} className="border-b border-slate-100 dark:border-slate-800/70">
                                    {row.map((cell, ci) => (
                                      <td key={ci} className="px-3 py-1.5 text-slate-700 dark:text-slate-300">
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : activeFile.ext === 'md' || activeFile.ext === 'markdown' ? (
                          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-6">
                            <MarkdownMessage content={docText} />
                          </div>
                        ) : docText ? (
                          <pre className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words font-sans">
                            {formattedJson ?? docText}
                          </pre>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              )}

              {activeFile.category === 'other' && (
                <div className="p-8 text-center space-y-3 max-w-md">
                  <FileIcon className="h-12 w-12 mx-auto text-slate-400" />
                  <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {activeFile.name}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Preview isn’t available for .{activeFile.ext || 'unknown'} files inside the browser. You can download it to open with its native application.
                  </p>
                  <a
                    href={activeFile.objectUrl}
                    download={activeFile.name}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-4 text-xs font-medium text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download file
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
