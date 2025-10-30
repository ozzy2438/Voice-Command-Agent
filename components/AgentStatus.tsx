
import React from 'react';
import { AgentState, Command } from '../types';

interface AgentStatusIndicatorProps {
  state: AgentState;
  lastCommand: Command | null;
}

const getStatusInfo = (state: AgentState, lastCommand: Command | null) => {
  switch (state) {
    case AgentState.LISTENING:
      return {
        text: 'Listening...',
        color: 'bg-blue-500',
        pulse: true,
      };
    case AgentState.THINKING:
      return {
        text: 'Thinking...',
        color: 'bg-yellow-500',
        pulse: true,
      };
    case AgentState.EXECUTING:
        const commandText = lastCommand?.action.replace('_', ' ');
        const target = lastCommand?.appName || lastCommand?.query;
        return {
            text: `Executing: ${commandText} ${target ? `"${target}"` : ''}`,
            color: 'bg-green-500',
            pulse: false,
        };
    case AgentState.IDLE:
    default:
      return {
        text: 'Awaiting command',
        color: 'bg-gray-500',
        pulse: false,
      };
  }
};

export const AgentStatusIndicator: React.FC<AgentStatusIndicatorProps> = ({ state, lastCommand }) => {
  const { text, color, pulse } = getStatusInfo(state, lastCommand);

  return (
    <div className="flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center">
            {pulse && <div className={`absolute w-24 h-24 ${color} rounded-full opacity-75 animate-ping`}></div>}
            <div className={`relative w-24 h-24 ${color} rounded-full flex items-center justify-center shadow-lg transition-colors duration-300`}>
            </div>
        </div>
      <p className="text-lg font-medium text-gray-300 min-h-[28px]">{text}</p>
    </div>
  );
};
