import { spawnSync } from 'node:child_process';

// Keep check:ts7 strict when invoked directly. Only the combined check is advisory.
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run this check via npm run verify.');

console.log('\nTypeScript 7.1 (advisory)');
const { status, stdout, error } = spawnSync(
	process.execPath,
	[npm, 'run', 'check:ts7', '--', '--output', 'machine'],
	{ encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }
);
if (stdout) process.stdout.write(stdout);
if (error) console.error(error);

// A nonzero exit alone cannot distinguish diagnostics from a failed content mapper.
const summary = stdout?.match(/^\d+ COMPLETED \d+ FILES (\d+) ERRORS?\b/m);
const warning = process.env.GITHUB_ACTIONS ? '::warning::' : 'Warning: ';
if (status === 1 && summary && Number(summary[1]) > 0) {
	console.warn(`${warning}TypeScript 7.1 reported ${summary[1]} error(s) (advisory).`);
} else if (status !== 0 || !summary) {
	console.warn(`${warning}TypeScript 7.1 check incomplete. Run npm run check:ts7 to investigate.`);
}
