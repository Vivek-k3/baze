
import { Mastra } from '@mastra/core/mastra';
import { LibSQLStore } from '@mastra/libsql';
import { PinoLogger } from '@mastra/loggers';
// TODO: add workflows as they are created
// import { weatherWorkflow } from './workflows/weather-workflow';
import { mobileAgent } from './agents/baze';

export const mastra = new Mastra({
  workflows: {},
  agents: { mobileAgent },
  storage: new LibSQLStore({
    // stores telemetry, evals, ... into memory storage, if it needs to persist, change to file:../mastra.db
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
