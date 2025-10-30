
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';
import { Command, AppName, ActionType } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const openApplicationFunctionDeclaration: FunctionDeclaration = {
  name: 'open_application',
  parameters: {
    type: Type.OBJECT,
    description: 'Opens a specified application on the computer.',
    properties: {
      appName: {
        type: Type.STRING,
        description: 'The name of the application to open.',
        enum: [AppName.CHROME]
      },
    },
    required: ['appName'],
  },
};

const searchWebFunctionDeclaration: FunctionDeclaration = {
  name: 'search_web',
  parameters: {
    type: Type.OBJECT,
    description: 'Searches the web for a given query, typically opening a browser.',
    properties: {
      query: {
        type: Type.STRING,
        description: 'The search term or phrase.',
      },
    },
    required: ['query'],
  },
};

const closeApplicationFunctionDeclaration: FunctionDeclaration = {
  name: 'close_application',
  parameters: {
    type: Type.OBJECT,
    description: 'Closes the currently active application.',
    properties: {},
  },
};

export const parseCommand = async (transcript: string): Promise<Command | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: transcript,
      config: {
        tools: [{functionDeclarations: [
            openApplicationFunctionDeclaration,
            searchWebFunctionDeclaration,
            closeApplicationFunctionDeclaration
        ]}],
      },
    });
    
    const functionCalls = response.functionCalls;
    
    if (functionCalls && functionCalls.length > 0) {
      const call = functionCalls[0];
      const { name, args } = call;

      return {
        action: name as ActionType,
        appName: args.appName as AppName,
        query: args.query as string,
      };
    }
    
    return { action: 'unknown' };

  } catch (error) {
    console.error('Error parsing command with Gemini:', error);
    throw new Error('Failed to communicate with the AI agent.');
  }
};
