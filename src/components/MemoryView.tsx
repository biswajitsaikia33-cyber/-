import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Brain,
  Check,
  Edit3,
  Globe,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  AccountProfile,
  MemoryEntry,
  MemoryKind,
  MemoryScope,
  MemorySettings,
  MemoryStats,
} from '../types.ts';
import { DEFAULT_MEMORY_SETTINGS } from '../types.ts';
import {
  clearMemory,
  createMemoryEntry,
  deleteMemoryEntry,
  fetchMemory,
  formatRelativeTime,
  syncMemoryFromHistory,
  updateMemoryEntry,
  updateMemorySettings,
} from '../lib/api.ts';

interface MemoryViewProps {
  currentAccount: AccountProfile;
  refreshNonce?: number;
}

const LANG_BADGE_MAP: Record<string, string> = {
  en: 'English',
  as: 'অসমীয়া',
  'roman-as': 'Roman AS',
  hi: 'हिन्दी',
  'roman-hi': 'Hinglish',
  tri: 'AS·HI·EN',
  bn: 'বাংলা',
  pa: 'ਪੰਜਾਬੀ',
  mr: 'मराठी',
  ne: 'नेपाली',
};

export const MemoryView: React.FC<MemoryViewProps> = ({ currentAccount, refreshNonce = 0 }) => {
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [settings, setSettings] = useState<MemorySettings>(DEFAULT_MEMORY_SETTINGS);
  const [stats, setStats] = useState<MemoryStats>({
    totalEntries: 0,
    qaCount: 0,
    factCount: 0,
    cacheableCount: 0,
    sharedCount: 0,
    totalCacheHits: 0,
    totalRecalls: 0,
    estimatedTimeSavedSec: 0,
    topLanguage: 'en',
  });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'cacheable' | 'fact' | 'qa'>('all');
  const [langFilter, setLangFilter] = useState<'all' | 'en' | 'as' | 'hi' | 'tri'>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'private' | 'family'>('all');

  // Add / Teach AI form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newKind, setNewKind] = useState<MemoryKind>('qa');
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newLang, setNewLang] = useState('en');
  const [newScope, setNewScope] = useState<MemoryScope>('private');
  const [newPinned, setNewPinned] = useState(false);
  const [savingNew, setSavingNew] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Inline clear confirmation
  const [confirmClear, setConfirmClear] = useState(false);

  const isFamily = currentAccount.relationshipType === 'family';

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 200);
    return () => clearTimeout(t);
  }, [query]);

  const loadMemory = useCallback(async () => {
    try {
      setError(null);
      const res = await fetchMemory({
        q: debouncedQuery || undefined,
        kind: kindFilter,
        language: langFilter,
        scope: scopeFilter,
      });
      setEntries(res.entries);
      setSettings(res.settings);
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load stored memory.');
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, kindFilter, langFilter, scopeFilter]);

  useEffect(() => {
    void loadMemory();
  }, [loadMemory, refreshNonce]);

  const noticeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 2800);
  };

  const handleToggleSetting = async (key: keyof MemorySettings) => {
    const nextVal = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextVal }));
    try {
      const updated = await updateMemorySettings({ [key]: nextVal });
      setSettings(updated);
    } catch (err) {
      setSettings((prev) => ({ ...prev, [key]: !nextVal }));
      setError(err instanceof Error ? err.message : 'Could not update setting.');
    }
  };

  const handleSyncHistory = async () => {
    setSyncing(true);
    setError(null);
    try {
      const res = await syncMemoryFromHistory();
      setStats(res.stats);
      await loadMemory();
      flashNotice(
        res.added > 0 || res.factsAdded > 0
          ? `Imported ${res.added} Q&A${res.added === 1 ? '' : 's'} and ${res.factsAdded} fact${res.factsAdded === 1 ? '' : 's'}.`
          : 'Memory is already up to date with your chats.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sync chat history.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnswer.trim() || (newKind === 'qa' && !newQuestion.trim())) {
      setError(newKind === 'qa' ? 'Enter both a question and an answer.' : 'Enter the fact to remember.');
      return;
    }
    setSavingNew(true);
    setError(null);
    try {
      const res = await createMemoryEntry({
        kind: newKind,
        question: newKind === 'qa' ? newQuestion.trim() : newQuestion.trim() || newAnswer.trim().slice(0, 80),
        answer: newAnswer.trim(),
        language: newLang,
        scope: isFamily ? newScope : 'private',
        pinned: newKind === 'fact' ? true : newPinned,
        cacheable: newKind === 'qa',
      });
      setEntries((prev) => [res.entry, ...prev]);
      setStats(res.stats);
      setNewQuestion('');
      setNewAnswer('');
      setNewPinned(false);
      setShowAddForm(false);
      flashNotice(newKind === 'qa' ? 'Saved Q&A for instant recall.' : 'Saved core fact to AI memory.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSavingNew(false);
    }
  };

  const handleQuickUpdate = async (
    entry: MemoryEntry,
    patch: Partial<Pick<MemoryEntry, 'pinned' | 'scope' | 'cacheable'>>
  ) => {
    try {
      const res = await updateMemoryEntry(entry.id, patch);
      setEntries((prev) => prev.map((item) => (item.id === entry.id ? res.entry : item)));
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update memory entry.');
    }
  };

  const handleSaveEdit = async (entry: MemoryEntry) => {
    if (!editAnswer.trim()) return;
    setSavingEdit(true);
    try {
      const res = await updateMemoryEntry(entry.id, {
        question: editQuestion.trim() || entry.question,
        answer: editAnswer.trim(),
      });
      setEntries((prev) => prev.map((item) => (item.id === entry.id ? res.entry : item)));
      setStats(res.stats);
      setEditingId(null);
      flashNotice('Memory entry updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (entry: MemoryEntry) => {
    try {
      const res = await deleteMemoryEntry(entry.id);
      setEntries((prev) => prev.filter((item) => item.id !== entry.id));
      setStats(res.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete entry.');
    }
  };

  const handleClearUnpinned = async () => {
    try {
      const res = await clearMemory({ includePinned: false, kind: 'all' });
      setConfirmClear(false);
      await loadMemory();
      flashNotice(`Cleared ${res.removed} unpinned entr${res.removed === 1 ? 'y' : 'ies'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not clear memory.');
    }
  };

  return (
    <div className="h-full overflow-y-auto mesh-scroll px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-4xl space-y-5 pb-10">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1
              className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Brain className="h-6 w-6 text-[#0F766E] dark:text-teal-400" />
              AI Memory &amp; Instant Recall
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Bitu automatically stores knowledge from every question and answer so repeated queries reply in milliseconds and future answers remember what matters to you.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSyncHistory()}
              disabled={syncing}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Sync chats
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-3.5 text-xs font-medium text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Teach AI
            </button>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Saved Q&As', value: stats.qaCount, sub: `${stats.cacheableCount} instant-ready` },
            { label: 'Core Facts', value: stats.factCount, sub: 'Always remembered' },
            { label: 'Instant Hits', value: stats.totalCacheHits, sub: `${stats.totalRecalls} total recalls` },
            {
              label: 'Time Saved',
              value: stats.estimatedTimeSavedSec >= 60
                ? `${(stats.estimatedTimeSavedSec / 60).toFixed(1)}m`
                : `${stats.estimatedTimeSavedSec.toFixed(1)}s`,
              sub: 'Faster responses',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-3.5"
            >
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{stat.label}</div>
              <div className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {stat.value}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Intelligence toggles */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            {
              key: 'autoLearn' as const,
              title: 'Auto-learn from every Q&A',
              desc: 'Store useful answers and preferences after each chat turn.',
            },
            {
              key: 'instantCache' as const,
              title: 'Instant cached replies',
              desc: 'Serve matching non-live questions in milliseconds without waiting.',
            },
            {
              key: 'contextRecall' as const,
              title: 'Smart context recall',
              desc: 'Supply relevant past Q&As and facts to improve future answers.',
            },
            ...(isFamily
              ? [
                  {
                    key: 'shareGeneralWithFamily' as const,
                    title: 'Share new Q&As with family',
                    desc: 'Let verified family accounts reuse answers you learn.',
                  },
                ]
              : []),
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-2.5 cursor-pointer rounded-lg p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={() => void handleToggleSetting(item.key)}
                className="mt-0.5 h-4 w-4 accent-[#0F766E] rounded"
              />
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</span>
              </span>
            </label>
          ))}
        </div>

        {notice && (
          <div className="rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 px-3.5 py-2 text-xs font-medium text-teal-800 dark:text-teal-200 flex items-center gap-2">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Teach AI form */}
        {showAddForm && (
          <form
            onSubmit={handleCreateEntry}
            className="rounded-xl border border-[#0F766E]/35 dark:border-teal-600/40 bg-white dark:bg-[#131920] p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Teach Bitu something new
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 max-w-xs">
              {(['qa', 'fact'] as MemoryKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setNewKind(k)}
                  className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                    newKind === k
                      ? 'bg-white dark:bg-[#182028] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {k === 'qa' ? 'Q&A Pair (Instant)' : 'Core Fact'}
                </button>
              ))}
            </div>

            <input
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder={
                newKind === 'qa'
                  ? 'Question (e.g., What is the capital of Assam? / অসমৰ ৰাজধানী কি?)'
                  : 'Short label (optional, e.g., Allergies or Preferred greeting)'
              }
              className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F766E] focus:outline-none"
            />
            <textarea
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              rows={3}
              placeholder={
                newKind === 'qa'
                  ? 'Answer to serve instantaneously whenever this question is asked...'
                  : 'Fact for Bitu to always remember (e.g., Our family lives in Jorhat, Assam.)'
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-[#0F766E] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <select
                  value={newLang}
                  onChange={(e) => setNewLang(e.target.value)}
                  className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="en">English</option>
                  <option value="as">Assamese (অসমীয়া)</option>
                  <option value="roman-as">Roman Assamese</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="roman-hi">Hinglish</option>
                  <option value="tri">All 3 (AS·HI·EN)</option>
                </select>
                {isFamily && (
                  <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newScope === 'family'}
                      onChange={(e) => setNewScope(e.target.checked ? 'family' : 'private')}
                      className="h-3.5 w-3.5 accent-[#0F766E]"
                    />
                    Share with family
                  </label>
                )}
                {newKind === 'qa' && (
                  <label className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPinned}
                      onChange={(e) => setNewPinned(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#0F766E]"
                    />
                    Pin
                  </label>
                )}
              </div>
              <button
                type="submit"
                disabled={savingNew}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-4 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
              >
                {savingNew ? 'Saving...' : 'Save to memory'}
              </button>
            </div>
          </form>
        )}

        {/* Search & Filters */}
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search stored Q&As, facts, or test recall in English / অসমীয়া / हिन्दी..."
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none"
              />
            </div>
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value as 'all' | 'en' | 'as' | 'hi' | 'tri')}
              aria-label="Filter by language"
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-3 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="all">All languages</option>
              <option value="en">English</option>
              <option value="as">Assamese</option>
              <option value="hi">Hindi</option>
              <option value="tri">AS·HI·EN</option>
            </select>
            {isFamily && (
              <select
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value as 'all' | 'private' | 'family')}
                aria-label="Filter by visibility"
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-3 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">Private &amp; Family</option>
                <option value="private">Private only</option>
                <option value="family">Shared family</option>
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'cacheable', label: 'Instant ready' },
                  { id: 'fact', label: 'Core facts' },
                  { id: 'qa', label: 'All Q&As' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setKindFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    kindFilter === tab.id
                      ? 'bg-white dark:bg-[#182028] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {stats.totalEntries > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
              >
                Clear unpinned
              </button>
            )}
            {confirmClear && (
              <div className="inline-flex items-center gap-2 text-xs">
                <span className="text-slate-600 dark:text-slate-300">Clear unpinned entries?</span>
                <button
                  type="button"
                  onClick={() => void handleClearUnpinned()}
                  className="rounded-md bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700 cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Entries list */}
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading stored memory...
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-[#131920]/60 p-8 text-center space-y-2">
            <Brain className="h-8 w-8 mx-auto text-slate-300 dark:text-slate-600" />
            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {query ? 'No matching memories found.' : 'No stored knowledge yet.'}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Ask questions in Chat and Bitu automatically stores every good answer here for faster replies next time — or click “Teach AI” above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const canEdit =
                entry.ownerId === currentAccount.id || (currentAccount.isHost && entry.scope === 'family');
              const isEditing = editingId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <span className={entry.kind === 'fact' ? 'text-amber-700 dark:text-amber-300 flex items-center gap-1' : 'text-[#0F766E] dark:text-teal-400 flex items-center gap-1'}>
                          {entry.kind === 'fact' ? <Sparkles className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
                          {entry.kind === 'fact' ? 'Core fact' : entry.cacheable === false ? 'Context Q&A' : 'Instant Q&A'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Globe className="h-3 w-3" />
                          {LANG_BADGE_MAP[entry.language] || entry.language}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          {entry.scope === 'family' ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                          {entry.scope === 'family' ? 'Family' : 'Private'}
                        </span>
                        {(entry.cacheHitCount > 0 || entry.useCount > 0) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-slate-700 dark:text-slate-300">
                              {entry.cacheHitCount > 0 ? `${entry.cacheHitCount} instant hits` : `${entry.useCount} recalls`}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(entry.lastUsedAt || entry.updatedAt)}</span>
                      </div>

                      {!isEditing ? (
                        <>
                          <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                            {entry.question}
                          </div>
                          <div className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-words line-clamp-4">
                            {entry.answer}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2 pt-1">
                          <input
                            value={editQuestion}
                            onChange={(e) => setEditQuestion(e.target.value)}
                            className="w-full min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-sm text-slate-900 dark:text-slate-100"
                          />
                          <textarea
                            value={editAnswer}
                            onChange={(e) => setEditAnswer(e.target.value)}
                            rows={3}
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSaveEdit(entry)}
                              disabled={savingEdit}
                              className="rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0D655E] disabled:opacity-50 cursor-pointer"
                            >
                              {savingEdit ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {canEdit && !isEditing && (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleQuickUpdate(entry, { pinned: !entry.pinned })}
                          title={entry.pinned ? 'Unpin memory' : 'Pin memory'}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                            entry.pinned
                              ? 'text-[#0F766E] dark:text-teal-400 bg-[#0F766E]/10'
                              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700'
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${entry.pinned ? 'fill-current' : ''}`} />
                        </button>
                        {isFamily && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickUpdate(entry, {
                                scope: entry.scope === 'family' ? 'private' : 'family',
                              })
                            }
                            title={entry.scope === 'family' ? 'Make private' : 'Share with family'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 cursor-pointer"
                          >
                            {entry.scope === 'family' ? <Users className="h-3.5 w-3.5 text-[#0F766E]" /> : <Lock className="h-3.5 w-3.5" />}
                          </button>
                        )}
                        {entry.kind === 'qa' && (
                          <button
                            type="button"
                            onClick={() => void handleQuickUpdate(entry, { cacheable: entry.cacheable === false })}
                            title={entry.cacheable === false ? 'Enable instant cache reply' : 'Disable instant cache reply'}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 cursor-pointer"
                          >
                            <Zap className={`h-3.5 w-3.5 ${entry.cacheable !== false ? 'text-amber-500 fill-amber-500/20' : ''}`} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(entry.id);
                            setEditQuestion(entry.question);
                            setEditAnswer(entry.answer);
                          }}
                          title="Edit entry"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(entry)}
                          title="Delete entry"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
