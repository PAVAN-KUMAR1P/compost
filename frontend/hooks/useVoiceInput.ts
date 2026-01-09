"use client";

import { useState, useCallback, useRef, useEffect } from "react";

// Type definitions for Web Speech API
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
  onstart: () => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognition;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface UseVoiceInputOptions {
  onResult?: (value: number) => void;
  onError?: (error: string) => void;
  lang?: string;
}

export interface UseVoiceInputReturn {
  isListening: boolean;
  isSupported: boolean;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
}

/**
 * Converts spoken text to a numeric value
 * Handles formats like: "25", "25.5", "25 point 5", "twenty five", etc.
 */
function parseSpokenNumber(text: string): number | null {
  // Normalize the text
  let normalized = text.toLowerCase().trim();

  // Replace common spoken patterns
  normalized = normalized
    .replace(/\bpoint\b/g, ".")
    .replace(/\bdot\b/g, ".")
    .replace(/\bcomma\b/g, ".")
    .replace(/\band\s+a\s+half\b/g, ".5")
    .replace(/\bhalf\b/g, "0.5")
    // Remove common filler words
    .replace(/\bthe\b/g, "")
    .replace(/\bis\b/g, "")
    .replace(/\bvalue\b/g, "")
    .replace(/\bdegrees?\b/g, "")
    .replace(/\bpercent\b/g, "");

  // Word-to-number mapping for basic numbers
  const wordNumbers: Record<string, number> = {
    zero: 0,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
    thirteen: 13,
    fourteen: 14,
    fifteen: 15,
    sixteen: 16,
    seventeen: 17,
    eighteen: 18,
    nineteen: 19,
    twenty: 20,
    thirty: 30,
    forty: 40,
    fifty: 50,
    sixty: 60,
    seventy: 70,
    eighty: 80,
    ninety: 90,
    hundred: 100,
    thousand: 1000,
  };

  // Try to parse word numbers (e.g., "twenty five" -> 25)
  let result = 0;
  let currentNumber = 0;
  let hasNumber = false;
  let decimalPart = "";
  let isDecimal = false;

  const words = normalized.split(/\s+/);

  for (const word of words) {
    // Check for decimal separator
    if (word === "." || word.includes(".")) {
      if (word === ".") {
        isDecimal = true;
        if (currentNumber > 0) {
          result += currentNumber;
          currentNumber = 0;
        }
        continue;
      }
      // Handle direct decimal number like "25.5"
      const num = parseFloat(word);
      if (!isNaN(num)) {
        if (hasNumber) {
          result += currentNumber + num;
        } else {
          result = num;
        }
        hasNumber = true;
        currentNumber = 0;
        isDecimal = false;
        continue;
      }
    }

    // Check if it's a direct number
    const directNum = parseFloat(word);
    if (!isNaN(directNum)) {
      if (isDecimal) {
        // This is the decimal part
        decimalPart = word;
        isDecimal = false;
      } else {
        currentNumber = directNum;
      }
      hasNumber = true;
      continue;
    }

    // Check word numbers
    if (wordNumbers[word] !== undefined) {
      const wordNum = wordNumbers[word];
      hasNumber = true;

      if (isDecimal) {
        // For decimal part, treat as individual digits
        decimalPart += wordNum.toString();
      } else if (wordNum === 100) {
        currentNumber = currentNumber === 0 ? 100 : currentNumber * 100;
      } else if (wordNum === 1000) {
        currentNumber = currentNumber === 0 ? 1000 : currentNumber * 1000;
        result += currentNumber;
        currentNumber = 0;
      } else if (wordNum >= 20 && wordNum <= 90) {
        currentNumber += wordNum;
      } else {
        currentNumber += wordNum;
      }
    }
  }

  // Add any remaining current number
  result += currentNumber;

  // Handle decimal part
  if (decimalPart) {
    result = parseFloat(`${Math.floor(result)}.${decimalPart}`);
  }

  if (!hasNumber) {
    return null;
  }

  // Round to reasonable precision (avoid floating point issues)
  return Math.round(result * 10000) / 10000;
}

/**
 * Custom hook for voice input with number recognition
 */
export function useVoiceInput(options: UseVoiceInputOptions = {}): UseVoiceInputReturn {
  const { onResult, onError, lang = "en-US" } = options;

  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Check browser support
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    setError(null);

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      const errorMsg = "Speech recognition is not supported in this browser. Please use Chrome or Edge.";
      setError(errorMsg);
      onError?.(errorMsg);
      return;
    }

    // Stop any existing recognition
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = lang;

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);

      // Auto-stop after 5 seconds if no result
      timeoutRef.current = setTimeout(() => {
        stopListening();
        setError("No speech detected. Please try again.");
      }, 5000);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      const transcript = event.results[0][0].transcript;
      console.log("Voice input received:", transcript);

      const numericValue = parseSpokenNumber(transcript);

      if (numericValue !== null && !isNaN(numericValue)) {
        onResult?.(numericValue);
        setError(null);
      } else {
        const errorMsg = `Could not convert "${transcript}" to a number. Please try again.`;
        setError(errorMsg);
        onError?.(errorMsg);
      }

      setIsListening(false);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      let errorMsg = "An error occurred during speech recognition.";

      switch (event.error) {
        case "no-speech":
          errorMsg = "No speech was detected. Please try again.";
          break;
        case "audio-capture":
          errorMsg = "No microphone was found. Please ensure a microphone is connected.";
          break;
        case "not-allowed":
          errorMsg = "Microphone permission was denied. Please allow microphone access.";
          break;
        case "network":
          errorMsg = "Network error occurred. Please check your connection.";
          break;
        case "aborted":
          // User aborted, no error message needed
          errorMsg = "";
          break;
      }

      if (errorMsg) {
        setError(errorMsg);
        onError?.(errorMsg);
      }

      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };

    try {
      recognition.start();
    } catch {
      const errorMsg = "Failed to start speech recognition. Please try again.";
      setError(errorMsg);
      onError?.(errorMsg);
      setIsListening(false);
    }
  }, [lang, onResult, onError, stopListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    isListening,
    isSupported,
    error,
    startListening,
    stopListening,
  };
}

export { parseSpokenNumber };
