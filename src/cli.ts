import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { formatTable, parseHeaderLines, toJsonl } from './parser.ts';

interface CliOptions {
  file: string;
  jsonl: boolean;
  help: boolean;
}

const USAGE = [
  'Usage: cookieparse <headers.txt> [--jsonl]',
  '',
  'Parse one Set-Cookie header per line and print a table.',
  '',
  'Options:',
  '  --jsonl  emit one JSON object per cookie',
  '  --help   show this message',
].join('\n');

export function parseArgs(argv: string[]): CliOptions {
  let file = '';
  let jsonl = false;
  let help = false;
  for (const arg of argv) {
    if (arg === '--jsonl') {
      jsonl = true;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }
    if (arg.startsWith('-') && arg !== '-') {
      throw new Error(`unknown option: ${arg}`);
    }
    if (file) {
      throw new Error('expected a single header file');
    }
    file = arg;
  }
  if (!help && !file) throw new Error('missing header file');
  return { file, jsonl, help };
}

export function main(argv: string[] = process.argv.slice(2)): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      console.log(USAGE);
      return 0;
    }
    const text = options.file === '-' ? readFileSync(0, 'utf8') : readFileSync(options.file, 'utf8');
    const records = parseHeaderLines(text.split(/\r?\n/));
    if (options.jsonl) {
      process.stdout.write(toJsonl(records));
    } else {
      console.log(formatTable(records));
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`cookieparse: ${message}`);
    console.error('Run cookieparse --help for usage.');
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
