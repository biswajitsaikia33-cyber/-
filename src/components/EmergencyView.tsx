import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  HeartPulse,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type { AccountProfile } from '../types.ts';
import { formatAccountRelation } from '../lib/api.ts';
import {
  FIRST_AID_PROTOCOLS,
  INDIA_ASSAM_HELPLINES,
  buildSosMessageText,
  matchEmergencyProtocols,
  type EmergencyContact,
  type FirstAidProtocol,
} from '../lib/firstAidData.ts';

interface EmergencyViewProps {
  currentAccount: AccountProfile;
  initialProtocolId?: string | null;
  onClearInitialProtocol?: () => void;
  onAskAiFollowUp?: (prompt: string) => void;
}

type AidLang = 'en' | 'as' | 'hi';

const CONTACTS_STORAGE_KEY = 'localmesh_emergency_contacts_v1';

function loadContacts(): EmergencyContact[] {
  try {
    const raw = localStorage.getItem(CONTACTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const EmergencyView: React.FC<EmergencyViewProps> = ({
  currentAccount,
  initialProtocolId,
  onClearInitialProtocol,
  onAskAiFollowUp,
}) => {
  const [aidLang, setAidLang] = useState<AidLang>(() => {
    const p = currentAccount.preferredLanguage || '';
    if (p === 'as-IN') return 'as';
    if (p === 'hi-IN') return 'hi';
    return 'en';
  });
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(initialProtocolId || null);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [showAllHelplines, setShowAllHelplines] = useState(false);

  // Voice read-aloud (local zero-latency device speechSynthesis so it works completely offline)
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Calm Breathing Pacer (4s inhale · 2s hold · 6s exhale)
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale slowly' | 'Hold gently' | 'Exhale slowly'>('Inhale slowly');
  const [breathSec, setBreathSec] = useState(4);

  // CPR 110 BPM Metronome
  const [cprActive, setCprActive] = useState(false);
  const [cprBeat, setCprBeat] = useState(false);
  const [cprCount, setCprCount] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // GPS Location & SOS message
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [locUrl, setLocUrl] = useState<string | null>(null);
  const [locLabel, setLocLabel] = useState<string | null>(null);
  const [sosCopied, setSosCopied] = useState(false);

  // Personal emergency contacts (stored locally on this device for instant offline access)
  const [contacts, setContacts] = useState<EmergencyContact[]>(loadContacts);
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRel, setNewContactRel] = useState('Family');
  const [newContactPhone, setNewContactPhone] = useState('');

  useEffect(() => {
    if (initialProtocolId) {
      setSelectedId(initialProtocolId);
      setCheckedSteps({});
      onClearInitialProtocol?.();
    }
  }, [initialProtocolId, onClearInitialProtocol]);

  useEffect(() => {
    try {
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
    } catch {
      // ignore
    }
  }, [contacts]);

  // Stop speech, audio context & timers on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Guided breathing timer
  useEffect(() => {
    if (!breathingActive) return;
    let tick = 0; // 0..11 => 12s cycle (0-3 inhale, 4-5 hold, 6-11 exhale)
    setBreathPhase('Inhale slowly');
    setBreathSec(4);
    const id = setInterval(() => {
      tick = (tick + 1) % 12;
      if (tick < 4) {
        setBreathPhase('Inhale slowly');
        setBreathSec(4 - tick);
      } else if (tick < 6) {
        setBreathPhase('Hold gently');
        setBreathSec(6 - tick);
      } else {
        setBreathPhase('Exhale slowly');
        setBreathSec(12 - tick);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [breathingActive]);

  // CPR 110 BPM metronome (545ms interval)
  useEffect(() => {
    if (!cprActive) {
      setCprBeat(false);
      return;
    }
    const playTick = () => {
      try {
        const AudioCtx =
          window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 660;
        gain.gain.value = 0.08;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.045);
      } catch {
        // ignore audio failure
      }
    };
    let offTimer: ReturnType<typeof setTimeout> | null = null;
    const pulse = () => {
      playTick();
      setCprBeat(true);
      setCprCount((c) => c + 1);
      if (offTimer) clearTimeout(offTimer);
      offTimer = setTimeout(() => setCprBeat(false), 120);
    };
    pulse();
    const id = setInterval(pulse, 545);
    return () => {
      clearInterval(id);
      if (offTimer) clearTimeout(offTimer);
    };
  }, [cprActive]);

  const filteredProtocols = useMemo(() => {
    if (!query.trim()) return FIRST_AID_PROTOCOLS;
    const hits = matchEmergencyProtocols(query);
    if (hits.length > 0) return hits;
    const q = query.toLowerCase();
    return FIRST_AID_PROTOCOLS.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.titleAs.toLowerCase().includes(q) ||
        p.titleHi.toLowerCase().includes(q) ||
        p.shortSummary.toLowerCase().includes(q)
    );
  }, [query]);

  const selectedProtocol: FirstAidProtocol | null = useMemo(
    () => FIRST_AID_PROTOCOLS.find((p) => p.id === selectedId) || null,
    [selectedId]
  );

  const getTitle = (p: FirstAidProtocol) =>
    aidLang === 'as' ? p.titleAs : aidLang === 'hi' ? p.titleHi : p.title;
  const getSteps = (p: FirstAidProtocol) =>
    aidLang === 'as' ? p.stepsAs : aidLang === 'hi' ? p.stepsHi : p.steps;

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakProtocol = (p: FirstAidProtocol) => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    stopSpeech();
    const steps = getSteps(p);
    const intro = p.callImmediately
      ? `Emergency: ${getTitle(p)}. Call ${p.recommendedNumber} or 112 immediately.`
      : `First aid for ${getTitle(p)}.`;
    const utter = new SpeechSynthesisUtterance(`${intro} ${steps.map((s, i) => `Step ${i + 1}: ${s}`).join(' ')}`);
    utter.lang = aidLang === 'as' ? 'bn-IN' : aidLang === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.94;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setLocError('GPS location is not supported on this device.');
      return;
    }
    setLocLoading(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        setLocUrl(`https://maps.google.com/?q=${lat},${lng}`);
        setLocLabel(`${lat}, ${lng}`);
        setLocLoading(false);
      },
      () => {
        setLocError('Location access denied. Turn on GPS/location permission to attach coordinates.');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const sosMessage = buildSosMessageText(
    currentAccount.name,
    formatAccountRelation(currentAccount),
    locUrl || undefined,
    selectedProtocol?.title
  );

  const handleCopySos = async () => {
    try {
      await navigator.clipboard.writeText(sosMessage);
      setSosCopied(true);
      setTimeout(() => setSosCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newContactName.trim();
    const phone = newContactPhone.trim();
    if (!name || !phone) return;
    setContacts((prev) => [
      ...prev,
      { id: `ec-${Date.now()}`, name, relation: newContactRel.trim() || 'Contact', phone },
    ]);
    setNewContactName('');
    setNewContactPhone('');
    setShowAddContact(false);
  };

  const primaryHelplines = INDIA_ASSAM_HELPLINES.slice(0, 4);
  const extraHelplines = INDIA_ASSAM_HELPLINES.slice(4);

  return (
    <div className="h-full overflow-y-auto mesh-scroll px-4 sm:px-6 lg:px-10 py-5">
      <div className="mx-auto max-w-4xl space-y-5 pb-12">
        {/* Emergency Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1
              className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <ShieldAlert className="h-6 w-6 text-red-600 dark:text-red-400" />
              Emergency First Aid &amp; SOS
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Works instantly offline. Stay calm, call emergency help first, and follow step-by-step guidance.
            </p>
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(
              [
                { id: 'en', label: 'English' },
                { id: 'as', label: 'অসমীয়া' },
                { id: 'hi', label: 'हिन्दी' },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  stopSpeech();
                  setAidLang(l.id);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  aidLang === l.id
                    ? 'bg-white dark:bg-[#182028] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Instant One-Tap Emergency Helplines */}
        <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-red-800 dark:text-red-300">
              One-Tap Emergency Call (India &amp; Assam · 24×7)
            </div>
            <button
              type="button"
              onClick={() => setShowAllHelplines((v) => !v)}
              className="text-xs font-medium text-red-700 dark:text-red-300 hover:underline cursor-pointer"
            >
              {showAllHelplines ? 'Hide extra numbers' : 'More helplines (Fire, Police, Crisis)'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {primaryHelplines.map((h) => (
              <a
                key={h.id}
                href={`tel:${h.number}`}
                className="flex flex-col items-start rounded-xl bg-white dark:bg-[#131920] border border-red-200 dark:border-red-900/60 px-3.5 py-3 hover:border-red-400 dark:hover:border-red-700 transition-colors"
              >
                <span className="flex items-center gap-1.5 text-xl font-bold text-red-600 dark:text-red-400 tabular-nums">
                  <Phone className="h-4 w-4" />
                  {h.number}
                </span>
                <span className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                  {aidLang === 'as' ? h.labelAs : aidLang === 'hi' ? h.labelHi : h.label}
                </span>
                <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                  {h.region}
                </span>
              </a>
            ))}
          </div>

          {showAllHelplines && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {extraHelplines.map((h) => (
                <a
                  key={h.id}
                  href={`tel:${h.number}`}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white/90 dark:bg-[#131920] border border-slate-200 dark:border-slate-800 px-3 py-2.5 hover:border-red-300 dark:hover:border-red-800"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {aidLang === 'as' ? h.labelAs : aidLang === 'hi' ? h.labelHi : h.label}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {h.description}
                    </div>
                  </div>
                  <span className="text-sm font-bold text-red-600 dark:text-red-400 tabular-nums shrink-0">
                    {h.number}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Selected Protocol Step-by-Step View */}
        {selectedProtocol ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span
                    className={
                      selectedProtocol.severity === 'critical'
                        ? 'text-red-600 dark:text-red-400'
                        : selectedProtocol.severity === 'calm'
                        ? 'text-[#0F766E] dark:text-teal-400'
                        : 'text-amber-700 dark:text-amber-300'
                    }
                  >
                    {selectedProtocol.severity === 'critical'
                      ? 'CRITICAL EMERGENCY'
                      : selectedProtocol.severity === 'calm'
                      ? 'CALM & GROUNDING AID'
                      : 'URGENT FIRST AID'}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {getTitle(selectedProtocol)}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{selectedProtocol.shortSummary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakProtocol(selectedProtocol)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {isSpeaking ? <VolumeX className="h-4 w-4 text-red-600" /> : <Volume2 className="h-4 w-4 text-[#0F766E]" />}
                  {isSpeaking ? 'Stop audio' : 'Read aloud'}
                </button>
                <a
                  href={`tel:${selectedProtocol.recommendedNumber}`}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-700 px-3.5 text-xs font-semibold text-white"
                >
                  <Phone className="h-4 w-4" />
                  Call {selectedProtocol.recommendedNumber}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setCprActive(false);
                    setBreathingActive(false);
                    setSelectedId(null);
                    setCheckedSteps({});
                  }}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Back to all protocols"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Interactive CPR 110 BPM Metronome */}
            {selectedProtocol.hasCprMetronome && (
              <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-11 w-11 rounded-full flex items-center justify-center transition-transform duration-100 ${
                      cprBeat
                        ? 'scale-110 bg-red-600 text-white'
                        : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                    }`}
                  >
                    <HeartPulse className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      CPR Chest Compression Beat (110 BPM)
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                      {cprActive ? `Push on each beat · ${cprCount} compressions` : 'Start audio + visual rhythm to push hard & fast'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!cprActive) setCprCount(0);
                    setCprActive((v) => !v);
                  }}
                  className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                    cprActive
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  {cprActive ? 'Stop CPR Beat' : 'Start CPR Beat'}
                </button>
              </div>
            )}

            {/* Interactive Calm Breathing Pacer */}
            {selectedProtocol.hasBreathingPacer && (
              <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/50 dark:bg-teal-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-14 w-14 rounded-full border-2 border-[#0F766E] dark:border-teal-400 flex items-center justify-center text-sm font-bold text-[#0F766E] dark:text-teal-300 tabular-nums transition-transform duration-1000 ${
                      breathingActive && breathPhase === 'Inhale slowly'
                        ? 'scale-115 bg-teal-100/70 dark:bg-teal-900/40'
                        : breathingActive && breathPhase === 'Exhale slowly'
                        ? 'scale-90'
                        : ''
                    }`}
                  >
                    {breathingActive ? `${breathSec}s` : <Wind className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {breathingActive ? breathPhase : 'Guided Panic Breathing (4-2-6)'}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      Inhale 4 seconds → Hold 2 seconds → Exhale slowly 6 seconds
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBreathingActive((v) => !v)}
                  className="min-h-[38px] rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  {breathingActive ? 'Pause' : 'Start breathing'}
                </button>
              </div>
            )}

            {/* Step-by-step interactive checklist */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Step-by-step actions (tap to check off)
              </div>
              <ol className="space-y-2">
                {getSteps(selectedProtocol).map((step, idx) => {
                  const done = Boolean(checkedSteps[idx]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          done
                            ? 'border-teal-300 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/25 text-slate-500 dark:text-slate-400 line-through'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-slate-900 dark:text-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                            done
                              ? 'bg-[#0F766E] text-white'
                              : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          }`}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                        </span>
                        <span className="text-sm leading-relaxed">{step}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* DO NOT & Red flags */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/20 p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Do NOT do
                </div>
                <ul className="space-y-1 text-xs text-red-900 dark:text-red-200 list-disc pl-4">
                  {selectedProtocol.doNot.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                  Red flags — Call 108/112 immediately
                </div>
                <ul className="space-y-1 text-xs text-amber-900 dark:text-amber-200 list-disc pl-4">
                  {selectedProtocol.redFlags.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {onAskAiFollowUp && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onAskAiFollowUp(
                      `Emergency follow-up for ${selectedProtocol.title}: give me concise calm safety advice while waiting for emergency medical help.`
                    )
                  }
                  className="text-xs font-medium text-[#0F766E] dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Ask Bitu a quick follow-up question in chat →
                </button>
              </div>
            )}
          </div>
        ) : null}

        {/* Quick Symptom / Situation Search */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search emergency (e.g. snake bite, choking, burn, chest pain, panic, সাপ, সাँप)..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-red-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredProtocols.map((p) => {
              const active = selectedId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    setCprActive(false);
                    setSelectedId(p.id);
                    setCheckedSteps({});
                  }}
                  className={`flex flex-col text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    active
                      ? 'border-red-500 bg-red-50/40 dark:bg-red-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide ${
                        p.severity === 'critical'
                          ? 'text-red-600 dark:text-red-400'
                          : p.severity === 'calm'
                          ? 'text-[#0F766E] dark:text-teal-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {p.severity === 'critical' ? `Critical · ${p.recommendedNumber}` : p.severity === 'calm' ? 'Calm Aid' : 'Urgent'}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {getTitle(p)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {p.shortSummary}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Calm Breathing Helper & Location / Contacts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* SOS GPS Location & Message */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#0F766E] dark:text-teal-400" />
                Share Live Location SOS
              </h2>
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={locLoading}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {locLoading ? 'Locating...' : locUrl ? 'Refresh GPS' : 'Get GPS location'}
              </button>
            </div>
            {locLabel && (
              <div className="text-xs font-mono text-[#0F766E] dark:text-teal-400">
                GPS ready: {locLabel}
              </div>
            )}
            {locError && <div className="text-xs text-red-600 dark:text-red-400">{locError}</div>}
            <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 p-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {sosMessage}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopySos()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-3 text-xs font-medium text-white cursor-pointer"
              >
                {sosCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {sosCopied ? 'Copied SOS text' : 'Copy SOS message'}
              </button>
              <a
                href={`sms:?body=${encodeURIComponent(sosMessage)}`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Send via SMS
              </a>
            </div>
          </div>

          {/* Personal Emergency Contacts */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-red-600 dark:text-red-400" />
                My Emergency Contacts
              </h2>
              <button
                type="button"
                onClick={() => setShowAddContact((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            </div>

            {showAddContact && (
              <form onSubmit={handleAddContact} className="space-y-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5">
                <input
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Name (e.g. Maa, Dr. Sharma)"
                  className="w-full min-h-[34px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-2.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={newContactRel}
                    onChange={(e) => setNewContactRel(e.target.value)}
                    placeholder="Relation"
                    className="w-full min-h-[34px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-2.5 text-xs"
                  />
                  <input
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    placeholder="Phone number"
                    type="tel"
                    className="w-full min-h-[34px] rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-2.5 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-[#0F766E] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                >
                  Save contact
                </button>
              </form>
            )}

            {contacts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save trusted family or doctor numbers on this device for instant one-tap calling and SMS alerts during emergencies.
              </p>
            ) : (
              <ul className="space-y-2">
                {contacts.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {c.name} <span className="font-normal text-slate-500">· {c.relation}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{c.phone}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={`tel:${c.phone}`}
                        className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        Call
                      </a>
                      <a
                        href={`sms:${c.phone}?body=${encodeURIComponent(sosMessage)}`}
                        className="rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200"
                      >
                        SMS
                      </a>
                      <button
                        type="button"
                        onClick={() => setContacts((prev) => prev.filter((item) => item.id !== c.id))}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Remove ${c.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Safety notice: This built-in first aid guide provides general emergency steps to help you act calmly while waiting for trained medical professionals. It does not replace doctors or hospital care — always call 108 or 112 in life-threatening emergencies.
        </p>
      </div>
    </div>
  );
};
