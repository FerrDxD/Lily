import { createHash } from 'node:crypto';

const passphrase = process.argv[2];

if (!passphrase) {
  console.error('usage: bun run hash "passphrase"');
  process.exit(1);
}

console.log(createHash('sha256').update(passphrase).digest('hex'));
