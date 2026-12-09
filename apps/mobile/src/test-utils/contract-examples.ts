import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const examplesDir = join(__dirname, '..', '..', '..', 'backend', 'contracts', 'api', 'examples');

export const contractExample = (name: string): { status: number; body: unknown } => {
  const parsed: unknown = JSON.parse(readFileSync(join(examplesDir, name), 'utf8'));
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('status' in parsed) ||
    !('body' in parsed)
  ) {
    throw new Error(`Malformed contract example ${name}`);
  }
  const status = parsed.status;
  if (typeof status !== 'number') {
    throw new Error(`Malformed contract example ${name}`);
  }
  return { status, body: parsed.body };
};
