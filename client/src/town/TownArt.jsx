import { memo } from 'react';

// Each enamel sign is shared by the street, the travel bar and the map.
// Keep one copy of the drawing even when all three are on screen.
export const TownArt = memo(function TownArt() {
  return <svg aria-hidden="true" width="0" height="0" className="absolute">
    <defs>
      <linearGradient id="ll-gold" x2="30%" y2="100%">
        <stop stopColor="#fffadd" /><stop offset=".47" stopColor="#ffdf8c" />
        <stop offset=".75" stopColor="#e9a351" /><stop offset="1" stopColor="#ac592e" />
      </linearGradient>
      <linearGradient id="ll-steel" x2="90%" y2="60%">
        <stop stopColor="#d4f4ff" /><stop offset=".5" stopColor="#fff" /><stop offset=".51" stopColor="#83a7ca" /><stop offset="1" stopColor="#b9deff" />
      </linearGradient>
      <symbol id="ll-gate" viewBox="0 0 48 48">
        <path fill="url(#ll-gold)" d="M9 41v-5l3-2V23l-2-3h6v-6l-2-1 8-8 2-5 2 5 8 8-2 1v6h6l-2 3v11l3 2v5l3 3H6z" />
        <path fill="#fff3b0" d="M15 13l9-11v11zM13 22h11v4H13zm-4 17 9-5v7H9z" />
        <path fill="#925035" d="M24 3l9 10h-9zm0 12h7v6h-7zm0 8h11v12l-11-7z" />
        <path fill="#3a2840" d="M19 44V34l5-6 5 6v10zm3-24v-3l2-2 2 2v3z" />
        <path fill="#fffabb" d="m24 31 2 6-2 4-2-4zM1 21l3-1 1-5 1 5 4 1-4 1-1 5-1-5zm36-8 3-1 1-5 1 5 4 1-4 1-1 5-1-5z" />
      </symbol>
      <symbol id="ll-forge" viewBox="0 0 48 48">
        <path fill="#974633" d="m7 23 11 2 4 10-8 5 1 4h24v-5l-7-4 3-10 8-3v-4H5z" />
        <path fill="#ffa053" d="M4 21h39l-5 5H16l-3 2zM23 27h6l-2 9-11 4 6-6z" />
        <path fill="#ffe193" d="M4 18h39v3H4zm12 21h20l3 2H14z" />
        <g transform="rotate(-38 24 19)">
          <path fill="#cc6a38" d="M21 10h5v25l-5 1z" />
          <path fill="url(#ll-steel)" d="M11 3h29v11H11z" /><path fill="#7893b4" d="M15 7h21v7H15z" />
          <path fill="url(#ll-gold)" d="M19 2h9v13h-9zM10 2h4v13h-4z" />
        </g>
        <path fill="#fff29b" d="m8 6 1 4 4 1-4 1-1 4-2-4-4-1 4-1zm29 22 1 3 4 1-4 1-1 4-1-4-3-1 3-1z" />
      </symbol>
      <symbol id="ll-market" viewBox="0 0 48 48">
        <path fill="url(#ll-gold)" d="M6 19h36v23H6z" /><path fill="#593647" d="M10 21h28v11H10z" />
        <path fill="#2fbab0" d="M3 18 10 6h28l7 12v3q-4 7-11 0-4 7-10 0-5 7-10 0-7 7-11 0z" />
        <path fill="#fff0bf" d="m12 18 5-12h5l-2 13q-3 6-8 0zm16 0L26 6h5l5 12q-4 7-8 1z" />
        <path fill="#a2ffe0" d="M4 16h40l1 3H3z" /><path fill="url(#ll-gold)" d="M9 4h30v4H9zM4 31h40v4H4z" />
        <path fill="#c97731" d="M8 36h32v5H8z" />
        <circle cx="28" cy="32" r="8" fill="#984924" /><circle cx="28" cy="31" r="7" fill="url(#ll-gold)" /><path fill="#b96933" d="m28 26 3.5 5-3.5 5-3.5-5z" />
      </symbol>
      <symbol id="ll-still" viewBox="0 0 48 48">
        <path fill="#c99154" d="M18 3h12v7H18z" />
        <path fill="#d8e7ff" d="M16 8h16v4h-2v6a14 14 0 1 1-12 0v-6h-2z" />
        <path fill="#5635ab" d="M21 13h6v7a12 12 0 1 1-6 0z" />
        <path fill="#b36eff" d="M13 28q4-4 11-1t11-1a11.6 11.6 0 0 1-22 2z" />
        <path fill="none" stroke="#fff5fc" strokeWidth="2.5" strokeLinecap="round" d="M22 21q-7 4-6 10" />
        <path fill="url(#ll-gold)" d="M16 13h16v3H16zm8 12 5 7-5 7-5-7z" /><path fill="#fff8fe" d="m24 29 2 3-2 3-2-3zm13-18 2 5 4 1-4 2-2 4-2-4-4-2 4-1zM9 7l1 3 4 1-4 1-1 4-1-4-4-1 4-1z" />
      </symbol>
      <symbol id="ll-sword" viewBox="0 0 48 48">
        <path fill="#813723" d="m10 32 6 6-7 7-6-6z" />
        <path fill="#fff8e1" d="M12 30 35 6l10-3-3 10-24 23z" />
        <path fill="#96c7ee" d="M15 33 45 3l-3 10-24 23z" />
        <path fill="url(#ll-gold)" d="m5 24 4-1 16 16-1 5-7-8-5-1-7-7zM2 38l4-1 5 5-1 4H5l-3-3z" />
      </symbol>
      <symbol id="ll-arena" viewBox="0 0 48 48">
        <path fill="#c23b34" d="M8 11 24 6l16 5v13L24 42 8 24z" />
        <use href="#ll-sword" transform="translate(48 0) scale(-1 1)" /><use href="#ll-sword" />
        <path fill="#f25535" stroke="#ffcc7b" strokeWidth="1.6" d="m24 17 6 7-6 8-6-8z" />
        <path fill="#fff7e5" d="m24 19 2 5-2 4-2-4z" />
      </symbol>
      <symbol id="ll-hall" viewBox="0 0 48 48">
        <path fill="url(#ll-gold)" d="M6 15 24 3l18 12v3H6zm3 5h5v18H9zm25 0h5v18h-5zM5 37h38v4H5zm-3 4h44v3H2z" />
        <path fill="#6398ec" d="M14 14h20v16l-10 9-10-9z" /><path fill="#254992" d="M24 14h10v16l-10 9z" />
        <path fill="#fff3c9" d="m24 16 2 7 6 1-6 2-2 7-2-7-6-2 6-1zM8 19h7v3H8zm25 0h7v3h-7z" />
      </symbol>
      <symbol id="ll-inn" viewBox="0 0 48 48">
        <path fill="url(#ll-gold)" d="M23 3a20 20 0 1 0 21 27A17 17 0 0 1 23 3Z" />
        <path fill="#fff6cf" d="M22 4Q5 9 11 29 1 10 22 4zm10 2 2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />
        <path fill="#ff946f" d="M18 30 28 21l10 9v11H18z" /><path fill="#ffdc9d" d="M14 31 28 18l14 13-3 2-11-10-11 10zm11 2h6v8h-6z" />
      </symbol>
      <symbol id="ll-vault" viewBox="0 0 48 48">
        <path fill="#edb75b" d="M4 16 9 9h30l5 7v23H4z" /><path fill="#773d63" d="M7 17h34v18H7z" />
        <path fill="#ac78df" d="M8 16 12 11h24l4 5zM9 26h30v7H9z" />
        <path fill="url(#ll-gold)" d="M4 21h40v4H4zM9 10h4v30H9zm26 0h4v30h-4zM3 35h42v5H3zm21-21 8 9-8 9-8-9z" />
        <path fill="#9953e3" d="m24 18 4 5-4 5-4-5z" /><path fill="#ffefef" d="m24 18 4 5h-8zM38 2l1 4 4 2-4 1-1 5-2-5-4-1 4-2z" />
      </symbol>
    </defs>
  </svg>;
});

export function SignArt({ id }) {
  return <svg viewBox="0 0 48 48" aria-hidden="true" className="town-enamel"><use href={'#ll-' + id} /></svg>;
}

export function TownCrest() {
  return <svg viewBox="0 0 72 80" fill="none" aria-hidden="true">
    <path fill="url(#ll-gold)" d="M36 0 44 8l21 8v32L54 65 36 80 18 65 7 48V16l21-8z" />
    <path fill="#0b1b30" d="M36 5 43 11l19 7v29L51 63 36 76 21 63 10 47V18l19-7z" />
    <path fill="#204657" stroke="#8ca48e" d="m36 11 22 10v25L48 60 36 70 24 60 14 46V21z" />
    <circle cx="36" cy="36" r="16" fill="#e3974a" />
    <path fill="#ffdf8a" d="M21 32 7 26l12 1-6-10 12 8 1-12 6 9 4-15 4 15 6-9 1 12 12-8-6 10 12-1-14 6z" />
    <path fill="#19283c" d="m18 49 2-16 4-6 4 6v4h3v-8l5-10 5 10v8h3v-4l4-6 4 6 2 16-18 18z" />
    <path fill="url(#ll-gold)" d="M21 48V35h6v6h5V30h8v11h5v-6h6v13l-11 9V46l-4-4-4 4v11z" />
    <path fill="#a7fff0" d="m36 53 4 7-4 6-4-6z" />
  </svg>;
}
