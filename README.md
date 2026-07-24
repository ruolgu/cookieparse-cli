# cookieparse-cli

Parse Set-Cookie header lines from a file into a compact table. The parser keeps common attributes separate so you can inspect path, expiry, and security flags without opening devtools.

## Quick start

```sh
node --experimental-strip-types src/cli.ts headers.txt
```

`headers.txt` contains one Set-Cookie value per line. A `Set-Cookie:` prefix is optional.

```text
sid=abc123; Path=/app; Expires=Wed, 21 Oct 2015 07:28:00 GMT; Secure; HttpOnly; SameSite=Lax
theme=dark; Path=/; Max-Age=86400; SameSite=None; Secure
```

Sample output:

```text
NAME   VALUE   PATH  EXPIRES                    FLAGS
sid    abc123  /app  2015-10-21T07:28:00.000Z   secure, httpOnly, sameSite=Lax
theme  dark    /     max-age=86400              secure, sameSite=None
```

## How it works

- Reads one header per line, skips blank lines, and strips a leading `Set-Cookie:` prefix.
- Splits on semicolons, then parses the leading `name=value` pair.
- Recognized attributes: `Path`, `Domain`, `Expires`, `Max-Age`, `Secure`, `HttpOnly`, `SameSite`, `Partitioned`, and `Priority`.
- `Expires` values become ISO timestamps when the JavaScript date parser accepts them; otherwise the raw text is kept.
- Unknown attributes are ignored. Duplicate attributes use the last value seen.

## Options

| Flag | Meaning |
| --- | --- |
| `--jsonl` | Emit one JSON object per cookie. |
| `--help` | Print usage and exit 0. |

Exit codes are 0 for success and 1 for read or parse errors.

## Output formats

The default output is a fixed-width table with name, value, path, expiry, and flags. Use `--jsonl` when you need a stream:

```sh
node --experimental-strip-types src/cli.ts headers.txt --jsonl
```

Each line is a JSON object with `name`, `value`, `path`, `domain`, `expires`, `maxAge`, `secure`, `httpOnly`, `sameSite`, `partitioned`, `priority`, and `raw`.

## Project layout

```text
src/parser.ts   parsing, flags, table and JSONL formatting
src/cli.ts      file reading, argument handling, exit codes
tests/          node:test coverage for parser and formatters
```

## Development and tests

```sh
npm test
npm run check
```

No runtime dependencies are used; Node 22 built-ins cover file reading, URL checks, and the test runner.

## Limitations and license

- Expiry parsing follows the JavaScript `Date` parser. Unusual date formats stay as text.
- The parser does not send requests or manage a cookie jar; it only reads header text.
- MIT licensed. See `LICENSE` for details.
