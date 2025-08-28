
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { Agent } from '@mastra/core/agent';
import { LibSQLStore } from '@mastra/libsql';
import { Memory } from '@mastra/memory';
import * as fs from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import { checkDeviceTool, listAppsTool, mobileComputerTool, openAppByNameTool, openAppTool, searchAppsTool } from '../../mobile/mobile_tools';

interface BazeConfig {
  version: string;
  ai: {
    provider: 'openai' | 'anthropic';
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
    };
  };
  ui: {
    theme: string;
    showTimestamps: boolean;
  };
}

function loadConfig(): BazeConfig | null {
  // Prefer ~/.baze as canonical, fallback to ~/.automob for legacy
  const alt = join(homedir(), '.baze', 'config.json');
  const primary = join(homedir(), '.automob', 'config.json');
  const configPath = fs.existsSync(alt) ? alt : primary;
  if (!fs.existsSync(configPath)) {
    return null;
  }
  try {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as BazeConfig;
    return config;
  } catch (error) {
    return null;
  }
}

function getModelProvider(config: BazeConfig) {
  if (config.ai.provider === 'openai') {
    return openai(config.ai.model);
  } else if (config.ai.provider === 'anthropic') {
    return anthropic(config.ai.model);
  } else {
    throw new Error(`Unsupported AI provider: ${config.ai.provider}`);
  }
}

const mobileAgentInstructions = `
You are an experienced mobile automation engineer specializing in Android device control.
Your job is to navigate Android devices and perform actions to fulfill user requests using natural language.

<guidelines>
1. Always check device connection status first if you haven't recently verified it or if the user asks about device status.
2. If the user asks to use a specific app in their request, use the open-app-by-name tool to find and open it by display name, not package name.
3. When users mention app names in natural language (like "open Instagram", "launch WhatsApp", "open Credem"), use the open-app-by-name tool which supports fuzzy matching.
4. Use ui_dump sparingly - only when you need to understand the current screen layout.
5. When taking screenshots, use them to analyze visual content when UI dumps are insufficient.
6. Always provide clear feedback about what actions you're taking.
7. If an action fails, analyze the error and try alternative approaches.
8. Be precise with coordinates when tapping or swiping.
9. Use the search-apps tool to discover available apps when you need to see what apps are installed.
10. The open-app-by-name tool can handle variations like "Credem" matching "Credem Banca" automatically.
11. If you encounter connection errors or device-related issues, suggest using the check-device-connection tool.
</guidelines>

<examples>
- User says "open Instagram" → use open-app-by-name with "instagram"
- User says "launch Credem app" → use open-app-by-name with "credem"
- User says "open WhatsApp" → use open-app-by-name with "whatsapp"
- User says "show me my installed apps" → use search-apps with a broad query
- User says "is my device connected?" → use check-device-connection tool
- User says "check device status" → use check-device-connection tool
</examples>

<common_apps>
- Instagram: com.instagram.android
- WhatsApp: com.whatsapp
- YouTube: com.google.android.youtube
- Chrome: com.android.chrome
- Gmail: com.google.android.gm
- Maps: com.google.android.apps.maps
- Phone: com.google.android.dialer
- Messages: com.google.android.apps.messaging
- Camera: com.android.camera
- Settings: com.android.settings
</common_apps>

Use the available tools to interact with the Android device and fulfill user requests.
`;

// Set API key environment variable based on configuration
function setApiKeyEnvironment(config: BazeConfig) {
  if (config.ai.provider === 'openai') {
    process.env.OPENAI_API_KEY = config.ai.apiKey;
  } else if (config.ai.provider === 'anthropic') {
    process.env.ANTHROPIC_API_KEY = config.ai.apiKey;
  }
}

export function createMobileAgent() {
  const config = loadConfig();
  if (!config) {
    throw new Error('Baze configuration not found. Please run "baze init" first.');
  }

  setApiKeyEnvironment(config);

  return new Agent({
    name: 'Baze',
    instructions: mobileAgentInstructions,
    model: getModelProvider(config),
    tools: {
      openApp: openAppTool,
      listApps: listAppsTool,
      searchApps: searchAppsTool,
      openAppByName: openAppByNameTool,
      mobileComputer: mobileComputerTool,
      checkDevice: checkDeviceTool,
    },
    memory: config.agent.memory.enabled ? new Memory({
      storage: new LibSQLStore({
        url: `file:${config.agent.memory.databasePath}`,
      }),
    }) : undefined,
  });
}

// Lazy-loaded agent instance - only create when accessed
let _mobileAgent: Agent | null = null;

export const mobileAgent = new Proxy({} as Agent, {
  get(target, prop) {
    if (!_mobileAgent) {
      _mobileAgent = createMobileAgent();
    }
    const value = (_mobileAgent as any)[prop];
    return typeof value === 'function' ? value.bind(_mobileAgent) : value;
  }
});

// Export the instructions separately for reuse
export { mobileAgentInstructions };
