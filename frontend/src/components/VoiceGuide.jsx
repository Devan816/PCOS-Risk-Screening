import React, { useState, useEffect, useRef } from 'react';
import {
  Volume2,
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
  RotateCcw,
  Globe,
  HelpCircle,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import { languages, useLanguage } from '../i18n/LanguageContext';

export default function VoiceGuide({
  currentText = '',
  currentTitle = '',
  options = [],
  onVoiceSelect = null,
  onNavigate = null,
  embedded = false,
}) {
  const { language, setLanguage, locale, t } = useLanguage();

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(
    () => localStorage.getItem('pcosense_mic_consented') === 'true'
  );
  const [lastSpokenText, setLastSpokenText] = useState('');
  const [recognizedText, setRecognizedText] = useState('');
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [speechRecSupported, setSpeechRecSupported] = useState(true);
  const [isExpanded, setIsExpanded] = useState(true);
  const [availableVoices, setAvailableVoices] = useState([]);

  const recognitionRef = useRef(null);
  const synthRef = useRef(typeof window !== 'undefined' ? window.speechSynthesis : null);

  // Load browser voices
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setVoiceSupported('speechSynthesis' in window);
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSpeechRecSupported(Boolean(SpeechRec));

    const updateVoices = () => {
      if (window.speechSynthesis) {
        setAvailableVoices(window.speechSynthesis.getVoices());
      }
    };
    updateVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (synthRef.current) synthRef.current.cancel();
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  // Best voice selection matching current locale
  const getSelectedVoice = () => {
    if (!availableVoices.length) return null;
    const langCode = locale.split('-')[0].toLowerCase();
    // 1. Exact match (e.g. kn-IN, hi-IN)
    let match = availableVoices.find((v) => v.lang.toLowerCase() === locale.toLowerCase());
    // 2. Prefix match (e.g. kn, hi, en)
    if (!match) {
      match = availableVoices.find((v) => v.lang.toLowerCase().startsWith(langCode));
    }
    // 3. Indian English or default
    if (!match && language === 'en') {
      match = availableVoices.find((v) => v.lang.toLowerCase().includes('in'));
    }
    return match || null;
  };

  // Text-To-Speech: Speak text
  const speakText = (textToSpeak) => {
    if (!synthRef.current || !textToSpeak) return;
    synthRef.current.cancel();
    setIsPaused(false);

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = locale;
    const voice = getSelectedVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95; // Slightly slower, clear conversational pace
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      setLastSpokenText(textToSpeak);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utterance.onerror = (e) => {
      console.warn('TTS error:', e);
      setIsSpeaking(false);
      setIsPaused(false);
    };

    synthRef.current.speak(utterance);
  };

  // Read current section and options
  const handleReadAloud = () => {
    let fullScript = '';
    if (currentTitle) fullScript += `${currentTitle}. `;
    if (currentText) fullScript += `${currentText}. `;
    if (options && options.length > 0) {
      const optionPhrases = options.map((opt, idx) => `Option ${idx + 1}: ${opt.label || opt}`).join('. ');
      fullScript += ` Available choices are: ${optionPhrases}.`;
    }
    if (!fullScript) {
      fullScript = t('voice.welcome');
    }
    speakText(fullScript);
  };

  // Pause / Resume / Stop
  const handlePause = () => {
    if (synthRef.current && isSpeaking && !isPaused) {
      synthRef.current.pause();
      setIsPaused(true);
    }
  };

  const handleResume = () => {
    if (synthRef.current && isPaused) {
      synthRef.current.resume();
      setIsPaused(false);
    }
  };

  const handleStop = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
    }
  };

  const handleRepeat = () => {
    if (lastSpokenText) {
      speakText(lastSpokenText);
    } else {
      handleReadAloud();
    }
  };

  // Speech-To-Text: Start listening
  const handleMicClick = () => {
    if (!speechRecSupported) return;

    if (!permissionGranted) {
      setShowPermissionModal(true);
      return;
    }

    startListening();
  };

  const startListening = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    // Stop TTS if speaking so mic doesn't hear TTS
    if (synthRef.current) synthRef.current.cancel();

    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } catch (e) {}

    const recognition = new SpeechRec();
    recognitionRef.current = recognition;
    recognition.lang = locale;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => {
      setIsListening(true);
      setRecognizedText('');
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim().toLowerCase();
      setRecognizedText(transcript);
      processVoiceCommand(transcript);
    };

    recognition.onerror = (event) => {
      console.warn('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  // Process spoken voice commands in English, Kannada, Hindi, etc.
  const processVoiceCommand = (command) => {
    const cleanCmd = command.toLowerCase().trim();

    // 1. Navigation commands: NEXT
    const nextKeywords = ['next', 'continue', 'forward', 'ಮುಂದೆ', 'ಮುಂದಿನ', 'आगे', 'அடுத்து', 'తరువాత', 'അടുത്തത്'];
    if (nextKeywords.some((kw) => cleanCmd.includes(kw))) {
      speakText(t('voice.nextInstruction'));
      if (onNavigate) onNavigate('next');
      return;
    }

    // 2. Navigation commands: BACK
    const backKeywords = ['back', 'previous', 'ಹಿಂದೆ', 'ಹಿಂದಿನ', 'पीछे', 'பின்னால்', 'వెనుకకు', 'പുറകോട്ട്'];
    if (backKeywords.some((kw) => cleanCmd.includes(kw))) {
      speakText(t('voice.backInstruction'));
      if (onNavigate) onNavigate('back');
      return;
    }

    // 3. Repeat command
    const repeatKeywords = ['repeat', 'again', 'ಪುನರಾವರ್ತಿಸಿ', 'ಮತ್ತೊಮ್ಮೆ', 'दोहराएं', 'மீண்டும்', 'మళ్ళీ', 'വീണ്ടും'];
    if (repeatKeywords.some((kw) => cleanCmd.includes(kw))) {
      handleRepeat();
      return;
    }

    // 4. Option matching
    if (options && options.length > 0 && onVoiceSelect) {
      for (const opt of options) {
        const val = typeof opt === 'string' ? opt : opt.value || opt.label;
        const label = (typeof opt === 'string' ? opt : opt.label || '').toLowerCase();
        if (cleanCmd.includes(label) || cleanCmd.includes(val.toLowerCase())) {
          onVoiceSelect(val);
          speakText(`${t('voice.selectedOption')}: ${label}. ${t('voice.nextInstruction')}`);
          return;
        }
      }
    }

    // If recognized but no direct match, inform user
    speakText(`I heard "${cleanCmd}". Please say Next, Back, or select a choice.`);
  };

  const confirmMicConsent = () => {
    localStorage.setItem('pcosense_mic_consented', 'true');
    setPermissionGranted(true);
    setShowPermissionModal(false);
    startListening();
  };

  return (
    <div
      className={`transition-all duration-300 ${
        embedded
          ? 'w-full rounded-3xl border border-purple-200/80 bg-gradient-to-r from-purple-50/70 via-white to-rose-50/50 p-4 sm:p-5 shadow-xs'
          : 'fixed bottom-4 right-4 z-40 max-w-sm rounded-3xl border border-purple-200 bg-white/95 backdrop-blur-md p-4 shadow-xl'
      }`}
      aria-label="PCOSense Voice Guide Assistant"
    >
      {/* Top Bar / Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-purple-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-rose-500 text-white flex items-center justify-center shadow-xs">
            <Volume2 className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-1.5">
              <span>{t('voice.title')}</span>
              <span className="text-[10px] px-2 py-0.2 rounded-full bg-purple-100 text-purple-700 font-bold">
                6 Languages
              </span>
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              {languages.find((l) => l.short === language)?.native || 'English'} Voice Mode
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          {/* Language selector in voice guide */}
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              speakText(`Language changed to ${languages.find((l) => l.short === e.target.value)?.label}`);
            }}
            className="text-xs font-semibold rounded-xl border border-purple-200 bg-white px-2 py-1 text-slate-700 hover:border-purple-400 focus:outline-none"
            aria-label="Change voice language"
          >
            {languages.map((l) => (
              <option key={l.short} value={l.short}>
                {l.native} ({l.short.toUpperCase()})
              </option>
            ))}
          </select>

          {!embedded && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              aria-label={isExpanded ? 'Collapse voice guide' : 'Expand voice guide'}
            >
              {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Main Body */}
      {(isExpanded || embedded) && (
        <div className="pt-3 space-y-3">
          {/* Active Status & Spoken Feedback */}
          <div className="rounded-2xl bg-purple-50/60 p-3 text-xs text-slate-700 space-y-1.5 border border-purple-100">
            <div className="flex items-center justify-between text-[11px] font-semibold text-purple-800">
              <span className="flex items-center space-x-1.5">
                {isSpeaking ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-purple-600 animate-ping"></span>
                    <span>Reading Aloud...</span>
                  </>
                ) : isListening ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                    <span className="text-rose-700">{t('voice.listening')}</span>
                  </>
                ) : (
                  <span>Ready to read or listen</span>
                )}
              </span>
              <span className="text-[10px] text-slate-500 font-normal">
                {locale}
              </span>
            </div>

            {recognizedText && (
              <p className="text-[11px] font-medium text-slate-800 bg-white rounded-lg p-1.5 border border-purple-100">
                🎙️ Recognized: <span className="font-bold text-purple-700">"{recognizedText}"</span>
              </p>
            )}
          </div>

          {/* Action Buttons Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Large Read Aloud Button */}
            <button
              type="button"
              onClick={handleReadAloud}
              className="flex-1 inline-flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 active:scale-95 transition-all shadow-xs"
              aria-label={t('voice.speak')}
            >
              <Volume2 className="w-4 h-4" />
              <span>{t('voice.speak')}</span>
            </button>

            {/* 2. Large Speak / Microphone Button */}
            {speechRecSupported ? (
              <button
                type="button"
                onClick={handleMicClick}
                className={`inline-flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 ${
                  isListening
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                }`}
                aria-label={isListening ? 'Stop listening' : 'Start microphone input'}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isListening ? 'Listening' : t('voice.listen')}</span>
              </button>
            ) : (
              <span className="text-[10px] text-slate-400 self-center px-1">
                Mic unsupported
              </span>
            )}

            {/* 3. Pause / Resume */}
            {isSpeaking && !isPaused && (
              <button
                type="button"
                onClick={handlePause}
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-200"
                aria-label={t('voice.pause')}
                title={t('voice.pause')}
              >
                <Pause className="w-4 h-4" />
              </button>
            )}

            {isPaused && (
              <button
                type="button"
                onClick={handleResume}
                className="p-2 text-purple-700 bg-purple-100 hover:bg-purple-200 rounded-xl"
                aria-label={t('voice.resume')}
                title={t('voice.resume')}
              >
                <Play className="w-4 h-4" />
              </button>
            )}

            {/* 4. Stop */}
            {isSpeaking && (
              <button
                type="button"
                onClick={handleStop}
                className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl border border-rose-200"
                aria-label={t('voice.stop')}
                title={t('voice.stop')}
              >
                <Square className="w-4 h-4" />
              </button>
            )}

            {/* 5. Repeat */}
            <button
              type="button"
              onClick={handleRepeat}
              className="p-2 text-slate-600 hover:bg-purple-50 hover:text-purple-700 rounded-xl border border-slate-200"
              aria-label={t('voice.repeat')}
              title={t('voice.repeat')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Helpful Tips for Non-technical / Low-literacy Users */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
            <span className="flex items-center space-x-1">
              <Sparkles className="w-3 h-3 text-purple-600" />
              <span>Tip: Speak your answer, or say "Next" to advance.</span>
            </span>
          </div>
        </div>
      )}

      {/* Microphone Permission & Privacy Disclosure Modal */}
      {showPermissionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-purple-100 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Mic className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h4 className="text-lg font-extrabold text-slate-900">
                {t('voice.micPermissionTitle')}
              </h4>
              <p className="text-xs text-slate-500">
                Privacy-First Voice Navigation
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-600 space-y-2 border border-slate-100">
              <p className="flex items-start space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>No Recording Stored:</strong> Your microphone is activated only when you click the button to speak your answer. Raw audio is never recorded, uploaded, or stored on any server.
                </span>
              </p>
              <p className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Manual Input Available:</strong> Voice is completely optional. You can tap or type answers at any time.
                </span>
              </p>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPermissionModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmMicConsent}
                className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-xs font-bold text-white shadow-xs"
              >
                Allow & Start
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
