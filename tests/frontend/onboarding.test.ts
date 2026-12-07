import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultInviteState } from '../../src/inviteState.ts';
import { isAiReady, isApiConfigReady, resolveInitialSetupStep } from '../../src/onboarding.ts';
import { storage } from '../../src/storage.ts';

const config = (patch: Record<string, unknown> = {}) => ({
  provider_name: 'DeepSeek',
  base_url: 'https://api.deepseek.com/v1',
  model: 'deepseek-flash',
  api_key: 'sk-test',
  temperature: 0.3,
  max_tokens: 2048,
  ...patch,
});

test('API config is ready only when key, base URL and model are all filled', () => {
  assert.equal(isApiConfigReady(config()), true);
  assert.equal(isApiConfigReady(config({ api_key: '   ' })), false);
  assert.equal(isApiConfigReady(config({ base_url: '' })), false);
  assert.equal(isApiConfigReady(config({ model: '' })), false);
  assert.equal(isApiConfigReady(null), false);
});

test('invite mode is ready only after verification', () => {
  const ready = { ...defaultInviteState, aiMode: 'invite' as const, inviteCode: 'ABC', validatedAt: '2026-12-06' };
  assert.equal(isAiReady(ready, null), true);
  assert.equal(isAiReady({ ...ready, validatedAt: '' }, null), false);
  assert.equal(isAiReady(defaultInviteState, config()), true);
});

test('configured user skips the tutorial and lands on project creation', () => {
  assert.equal(resolveInitialSetupStep(defaultInviteState, config(), false), 'project');
  const readyInvite = { ...defaultInviteState, aiMode: 'invite' as const, inviteCode: 'ABC', validatedAt: '2026-12-06' };
  assert.equal(resolveInitialSetupStep(readyInvite, null, false), 'project');
});

test('returning user who has seen the tutorial starts at the API step', () => {
  assert.equal(resolveInitialSetupStep(defaultInviteState, config({ api_key: '' }), true), 'api');
});

test('first visit with no saved config still shows the tutorial', () => {
  assert.equal(resolveInitialSetupStep(defaultInviteState, config({ api_key: '' }), false), 'intro');
});

test('server environment makes a fresh visit skip filling anything', () => {
  assert.equal(isAiReady(defaultInviteState, config({ api_key: '' }), true), true);
  assert.equal(resolveInitialSetupStep(defaultInviteState, config({ api_key: '' }), false, true), 'project');
  // An explicit custom key still takes precedence over the server environment.
  assert.equal(isAiReady(defaultInviteState, config({ base_url: '' }), true), false);
});

test('setup-seen flag survives a reload in local storage', () => {
  const data = new Map<string, string>();
  const previous = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: Storage }).localStorage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => data.clear(),
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() { return data.size; },
  } as Storage;
  try {
    assert.equal(storage.getSetupSeen(), false);
    storage.saveSetupSeen();
    assert.equal(storage.getSetupSeen(), true);
    assert.equal(resolveInitialSetupStep(defaultInviteState, config({ api_key: '' }), storage.getSetupSeen()), 'api');
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = previous;
  }
});

test('legacy saved API key skips the tutorial even without the new flag', () => {
  const data = new Map<string, string>([['kaobuddy-api-config', JSON.stringify({ api_key: 'sk-legacy' })]]);
  const previous = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: Storage }).localStorage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
    clear: () => data.clear(),
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() { return data.size; },
  } as Storage;
  try {
    assert.equal(storage.getSetupSeen(), true);
    assert.equal(resolveInitialSetupStep(defaultInviteState, config({ api_key: '' }), storage.getSetupSeen()), 'api');
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = previous;
  }
});
