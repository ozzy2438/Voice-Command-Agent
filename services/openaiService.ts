import { type ClientOptions, OpenAI } from 'openai';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable not set");
}

// Initialize OpenAI client with configuration
const initOpenAI = () => {
  const config: ClientOptions = {
    apiKey: OPENAI_API_KEY,
    dangerouslyAllowBrowser: true // Note: In production, handle API key securely through environment variables
  };

  try {
    return new OpenAI(config);
  } catch (error) {
    console.error('Failed to initialize OpenAI client:', error);
    throw new Error('OpenAI initialization failed');
  }
};

const openai = initOpenAI();

export async function transcribeAudio(audioBlob: Blob): Promise<string> {
  try {
    // Convert Blob to File with specific naming
    const timestamp = new Date().toISOString();
    const file = new File([audioBlob], `recording-${timestamp}.webm`, { 
      type: audioBlob.type || 'audio/webm' 
    });

    console.log('Starting transcription...', { fileSize: file.size, fileType: file.type });
    
    const response = await openai.audio.transcriptions.create({
      file,
      model: 'whisper-1',
      language: 'en',
      response_format: 'text',
    });

    console.log('Transcription completed:', response);
    return response;
  } catch (error) {
    console.error('OpenAI transcription error:', error);
    throw new Error('Failed to transcribe audio. Please try again.');
  }
}
