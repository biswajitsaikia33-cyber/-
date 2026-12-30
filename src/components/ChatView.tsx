import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Brain,
  CalendarDays,
  Check,
  Copy,
  Globe,
  ImagePlus,
  Loader2,
  Mic,
  Phone,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type {
  AccountProfile,
  BackendProfile,
  ChatMessage,
  Conversation,
  MessageAttachment,
  ThinkingLevel,
} from '../types.ts';
import { SYSTEM_PROMPT_PRESETS } from '../types.ts';
import {
  TtsCooldownError,
  formatAccountRelation,
  synthesizeSpeech,
  transcribeVoiceAudio,
} from '../lib/api.ts';
import {
  DEFAULT_VOICE_BY_GENDER,
  FOCUS_LANGUAGE_CODES,
  GEMINI_VOICES,
  INDIAN_LANGUAGES,
  MULTILINGUAL_STARTERS,
  REPLY_SCRIPT_OPTIONS,
  VOICE_ACCENTS,
  cleanTextForSpeech,
  detectTextDirection,
  detectTtsLanguageCode,
  getLanguageByCode,
  type ReplyScriptMode,
  type VoiceAccent,
  type VoiceGender,
} from '../lib/languages.ts';
import { getDualCalendarNow, type DualCalendarDate } from '../lib/assameseCalendar.ts';
import { detectUrgentChatProtocol } from '../lib/firstAidData.ts';
import { MarkdownMessage } from './MarkdownMessage.tsx';

interface ChatViewProps {
  conversation: Conversation | null;
  currentAccount: AccountProfile;
  activeBackend: BackendProfile;
  activeModel: string;
  thinkingLevel: ThinkingLevel;
  defaultSystemPrompt: string;
  languageCode: string;
  replyScript: ReplyScriptMode;
  isStreaming: boolean;
  onSendMessage: (text: string, attachments: MessageAttachment[]) => void;
  onStopStreaming: () => void;
  onRegenerate: (bypassCache?: boolean) => void;
  onUpdateSystemPrompt: (prompt: string) => void;
  onUpdateThinkingLevel: (level: ThinkingLevel) => void;
  onUpdateLanguagePrefs: (languageCode: string, replyScript: ReplyScriptMode) => void;
  onToggleShare?: (shared: boolean) => void;
  onOpenModels: () => void;
  onOpenCalendar?: () => void;
  onOpenMemory?: () => void;
  onOpenEmergency?: (protocolId?: string) => void;
}

function formatElapsed(ms?: number): string {
  if (!ms || ms <= 0) return '';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const ChatView: React.FC<ChatViewProps> = ({
  conversation,
  currentAccount,
  activeBackend,
  activeModel,
  thinkingLevel,
  defaultSystemPrompt,
  languageCode,
  replyScript,
  isStreaming,
  onSendMessage,
  onStopStreaming,
  onRegenerate,
  onUpdateSystemPrompt,
  onUpdateThinkingLevel,
  onUpdateLanguagePrefs,
  onToggleShare,
  onOpenModels,
  onOpenCalendar,
  onOpenMemory,
  onOpenEmergency,
}) => {
  const [draft, setDraft] = useState('');
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPromptPanel, setShowPromptPanel] = useState(false);
  const [showLangPanel, setShowLangPanel] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [dismissedAidId, setDismissedAidId] = useState<string | null>(null);
  const [dualNow, setDualNow] = useState<DualCalendarDate>(() => getDualCalendarNow());

  useEffect(() => {
    const t = setInterval(() => setDualNow(getDualCalendarNow()), 30000);
    return () => clearInterval(t);
  }, []);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordCanceledRef = useRef(false);
  const speechRecRef = useRef<{ stop?: () => void; abort?: () => void } | null>(null);
  const speechBaseDraftRef = useRef('');
  const speechFinalTextRef = useRef('');
  const speechGotResultRef = useRef(false);
  const speechFallbackTriggeredRef = useRef(false);

  // Text-to-speech playback & auto-speak state (defaults ON like Google Gemini)
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('localmesh_auto_speak_v1');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [ttsEngine, setTtsEngine] = useState<'auto' | 'fast'>(() => {
    try {
      return localStorage.getItem('localmesh_tts_engine_v1') === 'fast' ? 'fast' : 'auto';
    } catch {
      return 'auto';
    }
  });
  const [ttsGender, setTtsGender] = useState<VoiceGender>(() => {
    try {
      const saved = localStorage.getItem('localmesh_tts_gender_v2');
      if (saved === 'male' || saved === 'female') return saved;
      return 'female';
    } catch {
      return 'female';
    }
  });
  const [ttsVoice, setTtsVoice] = useState<string>(() => {
    try {
      const savedGenderRaw = localStorage.getItem('localmesh_tts_gender_v2');
      const savedVoiceRaw = localStorage.getItem('localmesh_tts_voice_v2');
      const savedVoice = savedVoiceRaw === 'Charon' ? 'Fenrir' : savedVoiceRaw;
      const inferredGender: VoiceGender =
        savedGenderRaw === 'male' || savedGenderRaw === 'female' ? savedGenderRaw : 'female';
      if (savedVoice && GEMINI_VOICES.some((v) => v.id === savedVoice && v.gender === inferredGender)) {
        return savedVoice;
      }
      return DEFAULT_VOICE_BY_GENDER[inferredGender];
    } catch {
      return 'Kore';
    }
  });
  const [ttsLangMode, setTtsLangMode] = useState<VoiceAccent>(() => {
    try {
      const saved = localStorage.getItem('localmesh_tts_lang_v1');
      if (saved === 'as-IN' || saved === 'hi-IN' || saved === 'en-IN') return saved;
      return 'auto';
    } catch {
      return 'auto';
    }
  });
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [speakingLangLabel, setSpeakingLangLabel] = useState<string>('');
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [pendingPlayMsg, setPendingPlayMsg] = useState<ChatMessage | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ttsSpeakDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ttsSessionIdRef = useRef<number>(0);
  const activeSpeechMsgRef = useRef<ChatMessage | null>(null);
  const ttsCacheRef = useRef<Map<string, { audioBase64: string; mimeType: string }>>(new Map());
  const ttsCooldownUntilRef = useRef<number>(0);
  const browserVoicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const wasStreamingRef = useRef(false);
  const lastAutoSpokenMsgIdRef = useRef<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const messages = conversation?.messages || [];
  const effectiveSystemPrompt = conversation?.systemPrompt ?? defaultSystemPrompt;
  const currentLang = getLanguageByCode(languageCode);
  const inputDir = draft ? detectTextDirection(draft) : currentLang.dir || 'ltr';

  // Pre-warm device SpeechSynthesis voices so fallback speaking starts immediately
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      try {
        browserVoicesRef.current = window.speechSynthesis.getVoices();
      } catch {
        // ignore
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (stickToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, messages[messages.length - 1]?.content, isStreaming]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`;
  }, [draft]);

  useEffect(() => {
    return () => {
      recordCanceledRef.current = true;
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (ttsTimeoutRef.current) clearTimeout(ttsTimeoutRef.current);
      if (ttsSpeakDelayRef.current) clearTimeout(ttsSpeakDelayRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      try {
        speechRecRef.current?.abort?.();
        speechRecRef.current?.stop?.();
      } catch {
        // ignore
      }
      recordStreamRef.current?.getTracks().forEach((t) => t.stop());
      ttsAbortRef.current?.abort();
      audioElRef.current?.pause();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const unlockAudioGesture = () => {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        if (audioCtxRef.current.state === 'suspended') {
          void audioCtxRef.current.resume().catch(() => {});
        }
      }
    } catch {
      // ignore
    }
  };

  const handleToggleAutoSpeak = () => {
    setAutoSpeak((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('localmesh_auto_speak_v1', String(next));
      } catch {
        // ignore
      }
      if (!next) {
        stopSpeaking();
      }
      return next;
    });
  };

  const handleChangeGender = (nextGender: VoiceGender) => {
    const defaultVoice = DEFAULT_VOICE_BY_GENDER[nextGender];
    const currentlyActiveMsg = activeSpeechMsgRef.current;
    setTtsGender(nextGender);
    setTtsVoice(defaultVoice);
    try {
      localStorage.setItem('localmesh_tts_gender_v2', nextGender);
      localStorage.setItem('localmesh_tts_voice_v2', defaultVoice);
    } catch {
      // ignore
    }
    if (currentlyActiveMsg) {
      unlockAudioGesture();
      void speakMessage(currentlyActiveMsg, false, {
        gender: nextGender,
        voice: defaultVoice,
      });
    }
  };

  const handleChangeVoice = (nextVoice: string) => {
    const meta = GEMINI_VOICES.find((v) => v.id === nextVoice);
    const nextGender: VoiceGender = meta ? meta.gender : ttsGender;
    const currentlyActiveMsg = activeSpeechMsgRef.current;
    setTtsVoice(nextVoice);
    if (meta) setTtsGender(meta.gender);
    try {
      localStorage.setItem('localmesh_tts_voice_v2', nextVoice);
      if (meta) localStorage.setItem('localmesh_tts_gender_v2', meta.gender);
    } catch {
      // ignore
    }
    if (currentlyActiveMsg) {
      unlockAudioGesture();
      void speakMessage(currentlyActiveMsg, false, {
        gender: nextGender,
        voice: nextVoice,
      });
    }
  };

  const handleChangeTtsLangMode = (nextMode: VoiceAccent) => {
    const currentlyActiveMsg = activeSpeechMsgRef.current;
    setTtsLangMode(nextMode);
    try {
      localStorage.setItem('localmesh_tts_lang_v1', nextMode);
    } catch {
      // ignore
    }
    if (currentlyActiveMsg) {
      unlockAudioGesture();
      const targetMsg = currentlyActiveMsg.id.startsWith('preview-')
        ? {
            ...currentlyActiveMsg,
            id: `preview-${ttsGender}-${nextMode}`,
            content:
              VOICE_ACCENTS.find((a) => a.id === nextMode)?.sampleText || VOICE_ACCENTS[0].sampleText,
          }
        : currentlyActiveMsg;
      void speakMessage(targetMsg, false, { accent: nextMode });
    }
  };

  const handleChangeTtsEngine = (nextEngine: 'auto' | 'fast') => {
    setTtsEngine(nextEngine);
    try {
      localStorage.setItem('localmesh_tts_engine_v1', nextEngine);
    } catch {
      // ignore
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distanceFromBottom < 120;
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isStreaming || isRecording || isTranscribing) return;
    const trimmed = draft.trim();
    if (!trimmed && attachments.length === 0) return;
    unlockAudioGesture();
    stopSpeaking();
    stickToBottomRef.current = true;
    onSendMessage(trimmed || 'Describe this image.', attachments);
    setDraft('');
    setAttachments([]);
    setInlineError(null);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setInlineError(null);

    for (const file of files.slice(0, 3 - attachments.length)) {
      if (!file.type.startsWith('image/')) {
        setInlineError('Only image attachments are supported right now.');
        continue;
      }
      if (file.size > 6 * 1024 * 1024) {
        setInlineError('Images must be under 6 MB.');
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        const dataBase64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
        if (!dataBase64) return;
        setAttachments((prev) =>
          [
            ...prev,
            {
              id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              mimeType: file.type,
              dataBase64,
              previewUrl: result,
            },
          ].slice(0, 3)
        );
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  // Fast live voice recognition (browser SpeechRecognition primary with MediaRecorder + Gemini fallback)
  const getRecognitionLang = (): string => {
    if (languageCode && languageCode !== 'auto' && languageCode !== 'tri') {
      return currentLang.speechCode;
    }
    if (ttsLangMode === 'as-IN') return 'as-IN';
    if (ttsLangMode === 'hi-IN') return 'hi-IN';
    return 'en-IN';
  };

  const startMediaRecorderRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setInlineError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      mediaChunksRef.current = [];
      recordCanceledRef.current = false;

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || '';
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) mediaChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        if (recordTimerRef.current) clearInterval(recordTimerRef.current);
        recordStreamRef.current?.getTracks().forEach((t) => t.stop());
        recordStreamRef.current = null;
        setIsRecording(false);
        setRecordingSec(0);
        setLiveTranscript('');

        if (recordCanceledRef.current) return;
        const blobType = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(mediaChunksRef.current, { type: blobType });
        if (blob.size < 200) return;

        setIsTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => {
              const s = typeof r.result === 'string' ? r.result : '';
              const i = s.indexOf(',');
              resolve(i >= 0 ? s.slice(i + 1) : '');
            };
            r.onerror = () => reject(new Error('Failed to read audio clip.'));
            r.readAsDataURL(blob);
          });

          const text = await transcribeVoiceAudio({
            audioBase64: base64,
            mimeType: blobType,
            languageName: currentLang.name,
            replyScript,
          });
          if (text) {
            setDraft((prev) => (prev ? `${prev} ${text}` : text));
            textareaRef.current?.focus();
          } else {
            setInlineError('No speech detected. Try speaking clearly and closer to the mic.');
          }
        } catch (err) {
          setInlineError(err instanceof Error ? err.message : 'Voice transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setRecordingSec(0);
      setLiveTranscript('');
      recordTimerRef.current = setInterval(() => setRecordingSec((s) => s + 1), 1000);
    } catch {
      setInlineError('Microphone permission denied. Allow microphone access in your browser settings.');
    }
  };

  const handleStartRecording = async () => {
    setInlineError(null);
    stopSpeaking();

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    // Use real-time SpeechRecognition first so text appears instantly while speaking
    if (SpeechRec) {
      try {
        const rec = new SpeechRec() as {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          onresult: ((e: {
            resultIndex?: number;
            results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }>;
          }) => void) | null;
          onerror: ((e: { error?: string }) => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop?: () => void;
          abort?: () => void;
        };

        recordCanceledRef.current = false;
        speechBaseDraftRef.current = draft.trim();
        speechFinalTextRef.current = '';
        speechGotResultRef.current = false;
        speechFallbackTriggeredRef.current = false;
        speechRecRef.current = rec;

        rec.lang = getRecognitionLang();
        rec.continuous = true;
        rec.interimResults = true;

        rec.onresult = (evt) => {
          speechGotResultRef.current = true;
          let finals = '';
          let interim = '';
          for (let i = 0; i < evt.results.length; i += 1) {
            const res = evt.results[i];
            const piece = res?.[0]?.transcript || '';
            if (!piece) continue;
            if (res.isFinal) finals += `${piece} `;
            else interim += piece;
          }
          const combined = `${finals}${interim}`.replace(/\s+/g, ' ').trim();
          speechFinalTextRef.current = finals.replace(/\s+/g, ' ').trim() || combined;
          setLiveTranscript(combined);
        };

        rec.onerror = (evt) => {
          const code = evt?.error || '';
          if (code === 'aborted') return;
          if (code === 'not-allowed') {
            if (recordTimerRef.current) clearInterval(recordTimerRef.current);
            speechRecRef.current = null;
            setIsRecording(false);
            setRecordingSec(0);
            setLiveTranscript('');
            setInlineError('Microphone permission denied. Allow microphone access in your browser settings.');
            return;
          }
          // Fall back smoothly to MediaRecorder + Gemini transcribe for unsupported languages/network errors
          if (
            !speechGotResultRef.current &&
            !recordCanceledRef.current &&
            (code === 'language-not-supported' ||
              code === 'service-not-allowed' ||
              code === 'network' ||
              code === 'audio-capture')
          ) {
            speechFallbackTriggeredRef.current = true;
            if (recordTimerRef.current) clearInterval(recordTimerRef.current);
            try {
              rec.abort?.();
            } catch {
              // ignore
            }
            speechRecRef.current = null;
            setIsRecording(false);
            setRecordingSec(0);
            setLiveTranscript('');
            void startMediaRecorderRecording();
            return;
          }
          if (code !== 'no-speech') {
            setInlineError('Could not capture speech. Check microphone permission.');
          }
        };

        rec.onend = () => {
          if (recordTimerRef.current) clearInterval(recordTimerRef.current);
          if (speechFallbackTriggeredRef.current) return;
          const captured = speechFinalTextRef.current.trim();
          speechRecRef.current = null;
          setIsRecording(false);
          setRecordingSec(0);
          setLiveTranscript('');
          if (!recordCanceledRef.current && captured) {
            const base = speechBaseDraftRef.current;
            setDraft(base ? `${base} ${captured}` : captured);
            textareaRef.current?.focus();
          }
        };

        rec.start();
        setIsRecording(true);
        setRecordingSec(0);
        setLiveTranscript('');
        recordTimerRef.current = setInterval(() => setRecordingSec((s) => s + 1), 1000);
        return;
      } catch {
        // Fall through to MediaRecorder
      }
    }

    await startMediaRecorderRecording();
  };

  const handleStopRecording = (cancel = false) => {
    recordCanceledRef.current = cancel;
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else if (speechRecRef.current) {
      const rec = speechRecRef.current;
      const captured = (liveTranscript || speechFinalTextRef.current).trim();
      speechRecRef.current = null;
      // Prevent async onend from rewriting draft after manual Done/Cancel
      recordCanceledRef.current = true;
      try {
        if (cancel) rec.abort?.();
        else rec.stop?.();
      } catch {
        // ignore
      }
      setIsRecording(false);
      setRecordingSec(0);
      setLiveTranscript('');
      if (!cancel && captured) {
        const base = speechBaseDraftRef.current;
        setDraft(base ? `${base} ${captured}` : captured);
        textareaRef.current?.focus();
      }
    } else {
      setIsRecording(false);
      setRecordingSec(0);
      setLiveTranscript('');
    }
  };

  // Text-to-speech playback (in-memory cache, instant device voice fallback & cooldown circuit-breaker)
  const stopSpeaking = (): boolean => {
    ttsSessionIdRef.current += 1;
    if (ttsTimeoutRef.current) {
      clearTimeout(ttsTimeoutRef.current);
      ttsTimeoutRef.current = null;
    }
    if (ttsSpeakDelayRef.current) {
      clearTimeout(ttsSpeakDelayRef.current);
      ttsSpeakDelayRef.current = null;
    }
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    let wasBrowserSpeaking = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        wasBrowserSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    activeSpeechMsgRef.current = null;
    setSpeakingMsgId(null);
    setSpeakingLangLabel('');
    setLoadingTtsId(null);
    setPendingPlayMsg(null);
    return wasBrowserSpeaking;
  };

  const getSpokenLangLabel = (
    code: string,
    text: string,
    genderOverride?: VoiceGender,
    accentOverride?: VoiceAccent
  ): string => {
    const activeGender = genderOverride ?? ttsGender;
    const activeAccent = accentOverride ?? ttsLangMode;
    const genderLabel = activeGender === 'male' ? 'Male' : 'Female';
    if (activeAccent === 'as-IN') return `${genderLabel} · Assamese accent`;
    if (activeAccent === 'hi-IN') return `${genderLabel} · Hindi accent`;
    if (activeAccent === 'en-IN') return `${genderLabel} · English accent`;
    const hasAs = /[\u0980-\u09FF]/.test(text);
    const hasHi = /[\u0900-\u097F]/.test(text);
    const hasEn = /[A-Za-z]{3,}/.test(text);
    if ((hasAs && hasHi) || (hasAs && hasEn) || (hasHi && hasEn)) {
      return `${genderLabel} · AS · HI · EN`;
    }
    if (code === 'as-IN') return `${genderLabel} · Assamese accent`;
    if (code === 'hi-IN') return `${genderLabel} · Hindi accent`;
    if (code === 'en-IN') return `${genderLabel} · English accent`;
    return `${genderLabel} · ${getLanguageByCode(code).name.split(' ')[0]}`;
  };

  const resolveTtsLang = (text: string, accentOverride?: VoiceAccent): string => {
    const activeAccent = accentOverride ?? ttsLangMode;
    if (activeAccent !== 'auto') return activeAccent;
    const fallback = languageCode === 'auto' || languageCode === 'tri' ? 'en-IN' : currentLang.ttsCode;
    return detectTtsLanguageCode(text, fallback);
  };

  const pickBrowserVoice = (
    ttsLang: string,
    gender: VoiceGender,
    text: string
  ): { voice?: SpeechSynthesisVoice; matchedGender: boolean } => {
    const voices =
      browserVoicesRef.current.length > 0
        ? browserVoicesRef.current
        : window.speechSynthesis.getVoices();
    if (voices.length > 0 && browserVoicesRef.current.length === 0) {
      browserVoicesRef.current = voices;
    }
    if (!voices.length) return { matchedGender: false };

    const noveltyRe =
      /\b(fred|albert|boing|bubbles|bad news|good news|deranged|hysterical|organ|trinoids|whisper|zarvox|bells|cellos|pipe organ|jester|superstar|wobble|bahh|gordon|reed|rocko|sandy|shelley|grandpa|grandma|eddy|flo|compact|espeak)\b/i;
    const naturalQualityRe = /\b(natural|neural|online|enhanced|premium|google|microsoft|siri)\b/i;
    const femaleRe =
      /female|woman|heera|kalpana|veena|lekha|priya|aditi|neerja|swara|tanya|ananya|isha|kavya|shruti|anushka|kaveri|samantha|karen|moira|tessa|zira|aria|jenny|sonia|natasha|susan|victoria|kathy|emma|olivia|ava|maya|google हिन्दी|google বাংলা/i;
    const maleRe =
      /male|man|rishi|prabhat|madhur|arjun|ravi|hemant|daniel|oliver|george|james|matthew|andrew|christopher|ryan|guy|david|aaron|thomas|jacob|william|mark/i;
    const genderRe = gender === 'male' ? maleRe : femaleRe;
    const oppositeRe = gender === 'male' ? femaleRe : maleRe;
    const isIndicScript = /[\u0900-\u0DFF\u0600-\u06FF]/.test(text);
    const targetPrefix = ttsLang.slice(0, 2).toLowerCase();

    const cleanVoices = voices.filter((v) => !noveltyRe.test(v.name));
    const candidateVoices = cleanVoices.length > 0 ? cleanVoices : voices;
    const sortByQuality = (list: SpeechSynthesisVoice[]) =>
      [...list].sort((a, b) => {
        const qa =
          (naturalQualityRe.test(a.name) ? 2 : 0) +
          (/[-_]in$/i.test(a.lang) || /india/i.test(a.name) ? 1 : 0);
        const qb =
          (naturalQualityRe.test(b.name) ? 2 : 0) +
          (/[-_]in$/i.test(b.lang) || /india/i.test(b.name) ? 1 : 0);
        return qb - qa;
      });

    const fallbacks =
      targetPrefix === 'as'
        ? isIndicScript
          ? ['as', 'bn', 'hi', 'en']
          : ['as', 'bn', 'en', 'hi']
        : targetPrefix === 'hi'
        ? ['hi', 'en']
        : ['en', 'hi'];

    // First pass: prefer a high-quality voice matching both language fallback and requested gender
    for (const prefix of fallbacks) {
      if (isIndicScript && prefix === 'en') break;
      const pool = sortByQuality(candidateVoices.filter((v) => v.lang.toLowerCase().startsWith(prefix)));
      if (!pool.length) continue;
      const indianGender = pool.find(
        (v) => genderRe.test(v.name) && (/[-_]in$/i.test(v.lang) || /india/i.test(v.name))
      );
      if (indianGender) return { voice: indianGender, matchedGender: true };
      const anyGender = pool.find((v) => genderRe.test(v.name));
      if (anyGender) return { voice: anyGender, matchedGender: true };
    }

    // Second pass (Latin/Romanized text only): allow any pleasant English voice matching requested gender
    if (!isIndicScript) {
      const enPool = sortByQuality(candidateVoices.filter((v) => v.lang.toLowerCase().startsWith('en')));
      const anyEnGender = enPool.find((v) => genderRe.test(v.name));
      if (anyEnGender) return { voice: anyEnGender, matchedGender: true };
    }

    // Third pass: pick the best natural language-capable voice (preferring neutral over opposite gender)
    for (const prefix of fallbacks) {
      const pool = sortByQuality(candidateVoices.filter((v) => v.lang.toLowerCase().startsWith(prefix)));
      if (!pool.length) continue;
      const neutral = pool.find((v) => !oppositeRe.test(v.name));
      if (neutral) return { voice: neutral, matchedGender: false };
      return { voice: pool[0], matchedGender: false };
    }

    const fallbackAny = sortByQuality(candidateVoices.filter((v) => genderRe.test(v.name)))[0];
    if (fallbackAny) return { voice: fallbackAny, matchedGender: true };
    return { voice: sortByQuality(candidateVoices)[0], matchedGender: false };
  };

  const speakWithBrowserFallback = (
    msg: ChatMessage,
    ttsLang: string,
    sessionId: number,
    genderOverride?: VoiceGender,
    accentOverride?: VoiceAccent,
    delayMs = 0,
    fromAutoSpeak = false
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setInlineError('Speech playback is unavailable on this device.');
      return;
    }
    const clean = cleanTextForSpeech(msg.content);
    if (!clean) return;

    const activeGender = genderOverride ?? ttsGender;
    const label = getSpokenLangLabel(ttsLang, clean, activeGender, accentOverride);
    activeSpeechMsgRef.current = msg;
    setSpeakingLangLabel(label);
    setSpeakingMsgId(msg.id);

    const startUtterance = () => {
      if (ttsSessionIdRef.current !== sessionId) return;
      try {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = ttsLang;
        const { voice: match, matchedGender } = pickBrowserVoice(ttsLang, activeGender, clean);
        if (match) {
          utter.voice = match;
          // Use the selected voice's exact locale for Indic voices so pronunciation stays clear
          if (/^(as|bn|hi)/i.test(match.lang) && !/^(as|bn|hi)/i.test(utter.lang)) {
            utter.lang = match.lang;
          }
        }
        // Smooth, natural pitch & rate tuning (avoids harsh robotic pitch-shifting)
        if (matchedGender) {
          utter.pitch = activeGender === 'male' ? 0.95 : 1.02;
          utter.rate = activeGender === 'male' ? (ttsLang === 'as-IN' ? 0.94 : 0.97) : ttsLang === 'as-IN' ? 0.95 : 0.98;
        } else {
          utter.pitch = activeGender === 'male' ? 0.86 : 1.08;
          utter.rate = activeGender === 'male' ? (ttsLang === 'as-IN' ? 0.93 : 0.95) : ttsLang === 'as-IN' ? 0.95 : 0.98;
        }
        utter.onend = () => {
          if (ttsSessionIdRef.current !== sessionId) return;
          activeSpeechMsgRef.current = null;
          setSpeakingMsgId(null);
          setSpeakingLangLabel('');
        };
        utter.onerror = (evt) => {
          if (ttsSessionIdRef.current !== sessionId) return;
          const errCode = (evt as { error?: string })?.error || '';
          activeSpeechMsgRef.current = null;
          setSpeakingMsgId(null);
          setSpeakingLangLabel('');
          if (errCode === 'not-allowed' && fromAutoSpeak) {
            setPendingPlayMsg(msg);
            return;
          }
          if (errCode && errCode !== 'canceled' && errCode !== 'interrupted') {
            setInlineError('Could not play voice on this device. Try toggling Instant device voice.');
          }
        };
        // Resume in case Android/Chrome left speechSynthesis paused
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utter);
      } catch {
        if (ttsSessionIdRef.current !== sessionId) return;
        activeSpeechMsgRef.current = null;
        setSpeakingMsgId(null);
        setSpeakingLangLabel('');
        setInlineError('Could not switch voice playback on this device.');
      }
    };

    if (delayMs > 0) {
      ttsSpeakDelayRef.current = setTimeout(() => {
        ttsSpeakDelayRef.current = null;
        startUtterance();
      }, delayMs);
    } else {
      startUtterance();
    }
  };

  const playBase64Audio = async (
    msg: ChatMessage,
    audioBase64: string,
    mimeType: string,
    controller: AbortController,
    fromAutoSpeak: boolean,
    sessionId: number
  ) => {
    const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
    audioElRef.current = audio;
    activeSpeechMsgRef.current = msg;
    audio.onended = () => {
      if (ttsSessionIdRef.current !== sessionId) return;
      activeSpeechMsgRef.current = null;
      setSpeakingMsgId(null);
      setSpeakingLangLabel('');
      audioElRef.current = null;
    };
    audio.onerror = () => {
      if (ttsSessionIdRef.current !== sessionId) return;
      activeSpeechMsgRef.current = null;
      setSpeakingMsgId(null);
      setSpeakingLangLabel('');
      audioElRef.current = null;
    };
    setLoadingTtsId(null);
    setSpeakingMsgId(msg.id);
    setPendingPlayMsg(null);
    try {
      await audio.play();
    } catch (playErr) {
      if (controller.signal.aborted || ttsSessionIdRef.current !== sessionId) return;
      const name = playErr instanceof Error ? playErr.name : '';
      if (name === 'NotAllowedError' && fromAutoSpeak) {
        activeSpeechMsgRef.current = null;
        setSpeakingMsgId(null);
        setPendingPlayMsg(msg);
        return;
      }
      throw playErr;
    }
  };

  const speakMessage = async (
    msg: ChatMessage,
    fromAutoSpeak = false,
    overrides?: { gender?: VoiceGender; voice?: string; accent?: VoiceAccent }
  ) => {
    const clean = cleanTextForSpeech(msg.content);
    if (!clean) return;

    const activeGender = overrides?.gender ?? ttsGender;
    const validGenderVoices = GEMINI_VOICES.filter((v) => v.gender === activeGender);
    const candidateVoice = overrides?.voice ?? ttsVoice;
    const activeVoice = validGenderVoices.some((v) => v.id === candidateVoice)
      ? candidateVoice
      : DEFAULT_VOICE_BY_GENDER[activeGender];
    const activeAccent = overrides?.accent ?? ttsLangMode;

    const wasBrowserSpeaking = stopSpeaking();
    const sessionId = ttsSessionIdRef.current;
    setInlineError(null);
    const ttsLang = resolveTtsLang(clean, activeAccent);
    const label = getSpokenLangLabel(ttsLang, clean, activeGender, activeAccent);
    activeSpeechMsgRef.current = msg;
    setSpeakingLangLabel(label);

    // Zero-latency path: user chose Fast mode OR Gemini TTS is currently in rate-limit cooldown
    if (ttsEngine === 'fast' || Date.now() < ttsCooldownUntilRef.current) {
      speakWithBrowserFallback(
        msg,
        ttsLang,
        sessionId,
        activeGender,
        activeAccent,
        wasBrowserSpeaking ? 60 : 0,
        fromAutoSpeak
      );
      return;
    }

    const cacheKey = `${activeGender}|${activeVoice}|${activeAccent}|${ttsLang}|${clean.slice(0, 2800)}`;
    const controller = new AbortController();
    ttsAbortRef.current = controller;

    // Instant replay from in-memory audio cache
    const cached = ttsCacheRef.current.get(cacheKey);
    if (cached) {
      try {
        await playBase64Audio(msg, cached.audioBase64, cached.mimeType, controller, fromAutoSpeak, sessionId);
        return;
      } catch {
        if (controller.signal.aborted || ttsSessionIdRef.current !== sessionId) return;
        speakWithBrowserFallback(msg, ttsLang, sessionId, activeGender, activeAccent, 0, fromAutoSpeak);
        return;
      } finally {
        if (ttsAbortRef.current === controller) ttsAbortRef.current = null;
      }
    }

    setLoadingTtsId(msg.id);
    let timedOut = false;
    ttsTimeoutRef.current = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 5500);

    try {
      const { audioBase64, mimeType } = await synthesizeSpeech({
        text: clean,
        language: ttsLang,
        voice: activeVoice,
        gender: activeGender,
        accent: activeAccent,
        signal: controller.signal,
      });
      if (ttsTimeoutRef.current) {
        clearTimeout(ttsTimeoutRef.current);
        ttsTimeoutRef.current = null;
      }
      if (controller.signal.aborted || ttsSessionIdRef.current !== sessionId) return;

      // Keep cache bounded to 20 phrases
      if (ttsCacheRef.current.size >= 20) {
        const oldestKey = ttsCacheRef.current.keys().next().value;
        if (oldestKey) ttsCacheRef.current.delete(oldestKey);
      }
      ttsCacheRef.current.set(cacheKey, { audioBase64, mimeType });

      await playBase64Audio(msg, audioBase64, mimeType, controller, fromAutoSpeak, sessionId);
    } catch (err) {
      if (ttsTimeoutRef.current) {
        clearTimeout(ttsTimeoutRef.current);
        ttsTimeoutRef.current = null;
      }
      if (ttsSessionIdRef.current !== sessionId) return;
      if (err instanceof TtsCooldownError) {
        ttsCooldownUntilRef.current = Date.now() + err.retryAfterMs;
      } else if (timedOut) {
        ttsCooldownUntilRef.current = Date.now() + 2 * 60 * 1000;
      } else if (controller.signal.aborted) {
        return;
      }
      setLoadingTtsId(null);
      speakWithBrowserFallback(
        msg,
        ttsLang,
        sessionId,
        activeGender,
        activeAccent,
        wasBrowserSpeaking ? 60 : 0,
        fromAutoSpeak
      );
    } finally {
      if (ttsTimeoutRef.current) {
        clearTimeout(ttsTimeoutRef.current);
        ttsTimeoutRef.current = null;
      }
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
      }
    }
  };

  const handleToggleSpeak = async (msg: ChatMessage) => {
    if (speakingMsgId === msg.id || loadingTtsId === msg.id) {
      stopSpeaking();
      return;
    }
    unlockAudioGesture();
    await speakMessage(msg, false);
  };

  // Stop speech when switching conversations
  const prevConvIdRef = useRef<string | null>(conversation?.id ?? null);
  useEffect(() => {
    const curId = conversation?.id ?? null;
    if (prevConvIdRef.current !== curId) {
      prevConvIdRef.current = curId;
      stopSpeaking();
    }
  }, [conversation?.id]);

  // Automatically speak every completed assistant answer like Google Gemini
  useEffect(() => {
    if (wasStreamingRef.current && !isStreaming && autoSpeak) {
      const last = messages[messages.length - 1];
      if (
        last &&
        last.role === 'assistant' &&
        !last.meta?.error &&
        last.content.trim() &&
        lastAutoSpokenMsgIdRef.current !== last.id
      ) {
        lastAutoSpokenMsgIdRef.current = last.id;
        void speakMessage(last, true);
      }
    }
    wasStreamingRef.current = isStreaming;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming, messages, autoSpeak]);

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const scriptLabel =
    replyScript === 'match'
      ? 'Match typing'
      : replyScript === 'native'
      ? 'Native script'
      : replyScript === 'roman'
      ? 'English letters'
      : 'English';

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Message scroll viewport */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto mesh-scroll px-4 sm:px-6 lg:px-10"
      >
        {messages.length === 0 ? (
          <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-center py-8 sm:py-14">
            <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E]/10 dark:bg-teal-400/12 text-[#0F766E] dark:text-teal-300">
              <svg viewBox="0 0 28 28" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path d="M7 20L14 7L21 20H7Z" strokeLinejoin="round" />
                <path d="M14 7V15.5" strokeLinecap="round" />
                <circle cx="14" cy="7" r="2.2" fill="currentColor" stroke="none" />
                <circle cx="7" cy="20" r="2" fill="currentColor" stroke="none" />
                <circle cx="21" cy="20" r="2" fill="currentColor" stroke="none" />
              </svg>
            </div>

            <h1
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Welcome back, {currentAccount.name}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
              Verified as{' '}
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {formatAccountRelation(currentAccount)}
              </span>{' '}
              on {currentAccount.deviceLabel}. Type or speak with Bitu in any Indian language—native
              script or English letters (Hinglish, Roman Assamese, Punjabi, and more).
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{currentLang.name}</span>
              <span aria-hidden="true">·</span>
              <span>{scriptLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{activeModel}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenModels}
                className="font-medium text-[#0F766E] dark:text-teal-400 hover:underline cursor-pointer"
              >
                Switch backend
              </button>
            </div>

            {onOpenCalendar && (
              <button
                type="button"
                onClick={onOpenCalendar}
                className="mt-2.5 inline-flex w-fit flex-wrap items-center gap-x-2 gap-y-0.5 text-left text-xs text-slate-600 dark:text-slate-300 hover:text-[#0F766E] dark:hover:text-teal-300 transition-colors cursor-pointer"
              >
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#0F766E] dark:text-teal-400" />
                <span className="tabular-nums">{dualNow.gregorian.shortFormatted}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span>{dualNow.assamese.shortFormatted}</span>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {dualNow.gregorian.time12Short} IST
                </span>
              </button>
            )}

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MULTILINGUAL_STARTERS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    unlockAudioGesture();
                    stopSpeaking();
                    stickToBottomRef.current = true;
                    onSendMessage(item.prompt, []);
                  }}
                  className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
                >
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#0F766E] dark:group-hover:text-teal-300 transition-colors">
                    {item.title}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                    {item.prompt}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6 py-6 sm:py-8">
            {messages.map((msg, idx) => {
              const isLast = idx === messages.length - 1;
              const isUser = msg.role === 'user';
              const isAssistantStreaming = !isUser && isLast && isStreaming;
              const msgDir = detectTextDirection(msg.content);

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[88%] sm:max-w-[78%] space-y-2">
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="flex flex-wrap justify-end gap-2">
                          {msg.attachments.map((att) =>
                            att.previewUrl ? (
                              <img
                                key={att.id}
                                src={att.previewUrl}
                                alt={att.name}
                                className="max-h-48 max-w-xs rounded-xl border border-slate-200 dark:border-slate-700 object-cover"
                              />
                            ) : (
                              <div
                                key={att.id}
                                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300"
                              >
                                {att.name}
                              </div>
                            )
                          )}
                        </div>
                      )}
                      <div
                        dir={msgDir}
                        className="rounded-2xl rounded-br-sm bg-slate-900 dark:bg-slate-200 px-4 py-3 text-[15px] leading-relaxed text-white dark:text-slate-900 whitespace-pre-wrap break-words"
                      >
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={msg.id} className="space-y-2" dir={msgDir}>
                  {msg.meta?.error ? (
                    <div className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3.5 text-sm text-red-800 dark:text-red-200">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1 break-words">{msg.content}</div>
                    </div>
                  ) : (
                    <MarkdownMessage content={msg.content || ''} streaming={isAssistantStreaming} />
                  )}

                  {!isAssistantStreaming && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1" dir="ltr">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {msg.meta?.source === 'memory_cache' ? (
                          <button
                            type="button"
                            onClick={onOpenMemory}
                            className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                            title="Answered instantaneously from your saved AI memory"
                          >
                            <Zap className="h-3 w-3 fill-current" />
                            Instant memory
                          </button>
                        ) : (
                          <span className="font-mono">{msg.meta?.model || activeModel}</span>
                        )}
                        {msg.meta?.elapsedMs ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatElapsed(msg.meta.elapsedMs)}</span>
                          </>
                        ) : null}
                        {msg.meta?.wordCount ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.meta.wordCount} words</span>
                          </>
                        ) : null}
                        {msg.meta?.tokensEval ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.meta.tokensEval} tokens</span>
                          </>
                        ) : null}
                        {msg.meta?.source !== 'memory_cache' &&
                        msg.meta?.memoryUsedCount &&
                        msg.meta.memoryUsedCount > 0 ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={onOpenMemory}
                              className="inline-flex items-center gap-1 text-[#0F766E] dark:text-teal-400 hover:underline cursor-pointer"
                            >
                              <Brain className="h-3 w-3" />
                              {msg.meta.memoryUsedCount} recalled
                            </button>
                          </>
                        ) : null}
                        {msg.meta?.learned ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-400 dark:text-slate-500">
                              Saved{msg.meta.learnedFactCount ? ` (+${msg.meta.learnedFactCount} fact)` : ''}
                            </span>
                          </>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1">
                        {!msg.meta?.error && msg.content.trim() && (
                          <button
                            type="button"
                            onClick={() => void handleToggleSpeak(msg)}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                          >
                            {loadingTtsId === msg.id ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Loading
                              </>
                            ) : speakingMsgId === msg.id ? (
                              <>
                                <VolumeX className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-400" />
                                Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-3.5 w-3.5" />
                                Listen
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg)}
                          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#0F766E] dark:text-teal-400" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                        {isLast && (
                          <button
                            type="button"
                            onClick={() => {
                              unlockAudioGesture();
                              stopSpeaking();
                              onRegenerate(msg.meta?.source === 'memory_cache');
                            }}
                            disabled={isStreaming}
                            title={msg.meta?.source === 'memory_cache' ? 'Bypass memory cache and ask live AI' : 'Regenerate answer'}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {msg.meta?.source === 'memory_cache' ? 'Ask live' : 'Retry'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Composer area */}
      <div className="shrink-0 border-t border-slate-200/70 dark:border-slate-800/80 bg-[#F7F8FA] dark:bg-[#0B0F13] px-3 sm:px-6 lg:px-10 py-3">
        <div className="mx-auto max-w-3xl">
          {/* Indian Language & Reply Script selector panel */}
          {showLangPanel && (
            <div className="mb-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Indian language &amp; voice settings
                </span>
                <button
                  type="button"
                  onClick={() => setShowLangPanel(false)}
                  aria-label="Close language settings"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Focus languages
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {FOCUS_LANGUAGE_CODES.map((code) => {
                    const active = languageCode === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => onUpdateLanguagePrefs(code, replyScript)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {code === 'auto'
                          ? 'Auto'
                          : code === 'tri'
                          ? 'All 3 (AS · HI · EN)'
                          : code === 'as-IN'
                          ? 'Assamese · অসমীয়া'
                          : code === 'hi-IN'
                          ? 'Hindi · हिन्दी'
                          : 'English'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    All Indian languages
                  </label>
                  <select
                    value={languageCode}
                    onChange={(e) => onUpdateLanguagePrefs(e.target.value, replyScript)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <optgroup label="Focus languages">
                      {INDIAN_LANGUAGES.filter((l) =>
                        (FOCUS_LANGUAGE_CODES as readonly string[]).includes(l.code)
                      ).map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.name} — {lang.nativeName}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Other Indian languages">
                      {INDIAN_LANGUAGES.filter(
                        (l) => !(FOCUS_LANGUAGE_CODES as readonly string[]).includes(l.code)
                      ).map((lang) => (
                        <option key={lang.code} value={lang.code}>
                          {lang.name} — {lang.nativeName}
                          {lang.romanLabel ? ` (${lang.romanLabel})` : ''}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    AI reply style
                  </label>
                  <select
                    value={replyScript}
                    onChange={(e) => onUpdateLanguagePrefs(languageCode, e.target.value as ReplyScriptMode)}
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {REPLY_SCRIPT_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Voice gender
                    </label>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 p-1 min-h-[40px]">
                      {(['female', 'male'] as VoiceGender[]).map((g) => {
                        const active = ttsGender === g;
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => handleChangeGender(g)}
                            className={`rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#0F766E] text-white shadow-xs'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                            }`}
                          >
                            {g === 'female' ? 'Female' : 'Male'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Voice accent
                    </label>
                    <select
                      value={ttsLangMode}
                      onChange={(e) => handleChangeTtsLangMode(e.target.value as VoiceAccent)}
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {VOICE_ACCENTS.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Tone:</span>
                    <select
                      value={ttsVoice}
                      onChange={(e) => handleChangeVoice(e.target.value)}
                      className="min-h-[30px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 text-[11px] text-slate-800 dark:text-slate-200"
                    >
                      {GEMINI_VOICES.filter((v) => v.gender === ttsGender).map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label} — {v.tone.replace(/\s*\((Female|Male)\)/, '')}
                        </option>
                      ))}
                    </select>
                    <select
                      value={ttsEngine}
                      onChange={(e) => handleChangeTtsEngine(e.target.value as 'auto' | 'fast')}
                      aria-label="Voice speed mode"
                      className="min-h-[30px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 text-[11px] text-slate-800 dark:text-slate-200"
                    >
                      <option value="auto">HD + fast fallback</option>
                      <option value="fast">Instant device voice</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      unlockAudioGesture();
                      const sample = VOICE_ACCENTS.find((a) => a.id === ttsLangMode)?.sampleText || VOICE_ACCENTS[0].sampleText;
                      const previewMsg: ChatMessage = {
                        id: `preview-${ttsGender}-${ttsLangMode}`,
                        role: 'assistant',
                        content: sample,
                        createdAt: new Date().toISOString(),
                      };
                      if (speakingMsgId === previewMsg.id || loadingTtsId === previewMsg.id) {
                        stopSpeaking();
                      } else {
                        void speakMessage(previewMsg, false, {
                          gender: ttsGender,
                          voice: ttsVoice,
                          accent: ttsLangMode,
                        });
                      }
                    }}
                    className="inline-flex min-h-[30px] items-center gap-1.5 rounded-md border border-[#0F766E]/30 dark:border-teal-500/30 bg-[#0F766E]/5 dark:bg-teal-500/10 px-2.5 text-[11px] font-medium text-[#0F766E] dark:text-teal-300 hover:bg-[#0F766E]/10 dark:hover:bg-teal-500/20 transition-colors cursor-pointer"
                  >
                    <Volume2 className="h-3 w-3" />
                    Preview {ttsGender === 'male' ? 'Male' : 'Female'} voice
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={handleToggleAutoSpeak}
                    className="h-3.5 w-3.5 accent-[#0F766E] rounded"
                  />
                  Speak every answer automatically (Assamese, Hindi &amp; English)
                </label>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {REPLY_SCRIPT_OPTIONS.find((o) => o.id === replyScript)?.description}. Saved to{' '}
                {currentAccount.name}’s profile so every family member keeps their own language.
              </p>
            </div>
          )}

          {/* Collapsible system prompt / reasoning controls */}
          {showPromptPanel && (
            <div className="mb-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131920] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Response style &amp; system prompt
                </span>
                <button
                  type="button"
                  onClick={() => setShowPromptPanel(false)}
                  aria-label="Close prompt settings"
                  className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SYSTEM_PROMPT_PRESETS.map((preset) => {
                  const active = effectiveSystemPrompt.trim() === preset.prompt.trim();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onUpdateSystemPrompt(preset.prompt)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>

              <textarea
                value={effectiveSystemPrompt}
                onChange={(e) => onUpdateSystemPrompt(e.target.value)}
                rows={2}
                placeholder="Instructions for how the model should reply..."
                className="w-full resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:border-[#0F766E] focus:outline-none"
              />

              {activeBackend.engine === 'gemini' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Reasoning depth
                  </span>
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
                    {(['minimal', 'low', 'medium', 'high'] as ThinkingLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onUpdateThinkingLevel(lvl)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                          thinkingLevel === lvl
                            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {conversation && currentAccount.relationshipType === 'family' && onToggleShare && (
                <label className="flex items-center gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(conversation.sharedWithFamily)}
                    onChange={(e) => onToggleShare(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#0F766E] rounded"
                  />
                  Share this conversation with verified family members
                </label>
              )}
            </div>
          )}

          {(loadingTtsId || speakingMsgId) && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#0F766E]/25 dark:border-teal-500/25 bg-[#0F766E]/5 dark:bg-teal-500/10 px-3.5 py-2 text-xs text-[#0F766E] dark:text-teal-300">
              <div className="flex items-center gap-2 min-w-0">
                {loadingTtsId ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                ) : (
                  <span className="inline-flex h-3.5 items-end gap-0.5 shrink-0" aria-hidden="true">
                    <span className="w-0.5 h-2 rounded-full bg-current animate-pulse" />
                    <span className="w-0.5 h-3.5 rounded-full bg-current animate-pulse" style={{ animationDelay: '150ms' }} />
                    <span className="w-0.5 h-2.5 rounded-full bg-current animate-pulse" style={{ animationDelay: '300ms' }} />
                  </span>
                )}
                <span className="truncate font-medium">
                  {loadingTtsId
                    ? `Preparing ${speakingLangLabel || 'voice'} response...`
                    : `Bitu is speaking (${speakingLangLabel || 'Auto'})`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => stopSpeaking()}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium hover:bg-[#0F766E]/10 dark:hover:bg-teal-400/15 shrink-0 cursor-pointer"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                Stop
              </button>
            </div>
          )}

          {pendingPlayMsg && !speakingMsgId && !loadingTtsId && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131920] px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200">
              <span>Voice ready for the latest answer.</span>
              <button
                type="button"
                onClick={() => void handleToggleSpeak(pendingPlayMsg)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#0D655E] shrink-0 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Play voice
              </button>
            </div>
          )}

          {inlineError && (
            <div className="mb-2 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{inlineError}</span>
            </div>
          )}

          {/* Instant Offline Emergency First Aid Alert Banner */}
          {(() => {
            const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
            const urgentSource = draft.trim().length >= 3 ? draft : lastUserMsg;
            const urgentProtocol = detectUrgentChatProtocol(urgentSource);
            if (!urgentProtocol || dismissedAidId === `${urgentProtocol.id}:${urgentSource.slice(0, 24)}`) {
              return null;
            }
            const aidKey = `${urgentProtocol.id}:${urgentSource.slice(0, 24)}`;
            return (
              <div className="mb-2 rounded-xl border border-red-300 dark:border-red-900/70 bg-red-50/95 dark:bg-red-950/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <ShieldAlert className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-red-900 dark:text-red-200">
                      Instant First Aid: {urgentProtocol.title}
                    </div>
                    <div className="text-[11px] text-red-800 dark:text-red-300 leading-snug">
                      {urgentProtocol.steps[0]}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`tel:${urgentProtocol.recommendedNumber}`}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-red-600 hover:bg-red-700 px-2.5 text-[11px] font-semibold text-white"
                  >
                    <Phone className="h-3 w-3" />
                    Call {urgentProtocol.recommendedNumber}
                  </a>
                  {onOpenEmergency && (
                    <button
                      type="button"
                      onClick={() => onOpenEmergency(urgentProtocol.id)}
                      className="inline-flex min-h-[30px] items-center rounded-lg border border-red-300 dark:border-red-800 bg-white dark:bg-[#131920] px-2.5 text-[11px] font-medium text-red-800 dark:text-red-200 hover:bg-red-100/60 cursor-pointer"
                    >
                      Open Aid
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDismissedAidId(aidKey)}
                    aria-label="Dismiss emergency card"
                    className="p-1 text-red-500 hover:text-red-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#131920] focus-within:border-[#0F766E] dark:focus-within:border-teal-500 transition-colors"
          >
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 px-3 pt-3">
                {attachments.map((att) => (
                  <div key={att.id} className="relative">
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      className="h-14 w-14 rounded-lg border border-slate-200 dark:border-slate-700 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((p) => p.id !== att.id))}
                      aria-label={`Remove ${att.name}`}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white hover:bg-red-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {isRecording ? (
              <div className="flex flex-col gap-1.5 px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-sm text-slate-900 dark:text-slate-100 min-w-0">
                    <Mic className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 animate-pulse" />
                    <span className="font-medium truncate">
                      Listening ({languageCode === 'auto' || languageCode === 'tri' ? getLanguageByCode(getRecognitionLang()).name.split(' ')[0] : currentLang.name.split(' ')[0]})
                    </span>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {formatTimer(recordingSec)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStopRecording(true)}
                      className="min-h-[36px] rounded-lg px-3 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStopRecording(false)}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] px-3 text-xs font-medium text-white cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Done
                    </button>
                  </div>
                </div>
                {liveTranscript && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/70 rounded-lg px-2.5 py-1.5 truncate">
                    {liveTranscript}
                  </div>
                )}
              </div>
            ) : isTranscribing ? (
              <div className="flex items-center gap-2.5 px-4 py-3.5 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-[#0F766E] dark:text-teal-400" />
                <span>Transcribing voice in {currentLang.name}...</span>
              </div>
            ) : (
              <div className="flex items-end gap-1 p-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={attachments.length >= 3 || isStreaming}
                  aria-label="Attach image"
                  title="Attach image"
                  className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowLangPanel((v) => !v);
                    setShowPromptPanel(false);
                  }}
                  aria-label="Indian language settings"
                  title={`Language: ${currentLang.name} (${scriptLabel})`}
                  className={`inline-flex h-10 w-10 sm:h-9 sm:w-auto sm:px-2.5 shrink-0 items-center justify-center gap-1 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    showLangPanel
                      ? 'bg-[#0F766E]/10 dark:bg-teal-400/15 text-[#0F766E] dark:text-teal-300'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Globe className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline whitespace-nowrap">
                    {languageCode === 'auto'
                      ? 'Auto'
                      : languageCode === 'tri'
                      ? 'AS·HI·EN'
                      : currentLang.name.split(' ')[0]}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPromptPanel((v) => !v);
                    setShowLangPanel(false);
                  }}
                  aria-label="Response style and system prompt"
                  title="Response style"
                  className={`inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    showPromptPanel
                      ? 'bg-[#0F766E]/10 dark:bg-teal-400/15 text-[#0F766E] dark:text-teal-300'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>

                <textarea
                  ref={textareaRef}
                  value={draft}
                  dir={inputDir}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  placeholder={
                    languageCode === 'auto'
                      ? 'Message Bitu in English, Hinglish, Assamese, or Hindi...'
                      : `Message Bitu in ${currentLang.name}${
                          currentLang.romanLabel ? ` / ${currentLang.romanLabel}` : ''
                        }...`
                  }
                  className="max-h-44 min-h-[40px] sm:min-h-[36px] flex-1 resize-none bg-transparent py-2 px-1 text-[15px] leading-snug text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none mesh-scroll"
                />

                <button
                  type="button"
                  onClick={handleToggleAutoSpeak}
                  aria-label={autoSpeak ? 'Mute automatic voice answers' : 'Speak every answer automatically'}
                  title={
                    autoSpeak
                      ? `Auto-speak ON (${ttsVoice}) — tap to mute`
                      : 'Auto-speak OFF — tap to speak every answer'
                  }
                  className={`inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    autoSpeak
                      ? 'bg-[#0F766E]/10 dark:bg-teal-400/15 text-[#0F766E] dark:text-teal-300 hover:bg-[#0F766E]/15 dark:hover:bg-teal-400/20'
                      : 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => void handleStartRecording()}
                  disabled={isStreaming}
                  aria-label="Speak message"
                  title={`Voice input (${currentLang.name})`}
                  className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0F766E] dark:hover:text-teal-300 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Mic className="h-4 w-4" />
                </button>

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={onStopStreaming}
                    aria-label="Stop generating"
                    title="Stop"
                    className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!draft.trim() && attachments.length === 0}
                    aria-label="Send message"
                    title="Send"
                    className="inline-flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-white hover:bg-[#0D655E] disabled:opacity-35 disabled:hover:bg-[#0F766E] transition-colors cursor-pointer"
                  >
                    <ArrowUp className="h-4.5 w-4.5" />
                  </button>
                )}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
