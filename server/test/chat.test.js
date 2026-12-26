import { describe, expect, it } from 'vitest';
import { CHAT_LIMIT } from '@ascension/shared';
import { chatText } from '../src/net/chat.js';

const refused = (text, code) => expect(() => chatText(text), JSON.stringify(text)).toThrow(expect.objectContaining({ code }));

describe('chat', () => {
  it('leaves ordinary writing alone', () => {
    const fine = [
      'Anyone for floor 12?', 'gg wp', 'Wait...what', 'Meet me at the forge.Then the gate.', 'I hit 3.5k!!! 10/10', '50% off, 2:1 odds; a/b',
      'où es-tu ? ça va', 'Привет, кто на этаж?', '一緒に行きませんか', 'مرحبا بالجميع', 'สวัสดีครับ', 'नमस्ते दोस्तों', '👍🏽 🔥',
      'nooooooooooooooooooooooooooooooooooooooo', 'hahahahahahahahahahahahahahahahahahahaha', '<b>bold</b> & "quotes"', 'the red dot on the ground means move', 'my power is 0x10',
    ];
    for (const text of fine) expect(chatText(text)).toBe(text.normalize('NFC'));
  });

  it('removes what cannot be seen and tidies spaces', () => {
    expect(chatText('  a \t\n  b\u00a0\u3000 c  ')).toBe('a b c');
    expect(chatText('a\u0000\u0007\u001b[31mb\u007f\u009f')).toBe('a[31mb');
    expect(chatText('in\u200bvi\u200c\u200dsi\u2060ble\ufeff\u00ad')).toBe('invisible');
    expect(chatText('\u202egnp.exe\u202c \u2066x\u2069\u200f\u061c')).toBe('gnp.exe x');
    expect(chatText('\u3164a\u2800\u115f\u{e0041}\ue000')).toBe('a');
    expect(chatText('a\ud800b\udc00')).toBe('ab');
    expect(chatText(`z${'\u0336'.repeat(60)}!`)).toBe(`z${'\u0336'.repeat(3)}!`);
    for (const text of ['', '   ', '\n\t', '\u200b\u200b', '\u3164', '\u2800 \u2800', '\u202e']) refused(text, 'empty');
  });

  it('counts characters, not bytes', () => {
    expect(chatText('😀'.repeat(CHAT_LIMIT))).toHaveLength(CHAT_LIMIT * 2);
    refused('😀'.repeat(CHAT_LIMIT + 1), 'too_long');
    refused('word '.repeat(700), 'too_long');
    expect(chatText(` ${'\u200b'.repeat(500)}${'a b'.repeat(40)}`)).toHaveLength(120);
  });

  it('refuses links, also disguised ones', () => {
    const links = [
      'https://example.com', 'see http://a.b/c', 'HTTPS://EVIL.IO', 'www.example.org', 'free gold at example.com', 'Example.COM!', 'discord.gg/abc', 't.me/someone',
      'bit.ly/3xY', 'exam\u200bple.c\u200bom', 'example．com', 'example。com', 'example (dot) com', 'example[.]com', 'example dot com', 'me@example.net', 'phantom.app', 'some-name.sol', 'solana:x://y',
      'пример.com', 'ｅｘａｍｐｌｅ.ｃｏｍ', 'play.example.xyz/?ref=1',
    ];
    for (const text of links) refused(text, 'no_links');
  });

  it('refuses wallet addresses, also cut up or inside other text', () => {
    const hex = '0x52908400098527886E0F7030069857D2E4169EE7';
    const addresses = [
      hex, hex.toLowerCase(), `send to ${hex} please`, `x${hex}9f`, hex.replace(/(.{8})/g, '$1 '), hex.split('').join('-'),
      'So11111111111111111111111111111111111111112', '11111111111111111111111111111111', '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
      'pay:7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU!', '7xKXtg2CW87d97TX\u200bJSDpbD5jBkheTqA83TZRuJosgAsU',
      'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQ', // no digit at all
    ];
    for (const text of addresses) refused(text, 'no_addresses');
  });

  it('stays quick on hostile input', () => {
    const start = performance.now();
    for (const text of ['a.'.repeat(70), '(('.repeat(70), '\ufdfa'.repeat(140), ' dot'.repeat(35), 'A1'.repeat(70), '\u0336'.repeat(2000), 'a'.repeat(4000)]) {
      try {
        chatText(text);
      } catch {
        // refused is fine, slow is not
      }
    }
    expect(performance.now() - start).toBeLessThan(100);
  });
});
