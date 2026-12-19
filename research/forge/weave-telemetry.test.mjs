import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// Each SDK entry point caches its provider globally. Give each a clean process
// with no real credentials and an in-memory processor instead of a transport.
if (!process.env.TTP_WEAVE_PROBE) {
  for (const format of ['esm', 'cjs']) {
    test(`Weave ${format} sends linked agent and model spans to the local processor`, () => {
      const result = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], {
        encoding: 'utf8',
        timeout: 10_000,
        env: {
          TTP_WEAVE_PROBE: format,
          HOME: '/nonexistent',
          WANDB_API_KEY: 'offline-test',
          WANDB_BASE_URL: 'http://127.0.0.1:1',
        },
      });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr);
    });
  }
} else {
  const attempts = [];
  globalThis.fetch = async () => {
    attempts.push('fetch');
    throw new Error('Unexpected network request');
  };
  const weave =
    process.env.TTP_WEAVE_PROBE === 'esm'
      ? await import('weave')
      : createRequire(import.meta.url)('weave');
  const spans = [];
  const spanProcessor = {
    onStart() {},
    onEnd(span) {
      spans.push(span);
    },
    async forceFlush() {},
    async shutdown() {},
  };
  await weave.init('local/probe', { printCallLink: false, genai: { spanProcessor } });
  const conversation = weave.startConversation({ agentName: 'test-agent' });
  const turn = conversation.startTurn({ userMessage: 'probe' });
  const model = turn.startLLM({ providerName: 'local', model: 'test-model' });
  model.end();
  turn.end();
  conversation.end();
  await weave.flushOTel();

  assert.deepEqual(attempts, []);
  assert.equal(spans.length, 2);
  const [child, parent] = spans;
  assert.equal(child.parentSpanContext.spanId, parent.spanContext().spanId);
  assert.equal(child.spanContext().traceId, parent.spanContext().traceId);
  assert.equal(parent.resource.attributes['wandb.sdk.name'], 'weave');
  assert.equal(parent.resource.attributes['wandb.sdk.language'], 'node');
  assert.equal(parent.resource.attributes['wandb.sdk.version'], '0.16.11');
}
