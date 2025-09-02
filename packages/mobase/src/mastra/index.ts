
import { Mastra } from '@mastra/core/mastra';
import { LibSQLStore } from '@mastra/libsql';
import { PinoLogger } from '@mastra/loggers';
// TODO: add workflows as they are created; now only bazeAgent is used
// import { weatherWorkflow } from './workflows/weather-workflow';
import { bazeAgent } from './agents/baze';

export const mastra = new Mastra({
  workflows: {},
  agents: { bazeAgent },
  storage: new LibSQLStore({
    // stores telemetry, evals, ... into memory storage, if it needs to persist, change to file:../mastra.db
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
