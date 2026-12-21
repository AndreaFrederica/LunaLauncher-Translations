// SPDX-License-Identifier: MPL-2.0
import assert from 'node:assert/strict';
import test from 'node:test';
import { MESSAGES, UI_LANGS, normalizeUiLang, setUiLang, t } from '../site/ui-i18n.js';

function placeholders(text) {
  return [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
}

test('all UI locales define the exact same keys and placeholders', () => {
  const codes = UI_LANGS.map(item => item.code);
  assert.deepEqual(codes, ['zh-CN', 'en-US', 'ja-JP', 'ru-RU']);
  const baseKeys = Object.keys(MESSAGES['zh-CN']).sort();
  for (const code of codes) {
    assert.ok(Object.hasOwn(MESSAGES, code), `missing locale ${code}`);
    assert.deepEqual(Object.keys(MESSAGES[code]).sort(), baseKeys, `key mismatch for ${code}`);
    for (const key of baseKeys) {
      assert.ok(MESSAGES[code][key].trim().length > 0, `empty translation ${code}.${key}`);
      assert.deepEqual(
        placeholders(MESSAGES[code][key]),
        placeholders(MESSAGES['zh-CN'][key]),
        `placeholder mismatch for ${code}.${key}`,
      );
    }
  }
});

test('normalizeUiLang maps Chinese, Japanese, Russian, and defaults others to English', () => {
  assert.equal(normalizeUiLang('zh-TW'), 'zh-CN');
  assert.equal(normalizeUiLang('zh_CN'), 'zh-CN');
  assert.equal(normalizeUiLang('ja'), 'ja-JP');
  assert.equal(normalizeUiLang('ja-JP'), 'ja-JP');
  assert.equal(normalizeUiLang('ru'), 'ru-RU');
  assert.equal(normalizeUiLang('ru_RU'), 'ru-RU');
  assert.equal(normalizeUiLang('en-GB'), 'en-US');
  assert.equal(normalizeUiLang('de-DE'), 'en-US');
  assert.equal(normalizeUiLang(''), 'en-US');
});

test('t interpolates placeholders across languages', () => {
  setUiLang('ja-JP');
  assert.equal(t('bar.reviewCount', { count: 3 }), 'PR を提出 (3)');
  setUiLang('ru-RU');
  assert.equal(t('bar.reviewCount', { count: 3 }), 'Отправить PR (3)');
  setUiLang('en-US');
  assert.equal(t('bar.reviewCount', { count: 3 }), 'Submit PR (3)');
  setUiLang('zh-CN');
  assert.equal(t('bar.reviewCount', { count: 3 }), '提交 PR (3)');
});
