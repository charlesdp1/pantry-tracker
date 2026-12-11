import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const usage = 'bun run deploy -- [--resume|--retry|--confirm-deployed|--redeploy X.Y.Z]';
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function parts(version) {
  if (!versionPattern.test(version)) {
    throw new Error(`Invalid release version: ${version}`);
  }
  const result = version.split('.').map(Number);
  if (!result.every(Number.isSafeInteger)) {
    throw new Error('Release version exceeds safe integer range.');
  }
  return result;
}

export function nextVersion(version, date) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const previous = version ? parts(version) : null;
  const counter = previous?.[0] === year && previous[1] === month ? previous[2] + 1 : 0;
  const result = `${year}.${month}.${counter}`;
  parts(result);
  return result;
}

function runCommand(command, args, options) {
  return execFileSync(command, args, { encoding: 'utf8', ...options });
}

export function releaseProduction({
  cwd = process.cwd(),
  args = process.argv.slice(2),
  run = runCommand,
  now = () => new Date(),
} = {}) {
  const [action, target] = args;
  const newRelease = args.length === 0;
  const redeploy = action === '--redeploy';
  if (
    (!newRelease &&
      !['--resume', '--retry', '--confirm-deployed', '--redeploy'].includes(action)) ||
    args.length !== (redeploy ? 2 : newRelease ? 0 : 1) ||
    (redeploy && !versionPattern.test(target))
  ) {
    throw new Error(usage);
  }
  const git = (...gitArgs) => run('git', gitArgs, { cwd }).trim();
  if (resolve(git('rev-parse', '--show-toplevel')) !== resolve(cwd)) {
    throw new Error('Run the release command from the repository root.');
  }
  if (git('status', '--porcelain')) {
    throw new Error('Release requires a clean, committed worktree.');
  }
  const gitDir = resolve(cwd, git('rev-parse', '--git-common-dir'));
  const statePath = resolve(gitDir, 'pantry-tracker-release.json');
  const lockPath = resolve(gitDir, 'pantry-tracker-release.lock');
  if (existsSync(lockPath)) {
    throw new Error(`A release is already running, or its lock is stale: ${lockPath}`);
  }
  mkdirSync(lockPath);
  let state;
  const save = () => {
    writeFileSync(`${statePath}.tmp`, `${JSON.stringify(state, null, 2)}\n`);
    renameSync(`${statePath}.tmp`, statePath);
  };
  try {
    state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : null;
    git('fetch', 'origin', 'main', '--tags');
    if (state) {
      if (newRelease || redeploy) {
        throw new Error('A release is pending. Use --resume to finish it before starting another.');
      }
      parts(state.version);
      if (
        !['prepared', 'deploying', 'deployed'].includes(state.phase) ||
        typeof state.redeploy !== 'boolean'
      ) {
        throw new Error(`Invalid release recovery record: ${statePath}`);
      }
    } else if (redeploy) {
      if (git('rev-parse', 'HEAD') !== git('rev-parse', `${target}^{commit}`)) {
        throw new Error(
          `Check out ${target} before redeploying it. Review database compatibility first.`,
        );
      }
      if (git('cat-file', '-t', `refs/tags/${target}`) !== 'tag') {
        throw new Error('Redeployment requires an annotated release tag.');
      }
      const metadata = JSON.parse(
        git('for-each-ref', '--format=%(contents:subject)', `refs/tags/${target}`),
      );
      if (
        metadata.version !== target ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(metadata.releaseDate) ||
        Number.isNaN(Date.parse(metadata.releaseDate))
      ) {
        throw new Error('Tag has no matching release metadata.');
      }
      state = {
        version: metadata.version,
        releaseDate: metadata.releaseDate,
        phase: 'prepared',
        redeploy: true,
      };
    } else {
      if (!newRelease) {
        throw new Error('There is no pending release. Run bun run deploy to start one.');
      }
      if (git('branch', '--show-current') !== 'main') {
        throw new Error('New production releases require main.');
      }
      const date = now();
      const monthPrefix = `${date.getUTCFullYear()}.${date.getUTCMonth() + 1}.`;
      const latest = git('tag', '--list', `${monthPrefix}*`, '--sort=-version:refname')
        .split('\n')
        .find((tag) => versionPattern.test(tag));
      const version = nextVersion(latest, date);
      state = {
        version,
        phase: 'prepared',
        redeploy: false,
      };
    }

    const tag = state.version;
    if (state.redeploy && git('rev-parse', 'HEAD') !== git('rev-parse', `${tag}^{commit}`)) {
      throw new Error('Pending redeployment requires the original tagged source.');
    }
    if (state.phase === 'deploying') {
      if (action === '--confirm-deployed') {
        if (git('rev-parse', 'HEAD') !== state.commit) {
          throw new Error('Check out the attempted deployment commit before confirming it.');
        }
        state.phase = 'deployed';
        save();
      } else if (action === '--retry') {
        state.phase = 'prepared';
        save();
      } else {
        throw new Error(
          'Deployment outcome is uncertain. Verify production; use --confirm-deployed if live, or --retry to deploy the pending version again.',
        );
      }
    } else if (action === '--confirm-deployed') {
      throw new Error('--confirm-deployed is only for an uncertain deployment.');
    }

    if (state.phase === 'prepared') {
      if (!state.redeploy && git('branch', '--show-current') !== 'main') {
        throw new Error('New production releases require main.');
      }
      if (!state.redeploy) {
        if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) {
          throw new Error(
            'Push main to origin before releasing; local HEAD must match origin/main.',
          );
        }
        if (git('tag', '--list', tag)) {
          throw new Error(
            `Version ${tag} is already tagged. Reconcile the pending release before deploying.`,
          );
        }
      }
      const auth = JSON.parse(run('bunx', ['--no-install', 'cf', 'auth', 'whoami'], { cwd }));
      if (!auth.authenticated || !auth.tokenValid) {
        throw new Error('Not logged in to Cloudflare: log in with the cf CLI, then resume.');
      }
      console.log(`Deploying as ${auth.accounts.map((account) => account.name).join(', ')}`);
      run('bun', ['run', 'check'], { cwd, stdio: 'inherit' });
      if (!state.redeploy) {
        state.releaseDate = now().toISOString();
      }
      state.commit = git('rev-parse', 'HEAD');
      // shortcut: recovery is local to this checkout; add shared coordination before supporting multiple release operators.
      save();
      run('bun', ['run', 'build'], {
        cwd,
        stdio: 'inherit',
        env: {
          ...process.env,
          APP_RELEASE_VERSION: state.version,
          APP_RELEASE_DATE: state.releaseDate,
        },
      });
      if (git('status', '--porcelain') || git('rev-parse', 'HEAD') !== state.commit) {
        throw new Error('Source changed during the build. Restore a clean worktree and resume.');
      }
      run('bun', ['run', 'db:migrate:prod'], { cwd, stdio: 'inherit' });
      if (git('status', '--porcelain') || git('rev-parse', 'HEAD') !== state.commit) {
        throw new Error('Source changed during migration. Restore a clean worktree and resume.');
      }
      state.phase = 'deploying';
      save();
      run('bunx', ['--no-install', 'cf', 'deploy', '--prebuilt', '--tag', state.version], {
        cwd,
        stdio: 'inherit',
      });
      state.phase = 'deployed';
      save();
    }

    if (!state.redeploy) {
      const annotation = JSON.stringify({
        version: state.version,
        releaseDate: state.releaseDate,
      });
      const existing = git('tag', '--list', tag);
      if (existing) {
        if (
          git('cat-file', '-t', `refs/tags/${tag}`) !== 'tag' ||
          git('rev-parse', `${tag}^{commit}`) !== state.commit ||
          git('for-each-ref', '--format=%(contents:subject)', `refs/tags/${tag}`) !== annotation
        ) {
          throw new Error(`Refusing to replace existing tag ${tag}.`);
        }
      } else {
        git('tag', '-a', tag, state.commit, '-m', annotation);
      }
      git('push', 'origin', `refs/tags/${tag}`);
    }
    rmSync(statePath);
    console.log(
      `Production is running ${state.version} (${state.releaseDate}).${state.redeploy ? '' : ' Release tag published.'}`,
    );
  } catch (error) {
    if (state?.phase === 'deployed') {
      console.error(
        'Production deployment succeeded. Git publication is incomplete; run bun run deploy -- --resume.',
      );
    } else if (state?.phase === 'deploying') {
      console.error('Verify the deployment outcome before retrying. Recovery record:', statePath);
    } else if (state && existsSync(statePath)) {
      console.error(
        'Release remains pending. Fix the error and run bun run deploy -- --resume. Applied migrations remain applied.',
      );
    }
    throw error;
  } finally {
    rmSync(lockPath, { recursive: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    releaseProduction();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
