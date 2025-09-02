import confirm from '@inquirer/confirm';
import input from '@inquirer/input';
import select from '@inquirer/select';
import chalk from 'chalk';
import { Command } from 'commander';
import * as fs from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import { exit } from 'process';

const CURRENT_OS = ['darwin', 'windows', 'linux'] as const;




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

async function createConfig(): Promise<BazeConfig> {
  console.log(chalk.blue('Setting up Baze mobile automation agent\n'));

  // AI Provider Setup
  const aiProvider = await select({
    message: 'Select your AI provider:',
    choices: [
      { name: 'OpenAI', value: 'openai' },
      { name: 'Anthropic', value: 'anthropic' },
    ],
  }) as 'openai' | 'anthropic';

  const apiKey = await input({
    message: `Enter your ${aiProvider.toUpperCase()} API key:`,
    validate: (value) => value.length > 0 || 'API key is required',
  });

  const defaultModel = aiProvider === 'openai' ? 'gpt-4o' : 'claude-3-5-sonnet-20241022';

  return {
    version: '1.0.0',
    ai: {
      provider: aiProvider,
      apiKey,
      model: defaultModel,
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
}

function saveConfig(config: BazeConfig): void {
  const configDir = join(homedir(), '.baze');
  const configPath = join(configDir, 'config.json');

  // Create config directory if it doesn't exist
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  // Save config file
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

  console.log(chalk.green(`\nConfiguration saved to ${configPath}`));
  console.log(chalk.blue('\nBaze is ready! You can now use the mobile automation agent.'));
  console.log(chalk.gray('\nRun "baze" to start the agent.'));
  console.log(chalk.gray('Run "baze --help" to see available commands.'));
}

export const initCommand = new Command('init')
  .description('Initialize Baze configuration and install system requirements')
  .action(async () => {
    try {
      console.log(chalk.blue.bold('Welcome to Baze Mobile Automation Agent Setup\n'));
    

      // Step 2: Check if config already exists
      const configDir = join(homedir(), '.baze');
      const configPath = join(configDir, 'config.json');

      console.log(chalk.cyan('Configuring Baze...\n'));

      if (fs.existsSync(configPath)) {
        const overwrite = await confirm({
          message: 'Configuration already exists. Do you want to overwrite it?',
          default: false,
        });

        if (!overwrite) {
          console.log(chalk.yellow('Initialization cancelled.'));
          return;
        }
      }

      const config = await createConfig();
      saveConfig(config);
    } catch (error) {
      console.error(chalk.red('Error during initialization:'), error);
      exit(1);
    }
  });
