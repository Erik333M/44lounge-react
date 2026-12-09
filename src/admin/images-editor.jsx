// "All images": every picture on the site in one place, grouped by page, each with a plain description.
// Click a picture to replace it (upload or library); "Show" opens that page in the preview.

import { useMemo, useState } from 'react';
import { PhotoPicker } from './fields.jsx';
import { removeDarkBackground } from './image-tools.js';

// sets a value deep inside the content, copying objects and lists on the way (lists stay lists)
function setIn(obj, [k, ...rest], value) {
  const next = rest.length ? setIn(obj?.[k] ?? (typeof rest[0] === 'number' ? [] : {}), rest, value) : value;
  if (Array.isArray(obj)) return obj.map((x, i) => (i === k ? next : x));
  return { ...obj, [k]: next };
}

// Every image in the content, as { group, label, path, value, page }
function collect(c) {
  const out = [];
  const add = (group, label, path, value, page) => out.push({ group, label, path, value: value || '', page });

  add('Header', 'Logo picture (empty = the neon text logo)', ['header', 'logo', 'image'], c.header?.logo?.image, '/about');

  const h = c.home || {};
  add('Home', 'Hero photo (appears after the 44)', ['home', 'hero', 'image'], h.hero?.image, '/');
  (h.marquee?.images || []).forEach((v, i) => add('Home', `Moving words · photo ${i + 1}`, ['home', 'marquee', 'images', i], v, '/'));
  add('Home', 'Big statement background', ['home', 'statement', 'image'], h.statement?.image, '/');
  (h.worlds?.items || []).forEach((w, i) => add('Home', `Three menus · ${w.title || `card ${i + 1}`}`, ['home', 'worlds', 'items', i, 'image'], w.image, '/'));
  (h.gallery?.photos || []).forEach((v, i) => add('Home', `Photo strip · photo ${i + 1}`, ['home', 'gallery', 'photos', i], v, '/'));

  (c.about?.images || []).forEach((v, i) => add('About', `About photo ${i + 1}`, ['about', 'images', i], v, '/about'));
  add('Visit', 'Photo on the map card', ['visit', 'image'], c.visit?.image, '/visit');

  (c.menu?.kitchen?.categories || []).forEach((cat, i) => {
    const g = `Kitchen · ${cat.title || `category ${i + 1}`}`;
    if ('image' in cat) add(g, 'Plate photo (category carousel)', ['menu', 'kitchen', 'categories', i, 'image'], cat.image, '/menu/kitchen');
    (cat.items || []).forEach((it, j) =>
      add(g, it.name || `dish ${j + 1}`, ['menu', 'kitchen', 'categories', i, 'items', j, 'image'], it.image, '/menu/kitchen')
    );
  });
  return out;
}

export function ImagesEditor({ draft, onChange, onShowPage }) {
  const [q, setQ] = useState('');
  const [missingOnly, setMissingOnly] = useState(false);
  const all = useMemo(() => collect(draft), [draft]);

  const needle = q.trim().toLowerCase();
  const shown = all.filter((x) => (!missingOnly || !x.value) && (!needle || `${x.group} ${x.label}`.toLowerCase().includes(needle)));
  const groups = [];
  shown.forEach((x) => {
    const g = groups.find((y) => y.name === x.group);
    g ? g.items.push(x) : groups.push({ name: x.group, items: [x] });
  });
  const missing = all.filter((x) => !x.value).length;

  return (
    <div className="adm-object">
      <p className="adm-hint">
        Every picture on the site. Click a picture to replace it: upload a new one or choose one already on the site. Changes show in the
        preview right away and go live when you save.
      </p>
      <div className="adm-tr-bar">
        <input className="adm-input" type="search" placeholder="Find a picture, e.g. “burger” or “about”…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="adm-check">
          <input type="checkbox" checked={missingOnly} onChange={(e) => setMissingOnly(e.target.checked)} />
          Without a picture ({missing})
        </label>
        <span className="adm-tr-progress">{all.length} places</span>
      </div>

      <div className="adm-img-groups">
        {groups.map((g) => (
          <section className="adm-img-group" key={g.name}>
            <h3>{g.name}</h3>
            <div className="adm-img-grid">
              {g.items.map((x) => (
                <div className="adm-img-card" key={x.path.join('.')}>
                  <PhotoPicker
                    size={x.path[1] === 'logo' ? 'wide' : 'large'}
                    value={x.value}
                    label={x.label}
                    empty="+ Add picture"
                    prepare={x.path[1] === 'logo' ? (file) => removeDarkBackground(file) : undefined}
                    onChange={(v) => onChange(setIn(draft, x.path, v))}
                  />
                  <p>{x.label}</p>
                  <button type="button" className="adm-link" onClick={() => onShowPage(x.page)}>
                    Show page in preview →
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
        {!shown.length && <p className="adm-hint">No pictures match.</p>}
      </div>
    </div>
  );
}
