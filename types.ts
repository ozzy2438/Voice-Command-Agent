
export enum AgentState {
  IDLE = 'IDLE',
  LISTENING = 'LISTENING',
  THINKING = 'THINKING',
  EXECUTING = 'EXECUTING',
}

export enum AppName {
    CHROME = 'Chrome'
}

export type ActionType = 'open_application' | 'search_web' | 'close_application' | 'unknown';

export interface Command {
  action: ActionType;
  appName?: AppName;
  query?: string;
}
