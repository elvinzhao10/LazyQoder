#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { capabilities } from './capabilities.mjs';
import { main as service } from './service.mjs';
import { ServiceError } from './service-files.mjs';

const browserRoutes = {
  ide: {
    surface: 'ide-browser',
    open: 'Run Open Browser from the Qoder IDE command palette and enter the returned URL.',
    agent_handoff: 'In Agent Mode, if Browser Agent is available with the built-in browser already selected and available on the same machine as the dashboard, request: /browser Open <returned URL> in the built-in browser and verify that the dashboard Connect form appears. The user must read the protected access-key file locally and enter the key in that form. Do not read or enter the key for the user, put it in chat, or change browser permissions. Otherwise use the manual open route.',
  },
  desktop: {
    surface: 'desktop-browser',
    open: 'In a local Qoder Desktop task, select Add tab → Open built-in browser and enter the returned URL.',
    agent_handoff: 'In a local Qoder Desktop task, if built-in browser operations are available on the same machine as the dashboard, ask: Open <returned URL> in the built-in browser and verify that the dashboard Connect form appears. The user must read the protected access-key file locally and enter the key in that form. Do not read or enter the key for the user, put it in chat, or change browser permissions. Otherwise use the manual open route.',
  },
  wake: {
    surface: 'system-browser',
    open: 'From a private local Waker, open the returned URL in a browser on the dashboard machine. To let the Waker inspect the page, use a tab already authorized through QoderWake Browser Connector.',
  },
  cli: {
    surface: 'system-browser',
    open: 'Open the returned URL in a browser on the machine running the dashboard.',
  },
};

export async function main(argv) {
  const [action, ...args] = argv;
  if (!['start', 'status', 'open', 'stop'].includes(action)) throw new ServiceError('INVALID_ARGV');
  const result = await service([action === 'open' ? 'start' : action, ...args]);
  return { ...result, entry: 'browser', capabilities, ...(action === 'open' ? { browser_routes: browserRoutes } : {}) };
}

if (import.meta.main ?? (process.argv[1] && (
  pathToFileURL(process.argv[1]).href === import.meta.url
  || pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url
))) {
  main(process.argv.slice(2)).then(value => process.stdout.write(`${JSON.stringify(value)}\n`))
    .catch(error => {
      process.stderr.write(`${JSON.stringify({ status: 'rejected', code: error instanceof ServiceError ? error.code : 'SERVICE_FAILURE' })}\n`);
      process.exitCode = 65;
    });
}
