import { useState } from 'react';
import { PhotoPicker } from './fields.jsx';
import { removeDarkBackground } from './image-tools.js';

// Header section: everything in the bar at the top of every page (logo, link names, booking button,
// what is shown, and its colors). Colors left on "Default" follow the site's colors (Design → Colors).

const COLORS = [
  ['background', 'Background', 'Behind the header once the page is scrolled (at the top it stays see-through)'],
  ['links', 'Links', 'Home, Menu, About, Visit'],
  ['activeLink', 'Current page / hover', 'The link of the page you are on, and links under the mouse'],
  ['logoText', 'Logo text', 'The words after the number, e.g. “LOUNGE”'],
  ['logoGlow', 'Logo neon glow', 'The glow around the number, e.g. “44”'],
  ['buttons', 'Buttons', '“Book a table”, the menu button on phones, the selected language'],
  ['buttonText', 'Button text', 'Text on those buttons'],
];

const SHOW = [
  ['showStatus', 'Open now / Closed now'],
  ['showLanguages', 'Language switch (EN / ՀԱՅ / РУ)'],
  ['showBookButton', '“Book a table” button'],
];

const LINKS = [
  ['home', 'Home'],
  ['menu', 'Menu'],
  ['about', 'About'],
  ['visit', 'Visit'],
];

const hexOk = (v) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v || '');
const full = (v) => (v.length === 4 ? `#${v.slice(1).split('').map((c) => c + c).join('')}` : v);

function ColorRow({ label, hint, value, fallback, onChange }) {
  const set = !!value;
  return (
    <div className="adm-color">
      <input type="color" value={hexOk(value) ? full(value) : hexOk(fallback) ? full(fallback) : '#000000'} onChange={(e) => onChange(e.target.value)} />
      <div className="adm-color-text">
        <label className="adm-label">{label}</label>
        <p className="adm-hint">{hint}</p>
      </div>
      <input
        className={`adm-input adm-hex${!value || hexOk(value) ? '' : ' invalid'}`}
        value={value}
        placeholder="Default"
        onChange={(e) => onChange(e.target.value.trim())}
      />
      <button type="button" disabled={!set} onClick={() => onChange('')} title="Use the site's own color">
        Default
      </button>
    </div>
  );
}

export function HeaderEditor({ draft, onChange }) {
  const general = draft.general;
  const header = draft.header || {};
  const colors = header.colors || {};
  const setGeneral = (patch) => onChange({ ...draft, general: { ...general, ...patch } });
  const setHeader = (patch) => onChange({ ...draft, header: { ...header, ...patch } });
  const [num, ...rest] = String(general.brand || '').split(' ');
  const themeColors = draft.theme?.colors || {};
  const logo = header.logo || {};
  const setLogo = (patch) => setHeader({ logo: { ...logo, ...patch } });
  // "Picture" stays selected while no picture is uploaded yet
  const [pictureMode, setPictureMode] = useState(!!logo.image);
  const usePicture = pictureMode || !!logo.image;
  const [removeDark, setRemoveDark] = useState(true);
  const fallbacks = { links: themeColors.muted, activeLink: themeColors.text, logoText: themeColors.text, logoGlow: themeColors.accent, buttons: themeColors.accent, background: themeColors.background };

  return (
    <div className="adm-object adm-header-editor">
      <fieldset className="adm-group">
        <legend>Logo</legend>
        <div className="adm-seg adm-logo-mode" role="radiogroup" aria-label="Logo type">
          <button type="button" role="radio" aria-checked={!usePicture} className={!usePicture ? 'active' : ''} onClick={() => (setLogo({ image: '' }), setPictureMode(false))}>
            Text (neon)
          </button>
          <button type="button" role="radio" aria-checked={usePicture} className={usePicture ? 'active' : ''} onClick={() => setPictureMode(true)}>
            Picture
          </button>
        </div>

        {usePicture ? (
          <>
            <div className="adm-logo-picture">
              <PhotoPicker
                size="wide"
                value={logo.image || ''}
                onChange={(image) => {
                  // a first picture starts large enough to read (detailed pictures need the height); sizes stay adjustable
                  setLogo(logo.image || !image ? { image } : { image, height: 64, mobileHeight: 52 });
                  if (!image) setPictureMode(false);
                }}
                label="Logo picture"
                empty="+ Upload logo"
                prepare={removeDark ? (file) => removeDarkBackground(file) : undefined}
              />
              <label className="adm-check">
                <input type="checkbox" checked={removeDark} onChange={(e) => setRemoveDark(e.target.checked)} />
                Remove dark background when uploading
              </label>
              <p className="adm-hint">
                For logos on black (like a photo of the sign): the black becomes see-through and the lights keep glowing, so the logo blends
                into the header. Untick it for logos that already have a transparent background. The header is 72 px tall, so up to 72 px fits.
              </p>
            </div>
            <div className="adm-two-cols">
              <label className="adm-field">
                <span className="adm-label">Size on computers: {Number(logo.height) || 52} px</span>
                <input type="range" min="28" max="72" value={Number(logo.height) || 52} onChange={(e) => setLogo({ height: Number(e.target.value) })} />
              </label>
              <label className="adm-field">
                <span className="adm-label">Size on phones: {Number(logo.mobileHeight) || 40} px</span>
                <input type="range" min="24" max="64" value={Number(logo.mobileHeight) || 40} onChange={(e) => setLogo({ mobileHeight: Number(e.target.value) })} />
              </label>
            </div>
            <label className="adm-field">
              <span className="adm-label">Name (for search engines, screen readers and the browser tab)</span>
              <input className="adm-input" value={general.brand} onChange={(e) => setGeneral({ brand: e.target.value })} />
            </label>
          </>
        ) : (
          <>
            <div className="adm-logo-preview" style={{ '--glow': colors.logoGlow || themeColors.accent, color: colors.logoText || undefined }}>
              <b>{num}</b> {rest.join(' ')}
            </div>
            <label className="adm-field">
              <span className="adm-label">Name</span>
              <input className="adm-input" value={general.brand} onChange={(e) => setGeneral({ brand: e.target.value })} />
            </label>
            <p className="adm-hint">The first word glows like a neon sign (e.g. “44”). The name is also used in the footer and the browser tab.</p>
          </>
        )}
      </fieldset>

      <fieldset className="adm-group">
        <legend>Menu links</legend>
        <div className="adm-two-cols">
          {LINKS.map(([k, label]) => (
            <label className="adm-field" key={k}>
              <span className="adm-label">{label}</span>
              <input className="adm-input" value={general.nav?.[k] || ''} onChange={(e) => setGeneral({ nav: { ...general.nav, [k]: e.target.value } })} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="adm-group">
        <legend>Button</legend>
        <label className="adm-field">
          <span className="adm-label">“Book a table” button text</span>
          <input className="adm-input" value={general.reserveLabel} onChange={(e) => setGeneral({ reserveLabel: e.target.value })} />
        </label>
        <p className="adm-hint">The same button appears across the site (hero, footer, Visit page), so this changes all of them.</p>
      </fieldset>

      <fieldset className="adm-group">
        <legend>Show in the header</legend>
        {SHOW.map(([k, label]) => (
          <label className="adm-check" key={k}>
            <input type="checkbox" checked={header[k] !== false} onChange={(e) => setHeader({ [k]: e.target.checked })} />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className="adm-group">
        <legend>Header colors</legend>
        <p className="adm-hint">“Default” uses the site’s own colors from Design → Colors. Scroll the preview to see the header background.</p>
        {COLORS.map(([k, label, hint]) => (
          <ColorRow
            key={k}
            label={label}
            hint={hint}
            value={colors[k] || ''}
            fallback={fallbacks[k]}
            onChange={(val) => setHeader({ colors: { ...colors, [k]: val } })}
          />
        ))}
      </fieldset>
    </div>
  );
}
