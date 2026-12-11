import { databaseId } from '../cloudflare.config.ts';

// `cf d1 migrations apply` needs the database id and targets the remote database unless --local.
const remote = process.argv.includes('--remote');
const command = ['cf', 'd1', 'migrations', 'apply', databaseId, '--dir', 'drizzle'];
const result = Bun.spawnSync(['bunx', '--no-install', ...command, ...(remote ? [] : ['--local'])], {
  stdio: ['inherit', 'inherit', 'inherit'],
});
process.exit(result.exitCode);
