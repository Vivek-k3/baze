import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { ADBClient } from './adb_client';
import { wait } from './utils';

// Simple fuzzy search implementation
function calculateSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;

  if (longer.length === 0) return 1.0;

  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

function levenshteinDistance(str1: string, str2: string): number {
  const matrix = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[str2.length][str1.length];
}

function searchAppsByName(apps: Array<{packageName: string, label?: string}>, query: string): Array<{packageName: string, label?: string, similarity: number}> {
  const normalizedQuery = query.toLowerCase().trim();

  return apps
    .filter(app => app.label) // Only include apps with labels
    .map(app => ({
      ...app,
      similarity: calculateSimilarity(normalizedQuery, app.label!.toLowerCase())
    }))
    .filter(app => app.similarity > 0.3) // Minimum similarity threshold
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 10); // Return top 10 matches
}

// Create a singleton ADB client instance
let adbClient: ADBClient | null = null;

function getADBClient(): ADBClient {
  if (!adbClient) {
    adbClient = new ADBClient();
  }
  return adbClient;
}

export const openAppTool = createTool({
  id: 'open-app',
  description: 'Open an Android app by package name.',
  inputSchema: z.object({
    packageName: z.string().describe('Package name of the app to open, such as com.google.android.dialer'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  execute: async ({ context }) => {
    try {
      const client = getADBClient();
      await client.openApp(context.packageName);
      return {
        success: true,
        message: `Successfully opened ${context.packageName}`,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to open app: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  },
});

export const listAppsTool = createTool({
  id: 'list-apps',
  description: 'List installed Android packages with optional filtering.',
  inputSchema: z.object({
    filter: z.string().optional().describe('Filter pattern to search for specific packages'),
  }),
  outputSchema: z.object({
    packages: z.array(z.string()),
    count: z.number(),
  }),
  execute: async ({ context }) => {
    try {
      const client = getADBClient();
      const packages = await client.listPackages(context.filter);
      return {
        packages,
        count: packages.length,
      };
    } catch (error) {
      throw new Error(`Failed to list packages: ${error instanceof Error ? error.message : String(error)}`);
    }
  },
});

export const searchAppsTool = createTool({
  id: 'search-apps',
  description: 'Search for installed Android apps by display name using fuzzy matching. Use this when users mention app names in natural language.',
  inputSchema: z.object({
    query: z.string().describe('The app name to search for (e.g., "instagram", "whatsapp", "credem")'),
  }),
  outputSchema: z.object({
    apps: z.array(z.object({
      packageName: z.string(),
      label: z.string(),
      similarity: z.number(),
    })),
    count: z.number(),
    bestMatch: z.object({
      packageName: z.string(),
      label: z.string(),
      similarity: z.number(),
    }).optional(),
  }),
  execute: async ({ context }) => {
    try {
      const client = getADBClient();
      const apps = await client.getInstalledApps();
      const matches = searchAppsByName(apps, context.query);

      const result = {
        apps: matches.map(app => ({
          packageName: app.packageName,
          label: app.label!,
          similarity: app.similarity,
        })),
        count: matches.length,
        bestMatch: matches.length > 0 ? {
          packageName: matches[0].packageName,
          label: matches[0].label!,
          similarity: matches[0].similarity,
        } : undefined,
      };

      return result;
    } catch (error) {
      throw new Error(`Failed to search apps: ${error instanceof Error ? error.message : String(error)}`);
    }
  },
});

export const openAppByNameTool = createTool({
  id: 'open-app-by-name',
  description: 'Open an Android app by searching for it by display name. Use this when users mention app names in natural language.',
  inputSchema: z.object({
    appName: z.string().describe('The app name to search for and open (e.g., "instagram", "whatsapp", "credem")'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    packageName: z.string().optional(),
    label: z.string().optional(),
  }),
  execute: async ({ context }) => {
    try {
      const client = getADBClient();
      const apps = await client.getInstalledApps();
      const matches = searchAppsByName(apps, context.appName);

      if (matches.length === 0) {
        return {
          success: false,
          message: `No apps found matching "${context.appName}". Try using the search-apps tool to see available apps.`,
        };
      }

      const bestMatch = matches[0];
      await client.openApp(bestMatch.packageName);

      return {
        success: true,
        message: `Successfully opened "${bestMatch.label}" (matched "${context.appName}" with ${(bestMatch.similarity * 100).toFixed(1)}% similarity)`,
        packageName: bestMatch.packageName,
        label: bestMatch.label,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to open app: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  },
});

export const checkDeviceTool = createTool({
  id: 'check-device-connection',
  description: 'Check if an Android device is connected and get device connection status.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    connected: z.boolean(),
    devices: z.array(z.object({
      id: z.string(),
      status: z.string(),
    })),
    message: z.string(),
  }),
  execute: async () => {
    try {
      const client = getADBClient();
      const result = await client.checkDeviceConnection();

      let message = '';
      if (result.connected) {
        message = `✅ Device connected! Found ${result.devices.length} device(s):\n`;
        result.devices.forEach(device => {
          message += `• ID: ${device.id} (${device.status})\n`;
        });
      } else {
        message = '❌ No device connected. Please ensure:\n• Your Android device is connected via USB\n• USB debugging is enabled in Developer Options\n• You may need to authorize the computer on your device';
      }

      return {
        connected: result.connected,
        devices: result.devices,
        message: message.trim(),
      };
    } catch (error) {
      return {
        connected: false,
        devices: [],
        message: `❌ Error checking device connection: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  },
});

export const mobileComputerTool = createTool({
  id: 'mobile-computer',
  description: 'Perform various actions on an Android mobile device including tapping, swiping, typing, taking screenshots, and analyzing UI elements.',
  inputSchema: z.object({
    action: z.enum([
      'ui_dump',
      'tap',
      'swipe',
      'type',
      'press',
      'wait',
      'screenshot',
    ]).describe(`ui_dump: Get UI elements you can interact with for the current screen.
tap: Tap on the provided coordinate.
swipe: Swipe from start_coordinate to end_coordinate.
type: Type in the box.
press: Press mobile key or button.
wait: Wait for specified duration in milliseconds.
screenshot: Take a screenshot of the current screen.`),
    coordinate: z.array(z.number()).optional().describe('Coordinates [x, y] for tap action'),
    startCoordinate: z.array(z.number()).optional().describe('Start coordinates [x, y] for swipe action'),
    endCoordinate: z.array(z.number()).optional().describe('End coordinates [x, y] for swipe action'),
    text: z.string().optional().describe('Text to type or key to press'),
    duration: z.number().optional().describe('Duration for swipe or wait actions in milliseconds'),
  }),
  outputSchema: z.union([
    z.object({
      type: z.literal('text'),
      data: z.string(),
    }),
    z.object({
      type: z.literal('image'),
      data: z.string(),
      mimeType: z.string(),
      description: z.string(),
    }),
  ]),
  execute: async ({ context }) => {
    try {
      const client = getADBClient();

      switch (context.action) {
        case 'ui_dump':
          const uiDump = await client.dumpUI();
          return {
            type: 'text' as const,
            data: uiDump,
          };

        case 'tap':
          if (!context.coordinate || context.coordinate.length !== 2) {
            throw new Error('Coordinate [x, y] is required for tap action');
          }
          const [x, y] = context.coordinate;
          await client.tap({ x, y });
          // Return updated UI after tap
          const updatedUI = await client.dumpUI();
          return {
            type: 'text' as const,
            data: updatedUI,
          };

        case 'press':
          if (!context.text) {
            throw new Error('Key name is required for press action');
          }
          await client.keyPress(context.text);
          const uiAfterPress = await client.dumpUI();
          return {
            type: 'text' as const,
            data: uiAfterPress,
          };

        case 'type':
          if (!context.text) {
            throw new Error('Text is required for type action');
          }
          await client.type(context.text);
          const uiAfterType = await client.dumpUI();
          return {
            type: 'text' as const,
            data: uiAfterType,
          };

        case 'screenshot':
          const screenshot = await client.screenshot();
          return {
            type: 'image' as const,
            data: screenshot.toString('base64'),
            mimeType: 'image/png',
            description: 'Screenshot of current mobile screen',
          };

        case 'swipe':
          if (!context.startCoordinate || !context.endCoordinate) {
            throw new Error('Both start and end coordinates are required for swipe action');
          }
          const [startX, startY] = context.startCoordinate;
          const [endX, endY] = context.endCoordinate;
          await client.swipe(
            { x: startX, y: startY },
            { x: endX, y: endY },
            context.duration || 300
          );
          const uiAfterSwipe = await client.dumpUI();
          return {
            type: 'text' as const,
            data: uiAfterSwipe,
          };

        case 'wait':
          const waitDuration = context.duration || 1000;
          await wait(waitDuration);
          return {
            type: 'text' as const,
            data: `Waited for ${waitDuration} milliseconds`,
          };

        default:
          throw new Error(`Unsupported action: ${context.action}`);
      }
    } catch (error) {
      throw new Error(`Mobile computer action failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  },
});
