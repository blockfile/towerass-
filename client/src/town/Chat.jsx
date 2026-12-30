import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CHAT_LIMIT } from '@ascension/shared';
import { Glyph } from '../components/icons.jsx';
import { Button } from '../components/ui.jsx';
import { cx } from '../lib/format.js';
import { useChatPreviews } from '../lib/chatPreview.js';
import { net } from '../net/socket.js';
import { Close, Key } from './parts.jsx';
import { useMuted, useTown } from './store.js';

/** Characters left are only worth showing once they are running out. */
const NEAR = 30;

/**
 * What is said in town. Closed, the last lines lie over the scene and fade; open, they become the history above the field.
 * It is one list in both states, so a screen reader hears each line once.
 */
export default function Chat({ town, open, onOpen, onClose, onPick, compact, hidden, gestures }) {
  const lines = useTown((s) => s.chat);
  const offline = useTown((s) => s.offline);
  const muted = useMuted();
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const list = useRef(null);
  const field = useRef(null);
  const sent = useRef('');
  const wasOpen = useRef(false);
  const shown = lines.filter((l) => !muted[l.characterId]);
  const recent = useChatPreviews(shown);
  const last = shown.at(-1)?.key;

  useEffect(() => {
    if (open) field.current.focus({ preventScroll: true });
  }, [open]);
  useLayoutEffect(() => {
    const el = list.current;
    // Someone reading further up is left where they are.
    const reading = open && wasOpen.current && el.scrollHeight - el.scrollTop - el.clientHeight > 90;
    if (!reading) el.scrollTop = el.scrollHeight;
    wasOpen.current = open;
  }, [open, last]);
  // A refused line comes back to the field with the reason, to be put right.
  useEffect(() => net.on('error', (m) => {
    if (m.re !== 'town.say') return;
    setError(m.message);
    setText((t) => t || sent.current);
  }), []);
  useEffect(() => {
    if (!error || open) return undefined;
    const t = setTimeout(() => setError(null), 9000);
    return () => clearTimeout(t);
  }, [error, open]);

  const say = () => {
    const words = text.trim();
    if (!words) return onClose();
    if (offline || !town.say(words)) return setError('You are not connected. Nothing was sent.');
    sent.current = words;
    setText('');
    setError(null);
    // At a keyboard the hero goes on walking; a thumb would have to open the field again for every line.
    if (!compact) onClose();
    return undefined;
  };
  const left = CHAT_LIMIT - text.length;

  return (
    <section aria-label="Town chat" className={cx('town-chat', open && 'is-open slab slab-glass', hidden && 'is-hidden')}>
      {open && (
        <header className="flex items-center justify-between pl-4">
          <h2 className="text-2xl">Town chat</h2>
          <Close onClick={onClose} label="Close the chat" />
        </header>
      )}
      <ol ref={list} role="log" aria-live="polite" aria-label="Messages" tabIndex={open ? 0 : -1} className="town-lines scroll-thin">
        {(open ? shown : recent).map((l) => (
          <li key={l.key}>
            {l.note ? <span className="text-bone-dim italic">{l.note}</span> : (
              <span>
                <button type="button" tabIndex={open ? 0 : -1} disabled={l.mine} onClick={() => onPick(l.characterId)} className={l.mine ? 'text-verdigris' : 'text-ember'}>{l.name}</button>
                <span className="sr-only">: </span> {l.text}
              </span>
            )}
          </li>
        ))}
        {open && !shown.length && <li className="text-bone-dim">Nobody has said anything yet.</li>}
      </ol>
      {open ? (
        <form onSubmit={(e) => { e.preventDefault(); say(); }} className="px-4 pt-2 pb-4">
          <div className="flex items-end gap-2">
            <div className="slab slab-field min-w-0 flex-1 [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
              <textarea
                ref={field}
                rows={1}
                value={text}
                onChange={(e) => { setText(e.target.value.replace(/\s*\n\s*/g, ' ')); setError(null); }}
                onKeyDown={(e) => {
                  // Letters belong to the message here, never to the hero.
                  if (e.key !== 'Escape') e.stopPropagation();
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  say();
                }}
                maxLength={CHAT_LIMIT}
                aria-label="Say something to everyone here"
                aria-describedby="town-chat-note"
                aria-invalid={!!error}
                placeholder="Say something"
                autoComplete="off"
                enterKeyHint="send"
                className="town-field scroll-thin"
              />
            </div>
            <Button type="submit" size="sm">Send</Button>
          </div>
          <p id="town-chat-note" className={cx('text-sm', error ? 'mt-1.5 text-[#ff9aa9]' : left <= NEAR && 'mt-1.5 text-bone-dim')}>
            {error ?? (left <= NEAR ? `${left} characters left` : '')}
          </p>
        </form>
      ) : (
        <>
          {error && <p className="town-note text-[#ff9aa9]" role="alert">{error}</p>}
          {!compact && (
            <div className="town-social">
              <button type="button" className="slab slab-btn town-tool town-speak" onClick={onOpen}>
                <Glyph id="chat" className="size-5" />
                <span>{text ? 'Finish your message' : 'Town chat'}</span>
                <Key>Enter</Key>
              </button>
              {gestures}
            </div>
          )}
        </>
      )}
    </section>
  );
}
