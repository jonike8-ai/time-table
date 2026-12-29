// Поиск постеров: аниме на Shikimori, остальное на Кинопоиске (неофициальное API)
const SHIKI = 'https://shikimori.io';
const KP = 'https://kinopoiskapiunofficial.tech';

document.head.append(Object.assign(document.createElement('style'), {textContent: `
.found{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.found button{display:flex;flex-direction:column;gap:4px;padding:4px;background:#fffaf2;color:var(--ink);border:1px solid #b89f86;font-size:12px}
.found img{width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:6px}`}));

async function getJson(url, headers) {
  const r = await fetch(url, {headers});
  if (r.status === 401 || r.status === 402) throw new Error('Ключ Кинопоиска не принят или исчерпан дневной лимит.');
  if (!r.ok) throw new Error('Сервис ответил ошибкой ' + r.status);
  return r.json();
}

async function searchShiki(text) {
  const list = await getJson(`${SHIKI}/api/animes?limit=9&search=${encodeURIComponent(text)}`);
  return list.map(a => ({
    name: a.russian || a.name,
    year: (a.aired_on || '').slice(0, 4),
    poster: SHIKI + a.image.original,
    link: SHIKI + a.url,
    about: async () => ((await getJson(`${SHIKI}/api/animes/${a.id}`)).description || '').replace(/\[[^\]]*\]/g, '')
  }));
}

async function searchKinopoisk(text) {
  const {data, error} = await db.from('app_keys').select('value').eq('name', 'kinopoisk');
  if (error || !data.length) throw new Error('Ключ Кинопоиска не найден в таблице app_keys.');
  const res = await getJson(`${KP}/api/v2.1/films/search-by-keyword?keyword=${encodeURIComponent(text)}`, {'X-API-KEY': data[0].value});
  return (res.films || []).slice(0, 9).map(f => ({
    name: f.nameRu || f.nameEn,
    year: f.year && f.year !== 'null' ? f.year : '',
    poster: f.posterUrlPreview || f.posterUrl,
    link: `https://www.kinopoisk.ru/film/${f.filmId}/`,
    about: async () => (await getJson(`${KP}/api/v2.2/films/${f.filmId}`, {'X-API-KEY': data[0].value})).description || f.description || ''
  }));
}

// Поля формы передаются из редактора
function posterSearch(name, kind, poster, link, about) {
  const box = h('div', {});
  const button = h('button', {type: 'button', class: 'ghost', onclick: async () => {
    const text = name.value.trim();
    if (!text) return box.replaceChildren(h('p', {}, 'Сначала впишите название.'));
    const anime = kind.value === 'anime';
    box.replaceChildren(h('p', {}, 'Ищу…'));
    button.disabled = true;
    try {
      const list = await (anime ? searchShiki : searchKinopoisk)(text);
      box.replaceChildren(list.length ? h('div', {class: 'found'}, list.map(x =>
        h('button', {type: 'button', onclick: async () => {
          name.value = x.name;
          poster.value = x.poster;
          if (!link.value) link.value = x.link;
          box.replaceChildren(h('p', {}, 'Постер выбран. Не забудьте нажать «Сохранить».'));
          if (!about.value) {
            const description = await x.about().catch(() => '');
            if (!about.value) about.value = description.slice(0, 3000);
          }
        }}, h('img', {src: x.poster, alt: '', referrerpolicy: 'no-referrer'}), h('span', {}, x.year ? `${x.name} (${x.year})` : x.name))
      )) : h('p', {}, 'Ничего не нашлось. Попробуйте другое название.'));
    } catch (e) {
      box.replaceChildren(h('p', {}, 'Поиск не удался: ' + e.message));
    } finally {
      button.disabled = false;
    }
  }}, '🔍 Найти постер по названию');
  return h('div', {}, h('p', {}, button), box);
}
