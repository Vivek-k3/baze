#!/usr/bin/env node

import { Command } from 'commander';
import { render } from 'ink';
import React from 'react';
import pkg from '../package.json';
import { initCommand } from './commands/init/command';
import { upgradeCommand } from './commands/upgrade/command';
import { Chat } from './ui/Chat';

const program = new Command();

program
  .name('baze')
  .description('Mobile automation agent')
  .version(pkg.version);

program.addCommand(initCommand);
program.addCommand(upgradeCommand);

// Default: launch chat UI when no subcommand is provided
program.action(() => {
  render(React.createElement(Chat));
});

program.parse();
