
import React, { useState, useEffect, useCallback } from 'react';
import { useVoiceRecognition } from './hooks/useVoiceRecognition';
import { AgentStatusIndicator } from './components/AgentStatus';
import { ChromeWindow } from './components/ChromeWindow';
import { MicButton } from './components/MicButton';
import { parseCommand } from './services/geminiService';
import { AgentState, Command, AppName } from './types';
import { SystemIcon } from './components/icons';

const App: React.FC = () => {
  const [agentState, setAgentState] = useState<AgentState>(AgentState.IDLE);
  const [activeApp, setActiveApp] = useState<AppName | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [lastCommand, setLastCommand] = useState<Command | null>(null);
  const [error, setError] = useState<string>('');

  const {
    isListening,
    transcript,
    startListening,
    stopListening,
    error: recognitionError,
    isOnline,
  } = useVoiceRecognition();

  const handleCommand = useCallback(async (text: string) => {
    if (!text) {
      setAgentState(AgentState.IDLE);
      return;
    }

    setAgentState(AgentState.THINKING);
    setError('');

    try {
      const command = await parseCommand(text);
      if (!command || !command.action) {
        throw new Error("I couldn't understand that command. Please try again.");
      }
      setLastCommand(command);
      setAgentState(AgentState.EXECUTING);

      setTimeout(() => { // Simulate execution delay
        switch (command.action) {
          case 'open_application':
            if (command.appName) {
              setActiveApp(command.appName);
              setSearchQuery(''); 
            }
            break;
          case 'search_web':
            if (command.query) {
              setActiveApp(AppName.CHROME);
              setSearchQuery(command.query);
            }
            break;
          case 'close_application':
            setActiveApp(null);
            setSearchQuery('');
            break;
          default:
             setError("Sorry, that's an unknown action.");
        }
        setAgentState(AgentState.IDLE);
      }, 1000);
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(errorMessage);
      setAgentState(AgentState.IDLE);
    }
  }, []);

  useEffect(() => {
    if (transcript) {
      handleCommand(transcript);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transcript]);

  useEffect(() => {
    if (recognitionError) {
      setError(recognitionError); // Don't prefix with "Voice Recognition Error" since it's redundant
      setAgentState(AgentState.IDLE);
    }
  }, [recognitionError]);
  
  useEffect(() => {
    if (isListening) {
      setAgentState(AgentState.LISTENING);
      setError('');
    } else if (agentState === AgentState.LISTENING) {
      setAgentState(AgentState.IDLE);
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening]);


  const displayError = error || recognitionError;

  return (
    <div className="relative w-screen h-screen bg-gray-900 bg-grid-white/[0.1] flex flex-col items-center justify-center p-4 overflow-hidden">
       <div className="absolute pointer-events-none inset-0 flex items-center justify-center bg-gray-900 [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]"></div>

      <header className="absolute top-0 left-0 p-6 flex items-center gap-2">
        <SystemIcon />
        <h1 className="text-xl font-bold text-gray-300">AI System Agent</h1>
      </header>
      
      <main className="flex flex-col items-center justify-center text-center z-10">
        <AgentStatusIndicator state={agentState} lastCommand={lastCommand} />

        <div className="mt-12">
          <MicButton 
            isListening={isListening} 
            onClick={isListening ? stopListening : startListening}
            isOnline={isOnline}
            error={recognitionError}
          />
        </div>
        
        {displayError && (
          <p className="text-red-400 mt-4 text-sm bg-red-900/50 px-3 py-1 rounded-md">
            {displayError}
          </p>
        )}
        
        <p className="mt-8 text-gray-400 max-w-md">
            Click the microphone and try saying: "Open Chrome" or "Search for the latest AI news".
        </p>
      </main>

      {activeApp === AppName.CHROME && (
        <ChromeWindow
          initialQuery={searchQuery}
          onClose={() => {
            setActiveApp(null);
            setSearchQuery('');
          }}
        />
      )}
    </div>
  );
};

export default App;
