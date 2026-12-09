// Menu editor (Hookah, Kitchen, Bar): category tabs on top, one compact row per dish.
// Everything is edited in place; adding a dish is one click and the cursor lands in its name.

import { useEffect, useMemo, useRef, useState } from 'react';
import { PhotoPicker } from './fields.jsx';

const emptyItem = (withPhotos) => (withPhotos ? { name: '', description: '', price: '', image: '' } : { name: '', description: '', price: '' });

// "3500" or "3 500" → "3,500 AMD"; anything else (e.g. "from 2,000 AMD") stays as typed
export function tidyPrice(v) {
  const s = String(v || '').trim();
  if (!/^\d[\d\s,.]*$/.test(s)) return s;
  const n = Number(s.replace(/[\s,.]/g, ''));
  return Number.isFinite(n) && n > 0 ? `${n.toLocaleString('en-US')} AMD` : s;
}

function DishRow({ noun, item, withPhotos, onChange, onRemove, onMove, onDuplicate, onMoveTo, canUp, canDown, categories, categoryIndex, badge, autoFocus }) {
  const nameRef = useRef(null);
  useEffect(() => {
    if (autoFocus) {
      nameRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      nameRef.current?.focus({ preventScroll: true });
    }
  }, [autoFocus]);
  const set = (k) => (e) => onChange({ ...item, [k]: e.target.value });

  return (
    <li className={`adm-dish${withPhotos ? ' has-photo' : ''}`}>
      {withPhotos && <PhotoPicker value={item.image || ''} onChange={(image) => onChange({ ...item, image })} label="Photo" />}
      <div className="adm-dish-main">
        {badge && <span className="adm-dish-badge">{badge}</span>}
        <div className="adm-dish-line">
          <input ref={nameRef} className="adm-input adm-dish-name" placeholder={`${noun[0].toUpperCase()}${noun.slice(1)} name`} value={item.name} onChange={set('name')} />
          <div className="adm-dish-tools">
            <button type="button" title="Move up" aria-label="Move up" disabled={!canUp} onClick={() => onMove(-1)}>
              ↑
            </button>
            <button type="button" title="Move down" aria-label="Move down" disabled={!canDown} onClick={() => onMove(1)}>
              ↓
            </button>
            <button type="button" title="Duplicate" aria-label="Duplicate" onClick={onDuplicate}>
              ⧉
            </button>
            <button type="button" title="Delete" aria-label="Delete" className="danger" onClick={onRemove}>
              ✕
            </button>
          </div>
        </div>
        <div className="adm-dish-line adm-dish-line--details">
          <input
            className="adm-input adm-dish-price"
            placeholder="Price"
            aria-label="Price"
            value={item.price || ''}
            onChange={set('price')}
            onBlur={(e) => onChange({ ...item, price: tidyPrice(e.target.value) })}
          />
          <input
            className="adm-input adm-dish-desc"
            placeholder="Description (optional)"
            aria-label="Description"
            value={item.description || ''}
            onChange={set('description')}
          />
        </div>
        {categories.length > 1 && (
          <select
            className="adm-dish-moveto"
            title="Move to another category"
            aria-label="Move to another category"
            value=""
            onChange={(e) => e.target.value !== '' && onMoveTo(Number(e.target.value))}
          >
            <option value="">Move to another category…</option>
            {categories.map((c, i) =>
              i === categoryIndex ? null : (
                <option key={i} value={i}>
                  {c.title || `Category ${i + 1}`}
                </option>
              )
            )}
          </select>
        )}
      </div>
    </li>
  );
}

export function MenuEditor({ value, onChange, withPhotos = false, noun = 'dish' }) {
  const cats = value.categories || [];
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState(null); // `${cat}:${index}` of the row to focus once
  const [undo, setUndo] = useState(null); // { text, restore }
  const cat = cats[Math.min(active, cats.length - 1)];
  const ci = Math.min(active, cats.length - 1);

  useEffect(() => {
    if (!undo) return undefined;
    const t = setTimeout(() => setUndo(null), 8000);
    return () => clearTimeout(t);
  }, [undo]);

  const setCats = (next) => onChange({ ...value, categories: next });
  const setCat = (i, c) => setCats(cats.map((x, j) => (j === i ? c : x)));
  const setItems = (i, items) => setCat(i, { ...cats[i], items });

  const addDish = (i, atTop = false) => {
    const items = cats[i].items || [];
    const next = atTop ? [emptyItem(withPhotos), ...items] : [...items, emptyItem(withPhotos)];
    setItems(i, next);
    setQuery('');
    setFocus(`${i}:${atTop ? 0 : next.length - 1}`);
  };
  const removeDish = (i, j) => {
    const items = cats[i].items;
    const gone = items[j];
    setItems(i, items.filter((_, k) => k !== j));
    setUndo({
      text: `Deleted “${gone.name || noun}”`,
      restore: (current) => {
        const list = [...(current[i]?.items || [])];
        list.splice(j, 0, gone);
        return current.map((c, k) => (k === i ? { ...c, items: list } : c));
      },
    });
  };
  const moveDish = (i, j, d) => {
    const items = [...cats[i].items];
    [items[j], items[j + d]] = [items[j + d], items[j]];
    setItems(i, items);
  };
  const duplicateDish = (i, j) => {
    const items = [...cats[i].items];
    items.splice(j + 1, 0, { ...items[j], name: `${items[j].name} (copy)` });
    setItems(i, items);
    setFocus(`${i}:${j + 1}`);
  };
  const moveDishTo = (i, j, to) => {
    const dish = cats[i].items[j];
    setCats(cats.map((c, k) => (k === i ? { ...c, items: c.items.filter((_, n) => n !== j) } : k === to ? { ...c, items: [...(c.items || []), dish] } : c)));
    setUndo({ text: `Moved “${dish.name || noun}” to ${cats[to].title}`, restore: () => cats });
  };

  const addCategory = () => {
    const c = { title: '', items: [emptyItem(withPhotos)], ...(withPhotos ? { image: '' } : {}) };
    setCats([...cats, c]);
    setActive(cats.length);
    setQuery('');
    setFocus('title');
  };
  const removeCategory = (i) => {
    const c = cats[i];
    const n = c.items?.length || 0;
    if (n && !window.confirm(`Delete the category “${c.title}” and its ${n} item${n === 1 ? '' : 's'}?`)) return;
    setCats(cats.filter((_, k) => k !== i));
    setActive(Math.max(0, i - 1));
    setUndo({ text: `Deleted category “${c.title || 'untitled'}”`, restore: () => cats });
  };
  const moveCategory = (i, d) => {
    const next = [...cats];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setCats(next);
    setActive(i + d);
  };

  const titleRef = useRef(null);
  useEffect(() => {
    if (focus === 'title') {
      titleRef.current?.focus();
      setFocus(null);
    }
  }, [focus]);

  // search across every category
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const out = [];
    cats.forEach((c, i) =>
      (c.items || []).forEach((it, j) => {
        if (`${it.name} ${it.description || ''} ${it.price || ''}`.toLowerCase().includes(q)) out.push({ i, j, it, cat: c.title });
      })
    );
    return out;
  }, [query, cats]);

  const row = (i, j, it, badge) => (
    <DishRow
      key={`${i}:${j}`}
      noun={noun}
      item={it}
      withPhotos={withPhotos}
      categories={cats}
      categoryIndex={i}
      badge={badge}
      canUp={j > 0}
      canDown={j < cats[i].items.length - 1}
      autoFocus={focus === `${i}:${j}`}
      onChange={(nv) => setItems(i, cats[i].items.map((x, k) => (k === j ? nv : x)))}
      onRemove={() => removeDish(i, j)}
      onMove={(d) => moveDish(i, j, d)}
      onDuplicate={() => duplicateDish(i, j)}
      onMoveTo={(to) => moveDishTo(i, j, to)}
    />
  );

  return (
    <div className="adm-menu">
      <div className="adm-menu-top">
        <label className="adm-field adm-menu-tab">
          <span className="adm-label">Tab name</span>
          <input className="adm-input" value={value.label || ''} onChange={(e) => onChange({ ...value, label: e.target.value })} />
        </label>
        <label className="adm-field adm-menu-search">
          <span className="adm-label">Find {/^[aeiou]/.test(noun) ? 'an' : 'a'} {noun}</span>
          <input className="adm-input" type="search" placeholder="Search all categories…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      {results ? (
        <div className="adm-menu-results">
          <p className="adm-hint">
            {results.length} result{results.length === 1 ? '' : 's'} for “{query.trim()}”.{' '}
            <button type="button" className="adm-link" onClick={() => setQuery('')}>
              Clear search
            </button>
          </p>
          <ul className="adm-dishes">{results.map(({ i, j, it, cat: title }) => row(i, j, it, title))}</ul>
        </div>
      ) : (
        <>
          <div className="adm-cat-tabs" role="tablist">
            {cats.map((c, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === ci} className={i === ci ? 'active' : ''} onClick={() => setActive(i)}>
                {c.title || 'Untitled'} <span className="adm-count">{c.items?.length || 0}</span>
              </button>
            ))}
            <button type="button" className="adm-cat-add" onClick={addCategory}>
              + Category
            </button>
          </div>

          {cat && (
            <section className="adm-cat">
              <div className="adm-cat-head">
                {withPhotos && (
                  <PhotoPicker value={cat.image || ''} onChange={(image) => setCat(ci, { ...cat, image })} label="Plate photo" title="Photo on the big plate for this category" />
                )}
                <label className="adm-field adm-cat-title">
                  <span className="adm-label">Category name</span>
                  <input ref={titleRef} className="adm-input" placeholder="e.g. Salads" value={cat.title} onChange={(e) => setCat(ci, { ...cat, title: e.target.value })} />
                </label>
                <div className="adm-cat-tools">
                  <button type="button" title="Move category left" disabled={ci === 0} onClick={() => moveCategory(ci, -1)}>
                    ←
                  </button>
                  <button type="button" title="Move category right" disabled={ci === cats.length - 1} onClick={() => moveCategory(ci, 1)}>
                    →
                  </button>
                  <button type="button" className="danger" title="Delete this category" onClick={() => removeCategory(ci)}>
                    Delete category
                  </button>
                </div>
              </div>

              <div className="adm-dishes-head">
                <span>
                  {cat.items?.length || 0} item{cat.items?.length === 1 ? '' : 's'} in {cat.title || 'this category'}
                </span>
                <button type="button" className="primary" onClick={() => addDish(ci, true)}>
                  + Add {noun}
                </button>
              </div>
              <ul className="adm-dishes">{(cat.items || []).map((it, j) => row(ci, j, it))}</ul>
              <button type="button" className="adm-add adm-add-big" onClick={() => addDish(ci)}>
                + Add {noun} to {cat.title || 'this category'}
              </button>
              <p className="adm-hint">
                Prices: type just the number (e.g. 3500) and it becomes “3,500 AMD”. Leave the price empty for things listed without one.
                {withPhotos && ' Dishes with a photo show as picture cards; the others are listed by name.'}
              </p>
            </section>
          )}
          {!cats.length && (
            <button type="button" className="adm-add adm-add-big" onClick={addCategory}>
              + Add the first category
            </button>
          )}
        </>
      )}

      {undo && (
        <div className="adm-undo" role="status">
          <span>{undo.text}</span>
          <button
            type="button"
            onClick={() => {
              setCats(undo.restore(cats));
              setUndo(null);
            }}
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
