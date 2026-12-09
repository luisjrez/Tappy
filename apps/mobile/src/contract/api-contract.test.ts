import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { handledNextActions, outOfCoreNextActions, saleStatuses } from '@/domain/attempt-view';

const contractPath = join(
  __dirname,
  '..',
  '..',
  '..',
  'backend',
  'contracts',
  'api',
  'openapi.json',
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const enumOf = (schemaName: string): string[] => {
  const contract: unknown = JSON.parse(readFileSync(contractPath, 'utf8'));
  const components = isRecord(contract) ? contract.components : undefined;
  const schemas = isRecord(components) ? components.schemas : undefined;
  const schema = isRecord(schemas) ? schemas[schemaName] : undefined;
  const values = isRecord(schema) ? schema.enum : undefined;
  if (!Array.isArray(values)) {
    throw new Error(`${schemaName} enum missing from openapi.json`);
  }
  return values.filter((value): value is string => typeof value === 'string');
};

describe('mobile view of the published API contract', () => {
  it('classifies every next_action of the contract as handled or explicitly out of core', () => {
    const classified = [...handledNextActions, ...outOfCoreNextActions].sort();

    expect(classified).toEqual([...enumOf('NextAction')].sort());
  });

  it('knows exactly the sale statuses the contract publishes', () => {
    expect([...saleStatuses].sort()).toEqual([...enumOf('SaleStatus')].sort());
  });
});
