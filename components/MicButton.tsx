
import React from 'react';
import { MicIcon } from './icons';

interface MicButtonProps {
  isListening: boolean;
  onClick: () => void;
  isOnline?: boolean;
  error?: string;
}

export const MicButton: React.FC<MicButtonProps> = ({ 
  isListening, 
  onClick, 
  isOnline = true, 
  error 
}) => {
  return (
    <button
      onClick={onClick}
      disabled={!isOnline}
      title={!isOnline ? 'Offline - Check your internet connection' : error || 'Click to start voice recognition'}
      className={`relative flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-opacity-50
        ${!isOnline 
          ? 'bg-gray-400 cursor-not-allowed opacity-75' 
          : isListening 
            ? 'bg-red-500 hover:bg-red-600 focus:ring-red-400' 
            : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'
        }`}
    >
      {isListening && <span className="absolute animate-ping inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>}
      <MicIcon />
    </button>
  );
};
