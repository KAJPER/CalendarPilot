import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Square } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface VoiceInputProps {
  onVoiceMessage: (transcript: string, confidence: number, alternatives?: string[]) => void;
  disabled?: boolean;
  language?: 'pl' | 'en';
}

// Types for Web Speech API
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: ((this: SpeechRecognition, ev: Event) => void) | null;
  onend: ((this: SpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognition, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

const VoiceInput: React.FC<VoiceInputProps> = ({ onVoiceMessage, disabled = false, language = 'pl' }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Check if speech recognition is supported
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);

    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      const recognition = recognitionRef.current;

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = language === 'pl' ? 'pl-PL' : 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
        setTranscript('');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript(finalTranscript || interimTranscript);

        // Auto-stop after 3 seconds of silence
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
          if (finalTranscript.trim()) {
            // Get alternatives and confidence from the recognition result
            const alternatives: string[] = [];
            let totalConfidence = 0;
            
            for (let i = 0; i < event.results.length; i++) {
              if (event.results[i].isFinal) {
                for (let j = 0; j < event.results[i].length; j++) {
                  if (j === 0) {
                    totalConfidence += event.results[i][j].confidence;
                  } else {
                    alternatives.push(event.results[i][j].transcript);
                  }
                }
              }
            }
            
            const averageConfidence = totalConfidence / event.results.length || 0.5;
            onVoiceMessage(finalTranscript.trim(), averageConfidence, alternatives);
            setTranscript('');
          }
          stopListening();
        }, 3000);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        setError(event.error);
        setIsListening(false);
        
        // Auto-retry on network error
        if (event.error === 'network') {
          setTimeout(startListening, 1000);
        }
      };
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [onVoiceMessage]);

  const startListening = () => {
    if (!recognitionRef.current || disabled) return;

    try {
      recognitionRef.current.start();
    } catch (err) {
      setError('Microphone access denied or already in use');
    }
  };

  const stopListening = () => {
    if (!recognitionRef.current) return;

    recognitionRef.current.stop();
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Send the transcript if we have one
    if (transcript.trim()) {
      onVoiceMessage(transcript.trim(), 0.8, []); // Default confidence for manual stop
      setTranscript('');
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  if (!isSupported) {
    return (
      <div className="p-2 text-gray-400" title="Voice input not supported in this browser">
        <MicOff className="h-4 w-4" />
      </div>
    );
  }

  return (
    <div className="relative">
      <motion.button
        type="button"
        onClick={toggleListening}
        disabled={disabled}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`
          p-2 rounded-xl transition-all duration-200 relative
          ${isListening
            ? 'bg-red-600 text-white hover:bg-red-700 shadow-soft'
            : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        title={isListening ? 'Stop recording' : 'Start voice input'}
      >
        <AnimatePresence mode="wait">
          {isListening ? (
            <motion.div
              key="recording"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
            >
              <Square className="h-4 w-4" />
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
            >
              <Mic className="h-4 w-4" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recording indicator */}
        {isListening && (
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="absolute -top-1 -right-1 w-3 h-3 bg-red-400 rounded-full"
          />
        )}
      </motion.button>

      {/* Transcript Preview */}
      <AnimatePresence>
        {isListening && transcript && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.8 }}
            className="absolute bottom-full right-0 mb-2 max-w-xs"
          >
            <div className="bg-gray-900 text-white text-xs p-2 rounded-lg shadow-strong">
              <div className="flex items-center space-x-2 mb-1">
                <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse" />
                <span className="font-medium">Listening...</span>
              </div>
              <p className="opacity-90">{transcript}</p>
            </div>
            {/* Arrow */}
            <div className="absolute top-full right-4 w-2 h-2 bg-gray-900 transform rotate-45 -mt-1" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-full right-0 mb-2 max-w-xs"
          >
            <div className="bg-red-600 text-white text-xs p-2 rounded-lg shadow-strong">
              <p>{error}</p>
            </div>
            {/* Arrow */}
            <div className="absolute top-full right-4 w-2 h-2 bg-red-600 transform rotate-45 -mt-1" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VoiceInput;