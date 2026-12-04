import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createTemporaryDirectory } from './site.mjs';

export const filesUnder = (context, prefix) => [...context.repositoryFiles().keys()].filter((filePath) => filePath.startsWith(prefix));

export function materialize(context, prefix, temporaryPrefix) {
  const root = createTemporaryDirectory(temporaryPrefix);
  for (const filePath of filesUnder(context, prefix)) {
    const target = path.join(root, filePath);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, context.repositoryFiles().get(filePath).readContent());
  }
  return root;
}
