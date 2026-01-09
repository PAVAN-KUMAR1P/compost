"use client";

import React, { useCallback } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useVoiceInput } from "@/hooks/useVoiceInput";

export interface VoiceInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
    value: string;
    onChange: (value: string) => void;
    onVoiceError?: (error: string) => void;
    showErrorInline?: boolean;
}

/**
 * VoiceInput - An input component with integrated voice recognition
 * 
 * Features:
 * - Microphone button inside the input
 * - Visual feedback when listening (pulse animation)
 * - Supports spoken numbers including decimals
 * - Graceful error handling
 */
const VoiceInput = React.forwardRef<HTMLInputElement, VoiceInputProps>(
    ({ className, value, onChange, onVoiceError, showErrorInline = false, disabled, ...props }, ref) => {
        const handleVoiceResult = useCallback(
            (numericValue: number) => {
                onChange(numericValue.toString());
            },
            [onChange]
        );

        const handleVoiceError = useCallback(
            (error: string) => {
                onVoiceError?.(error);
            },
            [onVoiceError]
        );

        const { isListening, isSupported, error, startListening, stopListening } = useVoiceInput({
            onResult: handleVoiceResult,
            onError: handleVoiceError,
        });

        const handleMicClick = (e: React.MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();

            if (isListening) {
                stopListening();
            } else {
                startListening();
            }
        };

        const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            onChange(e.target.value);
        };

        return (
            <div className="relative w-full">
                <input
                    type="number"
                    step="any"
                    className={cn(
                        "flex h-12 w-full rounded-xl border border-border/50 bg-muted/20 px-4 pr-12 py-1 text-lg font-medium shadow-sm transition-all",
                        "placeholder:text-muted-foreground",
                        "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-background focus:border-primary/30",
                        "disabled:cursor-not-allowed disabled:opacity-50",
                        isListening && "ring-2 ring-primary/40 border-primary/50 bg-primary/5",
                        className
                    )}
                    ref={ref}
                    value={value}
                    onChange={handleInputChange}
                    disabled={disabled}
                    {...props}
                />

                {/* Microphone Button */}
                {isSupported && (
                    <button
                        type="button"
                        onClick={handleMicClick}
                        disabled={disabled}
                        aria-label={isListening ? "Stop listening" : "Start voice input"}
                        className={cn(
                            "absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-all duration-200",
                            "hover:bg-primary/10 focus:outline-none focus:ring-2 focus:ring-primary/30",
                            "disabled:opacity-50 disabled:cursor-not-allowed",
                            isListening
                                ? "text-primary bg-primary/10 animate-pulse"
                                : "text-muted-foreground hover:text-primary"
                        )}
                    >
                        {isListening ? (
                            <div className="relative">
                                <Mic className="h-5 w-5" />
                                {/* Pulsing ring animation when listening */}
                                <span className="absolute inset-0 rounded-full animate-ping bg-primary/30" />
                            </div>
                        ) : (
                            <Mic className="h-5 w-5" />
                        )}
                    </button>
                )}

                {/* Unsupported browser indicator */}
                {!isSupported && (
                    <div
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2"
                        title="Voice input not supported in this browser"
                    >
                        <MicOff className="h-5 w-5 text-muted-foreground/50" />
                    </div>
                )}

                {/* Inline error display */}
                {showErrorInline && error && (
                    <div className="absolute left-0 -bottom-6 text-xs text-destructive font-medium truncate max-w-full">
                        {error}
                    </div>
                )}

                {/* Listening indicator tooltip */}
                {isListening && (
                    <div className="absolute left-1/2 -translate-x-1/2 -top-10 px-3 py-1.5 bg-foreground text-background text-xs font-bold rounded-lg shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Listening... Speak a number
                        </div>
                        {/* Tooltip arrow */}
                        <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 h-2 w-2 bg-foreground rotate-45" />
                    </div>
                )}
            </div>
        );
    }
);

VoiceInput.displayName = "VoiceInput";

export { VoiceInput };
