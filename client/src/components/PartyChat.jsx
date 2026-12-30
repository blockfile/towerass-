import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CHAT_LIMIT } from '@ascension/shared';
import { CHAT_PREVIEW_MS, useChatPreviews } from '../lib/chatPreview.js';
import { useMe } from '../lib/me.js';
import { net, useParty } from '../net/socket.js';
import { partyVoice } from '../net/partyVoice.js';
import { isMuted, setMuted, useMuted } from '../town/store.js';
import { Glyph } from './icons.jsx';
import './partyChat.css';

function Headset({ mic, muted }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    {mic ? <>
      <rect x="9" y="2" width="6" height="13" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6" />
      {muted && <path d="M3 3 21 21" strokeWidth="2.6" />}
    </> : <path d="M3 16v-4a9 9 0 0 1 18 0v5q0 4-5 4h-4M3 12h4v6H4l-1-1ZM21 12h-4v6h3l1-1Z" />}
  </svg>;
}

function messageRow(m, heroId) {
  return <li key={m.id}><b data-mine={m.characterId === heroId}>{m.name}</b> <bdi>{m.text}</bdi></li>;
}

// Lives outside the page suspense boundary so the same channel follows the
// party through loading, combat and results, including a retry at the stairs.
export default function PartyChat({ path, covered, slot }) {
  const { party, online } = useParty();
  if (!party) return null;
  return <Channel key={party.code} party={party} online={online} covered={covered} slot={slot}
    dungeon={path.startsWith('/fight/')} visible={path === '/party' || path.startsWith('/fight/')} />;
}

function Channel({ party, online, visible, dungeon, covered, slot }) {
  const { data: me } = useMe();
  const heroId = me?.character?.id;
  const { code, members } = party;
  const muted = useMuted();
  const [panel, setPanel] = useState(null);
  const [lines, setLines] = useState([]);
  const [unread, setUnread] = useState(0);
  const [preview, setPreview] = useState(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState('off');
  const [talking, setTalking] = useState([]);
  const voice = useRef(null);
  const timers = useRef(new Map());
  const field = useRef(null);
  const list = useRef(null);
  const dock = useRef(null);
  const lastSent = useRef('');
  const sequence = useRef(0);
  const active = visible && !covered;
  const opened = active && panel === 'chat';
  const mic = mode === 'mic';
  const busy = mode === 'joining' || mode === 'asking';
  const joined = mode !== 'off';
  const count = members.filter(m => m.voice).length;
  const speaking = members.filter(m => talking.includes(m.characterId) && !muted[m.characterId] && m.voice === 'mic');
  const shown = lines.filter(l => !muted[l.characterId]);
  const last = shown.at(-1)?.id;
  const recent = useChatPreviews(shown);

  useEffect(() => net.on('party.say', m => {
    if (m.code !== code || isMuted(m.characterId)) return;
    const line = { ...m, id: ++sequence.current, previewUntil: performance.now() + CHAT_PREVIEW_MS };
    setLines(old => [...old.slice(-59), line]);
    if (m.characterId !== heroId && !opened) {
      setUnread(n => n + 1);
      if (!dungeon) setPreview(line);
    }
  }), [code, heroId, opened, dungeon]);
  useLayoutEffect(() => {
    if (!opened) return;
    field.current?.focus({ preventScroll: true });
    setUnread(0);
    setPreview(null);
  }, [opened, slot]);
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    if (box.scrollHeight - box.scrollTop - box.clientHeight < 105 || box.dataset.new) box.scrollTop = box.scrollHeight;
    delete box.dataset.new;
  }, [opened, last, slot]);

  function talk(id) {
    const map = timers.current;
    if (!map.has(id)) setTalking(old => [...old, id]);
    clearTimeout(map.get(id));
    map.set(id, setTimeout(() => {
      map.delete(id);
      setTalking(old => old.filter(k => k !== id));
    }, 320));
  }
  function leave(notify = true) {
    voice.current?.leave(notify);
    voice.current = null;
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
    setTalking([]);
  }
  function toggleVoice() {
    setError('');
    if (mode === 'off') {
      voice.current = partyVoice(code, heroId, setMode, talk, message => {
        setError(message);
        setPanel('members');
      });
      voice.current.join();
    } else if (mode === 'listen') voice.current?.unmute();
    else if (mode === 'mic' || mode === 'asking') voice.current?.mute();
  }

  useEffect(() => {
    if (!active || !online) return;
    const stop = () => leave();
    const off = net.on('close', () => leave(false));
    window.addEventListener('pagehide', stop);
    return () => {
      off();
      window.removeEventListener('pagehide', stop);
      stop();
    };
  }, [active, online, heroId]);
  useEffect(() => { voice.current?.keep(members); }, [members, muted]);
  useEffect(() => net.on('error', m => {
    if (m.re !== 'party.say' && m.re !== 'party.voice') return;
    if (m.re === 'party.voice') leave(false);
    else setDraft(t => t || lastSent.current);
    setPanel('chat');
    setError(m.message);
  }), []);

  useEffect(() => {
    setPanel(null);
  }, [active, dungeon]);
  useEffect(() => {
    if (!active) return;
    const key = e => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape' && panel) {
        e.stopImmediatePropagation();
        e.preventDefault();
        setPanel(null);
      } else if (e.key === 'Enter' && !e.repeat && !e.target.closest?.('input,textarea,select,button,a,[contenteditable]')) {
        e.preventDefault();
        setPanel('chat');
        field.current?.focus();
      }
    };
    const away = e => {
      if (!dock.current?.contains(e.target)) setPanel(null);
    };
    window.addEventListener('keydown', key, true);
    document.addEventListener('pointerdown', away, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', away, true);
    };
  }, [active, panel]);

  function submit(e) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return setPanel(null);
    if (!online || !net.send({ t: 'party.say', code, text })) return setError('Disconnected. Your message is still here.');
    lastSent.current = text;
    setDraft('');
    setError('');
    if (dungeon) setPanel(null);
    else field.current?.focus();
  }
  if (!active || !heroId) return null;
  const control = mode === 'off' ? 'Join voice' : mode === 'asking' ? 'Cancel' : mode === 'joining' ? 'Joining…' : mic ? 'Mute mic' : 'Unmute';
  const status = !online ? 'Reconnecting…' : mic ? 'Mic live' : mode === 'asking' ? 'Waiting for mic' : joined ? 'Mic muted' : 'Voice off';
  const content = <section className={'pc-dock' + (dungeon ? ' pc-dungeon' : '')} ref={dock} data-party-chat="" data-support="" aria-label="Party communication">
    {panel ? <div className="pc-panel">
      <header>
        <button type="button" onClick={() => setPanel('chat')} aria-pressed={opened}><Glyph id="chat" className="size-4" />Party chat{unread ? ' (' + unread + ')' : ''}</button>
        <button type="button" onClick={() => setPanel('members')} aria-pressed={!opened}><Glyph id="party" className="size-4" />Members · {members.length}</button>
        <button type="button" aria-label="Close party chat" className="pc-close" onClick={() => setPanel(null)}>×</button>
      </header>
      {opened ? <>
        <ol className="pc-lines scroll-thin" role="log" aria-label="Party messages" ref={list} data-new="yes">
          {!shown.length && <li className="pc-empty">
            <Glyph id="party" className="size-7" />
            <strong>Party only</strong>
            <span>Plan your route here. Chat follows you into the dungeon.</span>
          </li>}
          {shown.map(m => messageRow(m, heroId))}
        </ol>
        <form onSubmit={submit}>
          <input ref={field} value={draft} maxLength={CHAT_LIMIT} placeholder="Message your party" aria-label="Message your party"
            onKeyDown={e => { if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault(); }}
            autoComplete="off" enterKeyHint="send" onChange={e => { setDraft(e.target.value); setError(''); }} />
          <button type="submit" disabled={!draft.trim() || !online}>Send</button>
        </form>
      </> : <ul className="pc-members scroll-thin" aria-label="Party chat members">
        {members.map(m => {
          const id = m.characterId;
          const mine = id === heroId;
          const quiet = !!muted[id];
          const speaks = speaking.includes(m);
          return <li key={id} data-speaking={speaks}>
            <Headset mic={m.voice === 'mic'} />
            <span><b>{m.name}{mine && ' (you)'}</b>
              <small>{!m.online ? 'Offline' : quiet ? 'Muted for you' : speaks ? 'Speaking' : m.voice === 'mic' ? 'Mic on' : m.voice === 'listen' ? 'Listening' : 'Voice off'}</small>
            </span>
            {!mine && <button type="button" aria-label={(quiet ? 'Unmute ' : 'Mute ') + m.name + ' in text and voice'} onClick={() => setMuted(id, m.name, !quiet)}>{quiet ? 'Unmute' : 'Mute'}</button>}
          </li>;
        })}
        <li className="pc-note">Muting a hero hides their messages and silences their voice for you.</li>
      </ul>}
      {error && <p role="alert">{error}</p>}
      <footer>
        <div className="pc-status" data-live={mic}><Headset mic={joined} muted={!mic} /><span>{status}<small>{count ? count + ' in voice' : 'Party only'}</small></span></div>
        <button type="button" onClick={toggleVoice} disabled={!online || mode === 'joining'}>{control}</button>
        {joined && <button type="button" aria-label="Leave voice" onClick={() => leave()}>Leave</button>}
      </footer>
    </div> : <>
      <div className="pc-updates">
        {dungeon ? (
          <ol className="pc-feed" role="log" aria-label="Recent party messages" aria-relevant="additions">
            {recent.slice(-4).map(m => messageRow(m, heroId))}
          </ol>
        ) : preview && recent.includes(preview) && <p className="pc-peek"><b>{preview.name}</b> {preview.text}</p>}
        {!!speaking.length && <div className="pc-speakers"><i />{speaking.map(m => m.characterId === heroId ? 'You' : m.name).join(', ')}</div>}
      </div>
      <div className="pc-bar">
        <button type="button" onClick={() => setPanel('chat')} aria-label="Open party chat" title="Party chat (Enter)">
          <Glyph id="chat" className="size-4" /><span>Party chat</span>{unread > 0 ? <b>{Math.min(99, unread)}</b> : <kbd>Enter</kbd>}
        </button>
        <button type="button" disabled={busy || !online} data-live={mic} aria-label={joined ? control : 'Open voice chat'}
          title={joined ? control : 'Party voice'} onClick={() => joined ? toggleVoice() : setPanel('members')}>
          <Headset mic={joined} muted={!mic} /><span>{joined ? status : 'Voice'}{!joined && count ? ' · ' + count : ''}</span>
        </button>
      </div>
    </>}
  </section>;
  return slot && (dungeon || !panel) ? createPortal(content, slot) : content;
}
