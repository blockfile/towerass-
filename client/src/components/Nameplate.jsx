import { cx } from '../lib/format.js';
import './nameplate.css';

/** The ends mirror one another, keeping the gem centred on the health line. */
export function Finial({ right, className = 'boss-finial' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 66 48" className={cx(className, right && 'is-right')}>
      <path d="M65 15H36L12 4l9 16-16-3 19 17h8l8 11 9-11h16" fill="#110f1b" stroke="#d5a05e" strokeWidth="1.6" />
      <path d="M35 18 17 9l10 13 7 1-20-2 13 9h10l3-9z" fill="#b47e43" />
      <path d="m15 7 16 8-8-2zm-3 13 18 3-9 2zM47 16h18v2H47z" fill="#ffe5a1" />
      <path d="M40 5 54 24 40 43 26 24Z" fill="#402133" stroke="#ffe2a1" strokeWidth="1.75" />
      <path d="M40 10 50 24 40 38 30 24Z" fill="#c93450" /><path d="M40 10 30 24h10l6-5z" fill="#ff856e" />
      <path d="m40 24 10 0-10 14Z" fill="#8a1938" /><path d="M40 15 37 24l3 8 3-8Z" fill="#fff2bf" />
    </svg>
  );
}

export function Nameplate({ children, className }) {
  return (
    <h2 className={cx('tower-nameplate', className)}>
      <span aria-hidden="true"><Finial className="title-wing" /></span>
      {children}
      <span aria-hidden="true"><Finial className="title-wing" right /></span>
    </h2>
  );
}
