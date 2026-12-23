#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { AdminApi } from './admin-api.js';
import { createServer } from './server.js';
import { readSettings } from './settings.js';

// Standard output belongs to the protocol: anything for a person goes to standard error.
try {
  const api = new AdminApi(readSettings(process.env));
  serveStdio(() => createServer(api), { onerror: (error) => console.error(error.message) });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
