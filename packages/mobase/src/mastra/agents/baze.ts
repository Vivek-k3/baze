
import { anthropic } from '@ai-sdk/anthropic';
import { google } from '@ai-sdk/google';
import { groq } from '@ai-sdk/groq';
import { openai } from '@ai-sdk/openai';
import { Agent } from '@mastra/core/agent';
import { fastembed } from '@mastra/fastembed';
import { LibSQLStore, LibSQLVector } from '@mastra/libsql';
import { Memory } from '@mastra/memory';
import { homedir } from 'os';
import { join } from 'path';
import { checkDeviceTool, listAppsTool, mobileComputerTool, openAppTool, screenshotTool } from '../tools';
import { agentdeploymentTool } from '../workflows/agentdeployment';
import { prompt } from './prompt';
interface BazeConfig {
  version: string;
  ai: {
    provider: 'openai' | 'anthropic' | 'groq' | 'google';
    apiKey: string;
    model: string;
  };
  mobile: {
    deviceType: 'real' | 'emulator';
    emulator?: {
      type: string;
      name: string;
    };
    adbPath?: string;
  };
  agent: {
    memory: {
      enabled: boolean;
      databasePath: string;
      lastMessages: number;
      autoGenerateTitles: boolean;
      semanticRecall: boolean;
      workingMemory: boolean;
    };
  };
  ui: {
    theme: string;
    showTimestamps: boolean;
  };
}

const config: BazeConfig = {
  version: '1.0.0',
  // ai: {
  //   provider: 'groq',
  //   apiKey: process.env.GROQ_API_KEY!,
  //   model: 'openai/gpt-oss-20b',
  // },
  // ai: {
  //   provider: 'google',
  //   apiKey: process.env.GOOGLE_API_KEY!,
  //   model: 'gemini-2.5-flash',
  // },
  ai: {
    provider: 'openai',
    apiKey: process.env.OPENAI_API_KEY!,
    model: 'gpt-4.1',
  },
  mobile: {
    deviceType: 'real',
  },
  agent: {
    memory: {
      enabled: true,
      databasePath: join(homedir(), '.baze', 'memory.db'),
      lastMessages: 10,
      autoGenerateTitles: false,
      semanticRecall: true,
      workingMemory: true,
    },
  },
  ui: {
    theme: 'dark',
    showTimestamps: true,
  },
};

function getModelProvider(config: BazeConfig) {
  if (config.ai.provider === 'openai') {
    return openai(config.ai.model);
  } else if (config.ai.provider === 'anthropic') {
    return anthropic(config.ai.model);
  } else if (config.ai.provider === 'groq') {
    return groq(config.ai.model);
  } else if (config.ai.provider === 'google') {
    return google(config.ai.model);
  } else {
    throw new Error(`Unsupported AI provider: ${config.ai.provider}`);
  }
}

const mobileAgentInstructions = prompt;

// Set API key environment variable based on configuration
function setApiKeyEnvironment(config: BazeConfig) {
  if (config.ai.provider === 'openai') {
    process.env.OPENAI_API_KEY = config.ai.apiKey;
  } else if (config.ai.provider === 'anthropic') {
    process.env.ANTHROPIC_API_KEY = config.ai.apiKey;
  } else if (config.ai.provider === 'groq') {
    process.env.GROQ_API_KEY = config.ai.apiKey;
  } else if (config.ai.provider === 'google') {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = config.ai.apiKey;
  }
}

export function createMobileAgent() {
  if (!config.ai.apiKey) {
    throw new Error(`${config.ai.provider.toUpperCase()}_API_KEY environment variable is required.`);
  }

  setApiKeyEnvironment(config);

  return new Agent({
    name: 'Baze',
    instructions: mobileAgentInstructions,
    model: getModelProvider(config),
    tools: {
      openApp: openAppTool,
      listApps: listAppsTool,
      // searchApps: searchAppsTool,
      mobileComputer: mobileComputerTool,
      checkDevice: checkDeviceTool,
      screenshot: screenshotTool,
      agentdeployment: agentdeploymentTool,
    },
    memory,
    defaultGenerateOptions: {
      maxSteps: 50, // Allow up to 50 steps (includes tool calls and responses)
    },
    defaultStreamOptions: {
      maxSteps: 50, // Allow up to 50 steps for streaming
    },
  });
}

const memory = new Memory({
  storage: new LibSQLStore({
    url: `file:${config.agent.memory.databasePath}`,
  }),
  embedder:fastembed,
  vector: new LibSQLVector({
    connectionUrl: "file:./local.db",
  }),
  options: {
    threads: {
      generateTitle : true
    },
    workingMemory: {
      enabled: true,
    },
    semanticRecall: {
      topK: 3, // Retrieve 3 most similar messages
      messageRange: 2, // Include 2 messages before and after each match
      scope: 'resource', 
    }
  }
});


// Create and export the mobile agent instance
export const bazeAgent = createMobileAgent();

