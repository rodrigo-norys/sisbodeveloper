import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { createFinding } from '../lib/findings.mjs';
import { GateError } from '../lib/process.mjs';
import { builtPages, hasSite, siteBuild, siteUnavailable } from '../lib/site.mjs';

const CHECK = 'no-script';
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const browsersDirectory = (context) => path.join(context.toolsDirectory, 'playwright');

export const chromium = {
  name: 'chromium',
  verify(context) {
    if (hasSite(context) && !existsSync(browsersDirectory(context))) {
      throw new GateError('Chromium is not installed; run tools/gate/install/playwright.sh');
    }
  },
};

function serveDirectory(root) {
  const server = createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = path.join(root, pathname);
    if (!file.startsWith(root)) file = root;
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ server, origin: `http://127.0.0.1:${server.address().port}` }));
  });
}

function readContent() {
  const scriptOnly = [...document.querySelectorAll('[data-script-only]')];
  const blocks = (text) => text.split('\n').map((block) => block.trim()).filter(Boolean);
  const excluded = new Set(scriptOnly.flatMap((element) => blocks(element.innerText)));
  return {
    text: blocks(document.body.innerText).filter((block) => !excluded.has(block)),
    links: [...document.querySelectorAll('a[href]')]
      .filter((link) => !scriptOnly.some((element) => element.contains(link)) && link.checkVisibility())
      .map((link) => link.getAttribute('href')),
  };
}

async function contentOf(browserContext, url) {
  const page = await browserContext.newPage();
  try {
    await page.goto(url, { waitUntil: 'load' });
    return await page.evaluate(readContent);
  } finally {
    await page.close();
  }
}

function missing(page, reference, candidate, when) {
  const findings = [];
  for (const block of reference.text.filter((text) => !candidate.text.includes(text))) {
    findings.push(createFinding(CHECK, { file: page }, `text missing ${when}: ${JSON.stringify(block)}`));
  }
  for (const link of reference.links.filter((href) => !candidate.links.includes(href))) {
    findings.push(createFinding(CHECK, { file: page }, `link missing ${when}: ${link}`));
  }
  return findings;
}

export async function compareWithoutScript(outputDirectory, context) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = browsersDirectory(context);
  const { chromium: browserType } = await import('playwright');
  const { server, origin } = await serveDirectory(outputDirectory);
  const browser = await browserType.launch();
  try {
    const withScript = await browser.newContext();
    const withoutScript = await browser.newContext({ javaScriptEnabled: false });
    const scriptsFailing = await browser.newContext();
    await scriptsFailing.route('**/*', (route) =>
      route.request().resourceType() === 'script' ? route.abort() : route.continue(),
    );
    const findings = [];
    for (const page of builtPages(outputDirectory)) {
      const url = `${origin}/${page}`;
      const reference = await contentOf(withScript, url);
      findings.push(...missing(page, reference, await contentOf(withoutScript, url), 'without script'));
      findings.push(...missing(page, reference, await contentOf(scriptsFailing, url), 'when scripts fail to load'));
    }
    return findings;
  } finally {
    await browser.close();
    server.close();
  }
}

export default {
  id: CHECK,
  modes: ['full', 'staged'],
  tools: [chromium],
  async run(context) {
    if (!hasSite(context)) return [];
    const build = siteBuild(context);
    return build.ok ? compareWithoutScript(build.outputDirectory, context) : siteUnavailable(CHECK, createFinding);
  },
};
