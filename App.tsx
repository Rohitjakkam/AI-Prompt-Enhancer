import React, { useState, useRef, useCallback } from 'react';
import { enhancePromptFromAudio } from './services/geminiService';
import { MicrophoneIcon, StopIcon, SparklesIcon, CopyIcon, LoaderIcon, UploadIcon } from './components/Icons';
import { blobToBase64 } from './utils/audioUtils';

const App: React.FC = () => {
    const [isRecording, setIsRecording] = useState<boolean>(false);
    const [enhancedPrompt, setEnhancedPrompt] = useState<string>('');
    const [isEnhancing, setIsEnhancing] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [copied, setCopied] = useState<boolean>(false);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const processAudio = useCallback(async (audioBlob: Blob, mimeType: string) => {
        if (audioBlob.size === 0) {
            console.warn("Audio blob is empty.");
            setError("The provided audio is empty. Please record or upload again.");
            return;
        }

        setIsEnhancing(true);
        setError(null);
        setEnhancedPrompt('');
        try {
            const base64Audio = await blobToBase64(audioBlob);
            const enhanced = await enhancePromptFromAudio(base64Audio, mimeType);
            setEnhancedPrompt(enhanced);
        } catch (err) {
            console.error("Enhancement failed:", err);
            setError("Failed to enhance the prompt from audio. Please try again.");
        } finally {
            setIsEnhancing(false);
        }
    }, []);

    const stopRecordingAndProcessAudio = useCallback(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
    }, []);

    const handleStopRecording = useCallback(() => {
        setIsRecording(false);
        stopRecordingAndProcessAudio();
    }, [stopRecordingAndProcessAudio]);

    const handleStartRecording = useCallback(async () => {
        setError(null);
        setEnhancedPrompt('');
        audioChunksRef.current = [];

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;
            setIsRecording(true);

            const options = { mimeType: 'audio/webm' };
            const mediaRecorder = new MediaRecorder(stream, options);
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.addEventListener('dataavailable', (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            });

            mediaRecorder.addEventListener('stop', async () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: options.mimeType });
                processAudio(audioBlob, options.mimeType);
                audioChunksRef.current = [];
            });

            mediaRecorder.start();

        } catch (err) {
            console.error("Failed to start recording:", err);
            setError("Could not access microphone. Please check permissions and try again.");
            setIsRecording(false);
        }
    }, [processAudio]);

    const handleToggleRecording = () => {
        if (isRecording) {
            handleStopRecording();
        } else {
            handleStartRecording();
        }
    };
    
    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setError(null);
            setEnhancedPrompt('');
            await processAudio(file, file.type);
        }
        if(event.target) {
            event.target.value = '';
        }
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-200 flex flex-col items-center p-4 sm:p-6 md:p-8">
            <header className="w-full max-w-4xl text-center mb-8">
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-500 to-red-500">
                    AI Prompt Enhancer
                </h1>
                <p className="mt-4 text-lg text-gray-400">
                    Record your idea or upload an audio file. We'll enhance it into a powerful AI prompt.
                </p>
            </header>

            <main className="w-full max-w-2xl flex flex-col items-center">
                <div className="mb-8 flex items-center space-x-4">
                     <button
                        onClick={handleUploadClick}
                        disabled={isRecording || isEnhancing}
                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 bg-gray-700 hover:bg-gray-600 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Upload Audio File"
                    >
                        <UploadIcon className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                    </button>
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="audio/*"
                        className="hidden"
                    />
                    <button
                        onClick={handleToggleRecording}
                        disabled={isEnhancing}
                        className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 disabled:opacity-50 disabled:cursor-not-allowed ${
                            isRecording
                                ? 'bg-red-500 hover:bg-red-600 focus:ring-red-400'
                                : 'bg-purple-600 hover:bg-purple-700 focus:ring-purple-500'
                        }`}
                        aria-label={isRecording ? 'Stop Recording' : 'Start Recording'}
                    >
                        {isRecording && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>}
                        {isRecording ? <StopIcon className="w-10 h-10 text-white" /> : <MicrophoneIcon className="w-10 h-10 text-white" />}
                    </button>
                </div>
                
                {error && <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg w-full mb-6" role="alert">{error}</div>}

                <div className="w-full bg-gray-800/50 rounded-xl p-6 shadow-md border border-gray-700">
                    <h2 className="flex items-center text-xl font-semibold text-gray-300 mb-4">
                        <SparklesIcon className="w-6 h-6 mr-2 text-purple-400" />
                        Enhanced Prompt
                    </h2>
                    <div className="relative prose prose-invert min-h-[200px] bg-gray-900 rounded-lg p-4 text-gray-300 w-full overflow-y-auto">
                        {isEnhancing && (
                            <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50 rounded-lg">
                                <LoaderIcon className="w-8 h-8 animate-spin text-purple-400" />
                            </div>
                        )}
                        {enhancedPrompt ? (
                            <>
                                <button onClick={() => handleCopy(enhancedPrompt)} className="absolute top-2 right-2 p-2 rounded-md bg-gray-700 hover:bg-gray-600 transition-colors">
                                    <CopyIcon className="w-5 h-5" />
                                </button>
                                {copied && <span className="absolute top-2 right-12 text-sm bg-green-500 text-white px-2 py-1 rounded">Copied!</span>}
                                <p>{enhancedPrompt}</p>
                            </>
                        ): !isEnhancing && <span className="text-gray-500">Record your voice or upload a file and your detailed prompt will be generated here...</span>}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;