import { useState, useEffect, useRef, useCallback } from 'react';
import { transcribeAudio } from '../services/openaiService';

interface MediaRecorderState {
  mediaRecorder: MediaRecorder | null;
  chunks: Blob[];
}

const RETRY_DELAYS = [1000, 2000, 3000]; // Increasing delays between retries in ms

interface MediaRecorderAPI extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

export const useVoiceRecognition = (opts?: { autoRetryOnReconnect?: boolean }) => {
  const { autoRetryOnReconnect = true } = opts || {};

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const recorderRef = useRef<MediaRecorderState>({ mediaRecorder: null, chunks: [] });
  const retryRef = useRef<{ attempted: boolean; count: number } | null>(null);

  // Request microphone permissions
  const requestMicrophonePermission = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media devices not supported in this browser');
      }

      const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (result.state === 'denied') {
        throw new Error('Microphone permission denied. Please allow access in your browser settings.');
      }
      
      // This will trigger the permission prompt if not already granted
      await navigator.mediaDevices.getUserMedia({ audio: true });
      return true;
    } catch (error) {
      console.error('Microphone permission error:', error);
      setError('Microphone access required. Please allow access in your browser settings.');
      setErrorCode('permission-denied');
      return false;
    }
  }, []);

  const handleError = useCallback((error: Error) => {
      // Log error for debugging
      console.error('Recording error:', error);

      const errorCode = error.name === 'NetworkError' ? 'network' : 'recording-error';
      setErrorCode(errorCode);

      // If the browser reports we are offline, present a clearer message
      if (!navigator.onLine) {
        setError('Network error: your device appears to be offline. Please check your internet connection.');
      } else if (error.name === 'NotAllowedError') {
        setError('Microphone access denied. Please allow microphone access in your browser settings.');
      } else if (error.name === 'NotFoundError') {
        setError('No microphone found. Please check your audio input devices.');
      } else {
        setError(`Recording error: ${error.message}`);
      }

      setIsListening(false);

      // Enhanced retry mechanism with backoff
      if (autoRetryOnReconnect && (error.name === 'NetworkError' || !navigator.onLine)) {
        if (!retryRef.current) {
          retryRef.current = { attempted: false, count: 0 };
        }
        
        const retryWithBackoff = () => {
          if (!retryRef.current || retryRef.current.count >= RETRY_DELAYS.length) {
            setError('Unable to establish connection after multiple attempts. Please try again manually.');
            return;
          }

          const delay = RETRY_DELAYS[retryRef.current.count];
          console.info(`Attempting to reconnect in ${delay}ms (attempt ${retryRef.current.count + 1}/${RETRY_DELAYS.length})`);
          setError(`Attempting to reconnect in ${delay/1000} seconds...`);

          setTimeout(() => {
            if (navigator.onLine && recorderRef.current.mediaRecorder && !isListening) {
              try {
                setError('');
                setErrorCode(null);
                recorderRef.current.chunks = [];
                recorderRef.current.mediaRecorder.start();
                setIsListening(true);
                retryRef.current = null; // Reset on successful connection
              } catch (e) {
                console.error('Retry attempt failed', e);
                retryRef.current!.count++;
                retryWithBackoff();
              }
            }
          }, delay);
        };

        retryWithBackoff();
      }
    }, [autoRetryOnReconnect, isListening]);

  // Initialize media recorder with retry mechanism
  const initializeMediaRecorder = useCallback(async (retryCount = 0) => {
    console.log('Initializing MediaRecorder...', { retryCount });
    const MAX_RETRIES = 3;
    const RETRY_DELAY = 1000;

    try {
      // Check permissions first
      const hasPermission = await requestMicrophonePermission();
      if (!hasPermission) {
        if (retryCount < MAX_RETRIES) {
          console.log(`Retrying permission request (${retryCount + 1}/${MAX_RETRIES})...`);
          setTimeout(() => initializeMediaRecorder(retryCount + 1), RETRY_DELAY);
          return;
        }
        throw new Error('Failed to get microphone permissions after multiple attempts');
      }

      // Request microphone access with specific audio constraints
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      });

      // Create MediaRecorder with specific MIME type
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      });

      // Set up data handling with timeslice to ensure we get chunks
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recorderRef.current.chunks.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        console.log('Recording stopped, processing audio...');
        try {
          const audioBlob = new Blob(recorderRef.current.chunks, { type: 'audio/webm' });
          const transcription = await transcribeAudio(audioBlob);
          setTranscript(transcription);
        } catch (error) {
          console.error('Transcription error:', error);
          setError('Failed to transcribe audio. Please try again.');
          setErrorCode('transcription-failed');
        } finally {
          recorderRef.current.chunks = [];
          setIsListening(false);
        }
      };

      recorderRef.current.mediaRecorder = mediaRecorder;
      console.log('MediaRecorder initialized successfully');
    } catch (err) {
      console.error('Media recorder initialization error:', err);
      
      if (retryCount < MAX_RETRIES) {
        console.log(`Retrying initialization (${retryCount + 1}/${MAX_RETRIES})...`);
        setTimeout(() => initializeMediaRecorder(retryCount + 1), RETRY_DELAY);
        return;
      }
      
      setError('Failed to initialize recording after multiple attempts. Please check your microphone and browser settings.');
      setErrorCode('mic-access-failed');
    }
  }, [requestMicrophonePermission]);

  useEffect(() => {
    console.log('Setting up voice recognition...');
    // Setup network status monitoring
    const handleOnline = () => {
      setIsOnline(true);
      setError('');
      setErrorCode(null);
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      setError('Network connection lost. Reconnecting...');
      setErrorCode('network');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    console.log('Initial MediaRecorder setup...');
    initializeMediaRecorder(0);

    // cleanup
    return () => {
      console.log('Cleaning up voice recognition...');
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      try {
        if (recorderRef.current.mediaRecorder) {
          if (recorderRef.current.mediaRecorder.state === 'recording') {
            recorderRef.current.mediaRecorder.stop();
          }
          // Stop all tracks on the stream
          const stream = recorderRef.current.mediaRecorder.stream;
          stream.getTracks().forEach(track => track.stop());
          recorderRef.current.mediaRecorder = null;
          recorderRef.current.chunks = [];
        }
      } catch (e) {
        console.warn('Error during recorder cleanup', e);
      }
    };
  }, [initializeMediaRecorder]);

  const reinitialize = useCallback(async () => {
    // Clear any existing recorder
    if (recorderRef.current.mediaRecorder) {
      try {
        if (recorderRef.current.mediaRecorder.state === 'recording') {
          recorderRef.current.mediaRecorder.stop();
        }
        // Clean up the stream
        const stream = recorderRef.current.mediaRecorder.stream;
        stream.getTracks().forEach(track => track.stop());
        recorderRef.current.mediaRecorder = null;
        recorderRef.current.chunks = [];
      } catch (e) {
        console.warn('Error cleaning up old recorder:', e);
      }
    }
    
    // Attempt to initialize a new recorder
    await initializeMediaRecorder(0);
  }, []);

  const startListening = useCallback(async () => {
    console.log('Start listening requested...');
    if (!isListening) {
      try {
        setTranscript('');
        setError('');
        setErrorCode(null);

        // Check connection
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setError('You appear to be offline. Please check your internet connection.');
          setErrorCode('offline');
          return;
        }

        // Ensure we have a valid recorder instance
        if (!recorderRef.current.mediaRecorder) {
          setError('Recording initialization failed. Attempting to reinitialize...');
          await reinitialize();
          
          // Check again after reinitialization
          if (!recorderRef.current.mediaRecorder) {
            setError('Recording initialization failed. Please refresh the page.');
            setErrorCode('init-failed');
            return;
          }
          setErrorCode('init-failed');
          return;
        }

        // Start recording
        recorderRef.current.chunks = [];
        // Start recording with 1-second timeslices
        recorderRef.current.mediaRecorder.start(1000);
        setIsListening(true);
      } catch (err) {
        console.error('Could not start recording', err);
        const errorMessage = err instanceof Error ? err.message : 'Could not start recording';
        setError(`${errorMessage}. Please check microphone permissions and internet connection.`);
        setErrorCode('start-failed');
        setIsListening(false);
      }
    }
  }, [isListening, reinitialize]);

  const stopListening = useCallback(() => {
    if (recorderRef.current.mediaRecorder && isListening) {
      try {
        recorderRef.current.mediaRecorder.stop();
      } catch (e) {
        console.warn('Error stopping recording', e);
        setIsListening(false);
      }
    }
  }, [isListening]);

  const clearError = () => {
    setError('');
    setErrorCode(null);
  };

  return { 
    isListening, 
    transcript, 
    startListening, 
    stopListening, 
    error, 
    errorCode, 
    clearError,
    isOnline 
  };
};
