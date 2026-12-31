const db = supabase.createClient(CONFIG.url, CONFIG.key);
const KINDS = {film:'Фильм', anime:'Аниме', series:'Сериал', cartoon:'Мультик', show:'Шоу'};
const STATUS = {planned:'Планируем', watching:'Смотрим', watched:'Просмотрено', dropped:'Брошено'};
const DAYS = ['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
const app = document.getElementById('app'), dlg = document.getElementById('dlg');
let me, S = {profiles:[], titles:[], ratings:[], themes:[], schedule:[]};
let tab = 'week', week = monday(new Date()), filter = {kind:'', status:'', q:''};

// Элементы создаются без innerHTML, поэтому текст из базы не может стать кодом
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k.startsWith('on')) e[k] = v;
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
  return e;
}
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null;
function monday(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const short = d => d.toLocaleDateString('ru-RU', {day:'numeric', month:'short'});
const todayNum = () => (new Date().getDay() + 6) % 7 + 1;
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- Тоби ---------- */
const toby = document.getElementById('toby'), dog = document.getElementById('dog'), bubble = document.getElementById('bubble');
const dogImg = dog.querySelector('img');
dogImg.src = 'toby-idle.webp';
const anims = {wave: 3825, sleep: 4050, joy: 2520, snack: 1980, goose: 3650, glasses: 3495, note: 3630, facepalm: 3045, paw: 2765, santa: 3620}; // длительность, мс
const files = {};
for (const n in anims) files[n] = fetch(`toby-${n}.webp`).then(r => r.blob());
let animTimer, animUrl, current = 'idle', sleepTimer;

function rest() {
  clearTimeout(animTimer);
  current = 'idle';
  dogImg.src = 'toby-idle.webp';
}
async function play(name) {
  current = name;
  const blob = await files[name];
  if (current !== name) return; // пока грузилось, Тоби переключили
  clearTimeout(animTimer);
  URL.revokeObjectURL(animUrl);
  animUrl = URL.createObjectURL(blob);
  dogImg.src = animUrl;
  animTimer = setTimeout(rest, anims[name]);
}
const wave = () => play('wave');

function waitSleep() {
  if (current === 'sleep') rest();
  clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => play('sleep'), 7000);
}
['pointerdown', 'keydown', 'scroll'].forEach(e => document.addEventListener(e, waitSleep, {passive: true}));
waitSleep();
let hush;
function say(text, move = 'tilt', emoji) {
  if (emoji === '🐾') wave();
  if (emoji === '❤️' || emoji === '🎉') play('joy');
  if (emoji === '🍿') play('snack');
  if (emoji === '🧸') play('goose');
  if (emoji === '🎬') play('glasses');
  if (emoji === '📝') play('note');
  if (emoji === '🙈') play('facepalm');
  if (emoji === '✋') play('paw');
  if (emoji === '🎄') play('santa');
  if (dlg.open) dlg.append(toby);
  toby.hidden = false; toby.classList.add('talk'); bubble.textContent = text; bubble.hidden = false;
  dog.className = ''; void dog.offsetWidth; dog.className = move;
  clearTimeout(hush); hush = setTimeout(() => { bubble.hidden = true; toby.classList.remove('talk'); }, 4500);
  if (emoji) burst(emoji);
  if (emoji) window.ambientPulse?.();
}
function burst(emoji) {
  const r = dog.getBoundingClientRect(), box = dlg.open ? dlg : document.getElementById('fx');
  const cx = r.left + r.width / 2, cy = r.top + r.height * 0.5; // центр Тоби
  const count = 9;
  for (let i = 0; i < count; i++) {
    const angle = Math.PI + Math.PI * i / (count - 1); // полукруг: слева, сверху, справа
    const dist = r.width * 0.65 + Math.random() * 25;
    const x = Math.cos(angle) * dist, y = Math.sin(angle) * dist - 20;
    const p = h('span', {class:'p', style:`left:${cx - 13}px;top:${cy - 18}px;--x:${x}px;--y:${y}px;animation-delay:${i * 50}ms`}, emoji);
    box.append(p); setTimeout(() => p.remove(), 2200);
  }
}
dog.onclick = () => {
  const watching = S.titles.filter(t => t.status === 'watching' || t.status === 'planned');
  const lines = ['Гав! Я за хрумки и газяву отвечаю', 'Принесите вкусняшки', 'Ещё одну серию? Я не против', 'Я всё вижу: кто-то не поставил оценку', 'Как-то мало игрушек на кровати'];
  if (watching.length && Math.random() < .5) return say(`Тоби советует: «${pick(watching).name}»`, '', '🎬');
  const line = pick(lines);
  if (line === 'Принесите вкусняшки') return say(line, '', '🍿');
  if (line === 'Ещё одну серию? Я не против') return say(line, '', '🎉');
  if (line === 'Гав! Я за хрумки и газяву отвечаю') return say(line, '', '🍿');
  if (line === 'Я всё вижу: кто-то не поставил оценку') return say(line, '', '✋');
  if (line === 'Как-то мало игрушек на кровати') return say(line, '', '🧸');
  say(line, '', '🐾');
};
function greet() {
  const nicks = {
    'avatar-him.png': 'Папа',
    'avatar-her.png': 'Мама'
  };
  const nick = nicks[me.avatar] || me.name;
  const theme = S.themes.find(t => t.day === todayNum());
  const d = new Date();
  const holiday = (d.getMonth() === 11 && d.getDate() >= 25) || (d.getMonth() === 0 && d.getDate() <= 10);
  const hello = holiday ? `С наступающим, ${nick}!` : `Привет, ${nick}!`;
  const text = `${d.getMonth() === 0 && holiday ? `С Новым годом, ${nick}!` : hello} Сегодня у нас: ${theme ? theme.label : 'что захотим'}`;
  say(text, '', holiday ? '🎄' : '🐾');
}
function onScore(n) {
  if (n >= 9) say('Шедевр! Гав-гав!', '', '❤️');
  else if (n >= 7) say('Хорошо зашло, одобряю', '', '🐾');
  else if (n >= 5) say('Ну, под вкусняшки сойдёт', 'tilt', '🍿');
  else say('Фу. Лучше бы погуляли', '', '🙈');
}

/* ---------- Данные ---------- */
async function q(req) {
  const {data, error} = await req;
  if (error) { say('Ой, не получилось. ' + error.message, 'shake'); throw error; }
  return data;
}
async function load() {
  const [profiles, titles, ratings, themes, schedule] = await Promise.all([
    q(db.from('profiles').select()), q(db.from('titles').select().order('created_at', {ascending:false})),
    q(db.from('ratings').select()), q(db.from('day_themes').select().order('day')),
    q(db.from('schedule').select().eq('week_start', iso(week)))
  ]);
  S = {profiles, titles, ratings, themes, schedule};
}
async function refresh() { await load(); render(); }

/* ---------- Экраны ---------- */
function loginScreen() {
  const email = h('input', {type:'email', required:true, autocomplete:'username'});
  const pass = h('input', {type:'password', required:true, autocomplete:'current-password'});
  const err = h('p', {role:'alert'});
  app.replaceChildren(h('img', {class:'banner', src:'banner.jpg', alt:''}), h('h1', {}, 'Вход'),
    h('form', {class:'card', onsubmit: async ev => {
      ev.preventDefault(); err.textContent = 'Входим…';
      const {error} = await db.auth.signInWithPassword({email:email.value.trim(), password:pass.value});
      if (error) { err.textContent = 'Не получилось: ' + error.message; say('Не узнаю тебя. Проверь почту и пароль.', 'shake'); }
      else start();
    }}, h('label', {}, 'Почта'), email, h('label', {}, 'Пароль'), pass, h('p', {}, h('button', {}, 'Войти')), err));
}
function render() {
  const tabBtn = (id, text) => h('button', {class: tab === id ? 'on' : '', onclick: () => { tab = id; render(); }}, text);
  app.replaceChildren(
    h('header', {}, h('h1', {}, 'IvanDaDaria'),
      S.profiles.map(p => h('img', {class:'ava', src:p.avatar, alt:p.name, title:p.name})),
      h('button', {class:'ghost', onclick: async () => { await db.auth.signOut(); toby.hidden = true; loginScreen(); }}, 'Выйти')),
    h('nav', {}, tabBtn('week', 'Неделя'), tabBtn('list', 'Все просмотры')),
    tab === 'week' ? weekView() : listView());
}
function weekView() {
  const go = async n => { week = addDays(week, n * 7); await refresh(); };
  const current = iso(week) === iso(monday(new Date()));
  return h('div', {},
    h('div', {class:'row week-nav'},
      h('button', {class:'ghost', onclick: () => go(-1), 'aria-label':'Прошлая неделя'}, '←'),
      h('b', {}, `${short(week)} – ${short(addDays(week, 6))}`),
      h('button', {class:'ghost', onclick: () => go(1), 'aria-label':'Следующая неделя'}, '→')),
    DAYS.map((name, i) => {
      const day = i + 1, theme = S.themes.find(t => t.day === day);
      const items = S.schedule.filter(s => s.day === day);
      return h('section', {class:'card day' + (current && day === todayNum() ? ' today' : '')},
        h('div', {class:'row'},
          h('h2', {class:'grow'}, name, h('small', {}, short(addDays(week, i)))),
          h('button', {class:'theme', title:'Изменить тему', onclick: () => editTheme(day, theme)}, theme ? theme.label : 'Тема'),
          h('button', {onclick: () => pickForDay(day), 'aria-label':`Добавить: ${name}`}, '+')),
        items.length ? h('div', {class:'grid'}, items.map(s => tile(S.titles.find(t => t.id === s.title_id), s))) : null);
    }));
}
function tile(t, slot) {
  if (!t) return null;
  const url = safeUrl(t.poster_url), link = safeUrl(t.link);
  const marks = S.profiles.map(p => {
    const r = S.ratings.find(r => r.title_id === t.id && r.user_id === p.id);
    return h('span', {class:'row'}, h('img', {class:'ava sm', src:p.avatar, alt:p.name}), r && r.score ? `${r.score}/10` : '—');
  });
  return h('article', {class:'item'},
    h('button', {class:'poster', onclick: () => viewer(t), 'aria-label':`Открыть: ${t.name}`}, url ? h('img', {src:url, alt:t.name, loading:'lazy', referrerpolicy:'no-referrer'}) : t.name),
    h('div', {class:'meta'}, h('b', {}, t.name), h('span', {}, `${KINDS[t.kind]} · ${STATUS[t.status]}`),
      h('div', {class:'row'}, marks),
      link ? h('a', {href:link, target:'_blank', rel:'noopener'}, 'Смотреть ↗') : null,
      slot ? h('button', {class:'link-btn', onclick: async () => { await q(db.from('schedule').delete().eq('id', slot.id)); await refresh(); say('Убрал из расписания.', '', '📝'); }}, 'Убрать из дня') : null));
}
const options = (map, value, any) => [any ? h('option', {value:''}, any) : null,
  ...Object.entries(map).map(([k, v]) => h('option', {value:k, selected: k === value}, v))];
function listView() {
  const grid = h('div', {});
  const draw = () => {
    const list = S.titles.filter(t => (!filter.kind || t.kind === filter.kind) && (!filter.status || t.status === filter.status)
      && t.name.toLowerCase().includes(filter.q.toLowerCase()));
    grid.replaceChildren(list.length ? h('div', {class:'grid'}, list.map(t => tile(t)))
      : h('p', {class:'card'}, 'Тут пусто. Тоби ждёт, что вы что-нибудь добавите.'));
  };
  draw();
  return h('div', {},
    h('p', {class:'row'}, h('button', {onclick: () => editor()}, '+ Добавить'), h('button', {class:'ghost', onclick: backup}, 'Сохранить копию')),
    h('div', {class:'row'},
      h('select', {class:'grow', style:'flex:1', 'aria-label':'Тип', onchange: e => { filter.kind = e.target.value; draw(); }}, options(KINDS, filter.kind, 'Все типы')),
      h('select', {style:'flex:1', 'aria-label':'Статус', onchange: e => { filter.status = e.target.value; draw(); }}, options(STATUS, filter.status, 'Все статусы'))),
    h('p', {}, h('input', {type:'search', placeholder:'Поиск по названию', value:filter.q, oninput: e => { filter.q = e.target.value; draw(); }})),
    grid);
}

/* ---------- Окна ---------- */
function open(...kids) { document.body.append(toby); dlg.replaceChildren(...kids.filter(Boolean)); if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('close', () => document.body.append(toby));
const closeBtn = () => h('button', {type:'button', class:'ghost', onclick: () => dlg.close()}, 'Закрыть');
function viewer(t) {
  const url = safeUrl(t.poster_url), link = safeUrl(t.link);
  const reviews = S.profiles.map(p => {
    const r = S.ratings.find(r => r.title_id === t.id && r.user_id === p.id);
    return h('div', {class:'review'}, h('img', {class:'ava', src:p.avatar, alt:''}),
      h('div', {class:'grow'}, h('div', {class:'row'}, h('b', {class:'grow'}, p.name), h('span', {class:'score'}, r && r.score ? `★ ${r.score}/10` : 'без оценки')),
        h('p', {class:'text'}, r && r.comment || 'Комментария пока нет.')));
  });
  open(
    url ? h('img', {class:'cover', src:url, alt:'', referrerpolicy:'no-referrer'}) : null,
    h('h2', {}, t.name), h('p', {class:'tags'}, `${KINDS[t.kind]} · ${STATUS[t.status]}`),
    h('p', {class:'text'}, t.description || 'Описания пока нет. Добавить можно через «Редактировать».'),
    link ? h('p', {}, h('a', {class:'watch', href:link, target:'_blank', rel:'noopener'}, 'Смотреть ↗')) : null,
    h('h2', {}, 'Оценки и комментарии'), ...reviews,
    h('p', {class:'row'}, h('button', {onclick: () => editor(t)}, 'Редактировать'), closeBtn()));
  dlg.scrollTop = 0;
}
function editor(t, day) {
  const mine = t && S.ratings.find(r => r.title_id === t.id && r.user_id === me.id);
  let score = mine ? mine.score : null;
  const name = h('input', {required:true, value: t ? t.name : '', maxlength:200});
  const kind = h('select', {}, options(KINDS, t ? t.kind : 'anime'));
  const status = h('select', {}, options(STATUS, t ? t.status : 'planned'));
  const poster = h('input', {type:'url', value: t && t.poster_url || '', placeholder:'https://…'});
  const link = h('input', {type:'url', value: t && t.link || '', placeholder:'https://…'});
  const comment = h('textarea', {rows:3}, mine && mine.comment || '');
  const about = h('textarea', {rows:5, maxlength:3000}, t && t.description || '');
  const scores = h('div', {class:'scores'});
  const drawScores = () => scores.replaceChildren(...Array.from({length:10}, (_, i) =>
    h('button', {type:'button', class: score === i + 1 ? 'on' : '', onclick: () => { score = score === i + 1 ? null : i + 1; drawScores(); if (score) onScore(score); }}, String(i + 1))));
  drawScores();
  const save = h('button', {}, 'Сохранить');
  open(h('form', {onsubmit: async ev => {
    ev.preventDefault();
    if (!name.value.trim()) return;
    save.disabled = true;
    try {
      const row = {name:name.value.trim(), kind:kind.value, status:status.value, poster_url:poster.value.trim() || null, link:link.value.trim() || null, description:about.value.trim() || null};
      const saved = t ? await q(db.from('titles').update(row).eq('id', t.id).select().single())
                      : await q(db.from('titles').insert(row).select().single());
      t = saved; // повторное нажатие после ошибки не создаст дубль
      if (score || comment.value.trim() || mine)
        await q(db.from('ratings').upsert({title_id:saved.id, user_id:me.id, score, comment:comment.value.trim() || null, updated_at:new Date().toISOString()}));
      if (day) await q(db.from('schedule').upsert({week_start:iso(week), day, title_id:saved.id}, {onConflict:'week_start,day,title_id', ignoreDuplicates:true}));
      await refresh();
      if (day) dlg.close(); else viewer(saved);
      if (saved.status === 'watched') say(`«${saved.name}» досмотрели. Ура!`, '', '🎉');
      else if (saved.status === 'dropped') say('Бросаем? Ну и правильно.', 'shake');
      else say('Записал!', '', '📝');
    } finally { save.disabled = false; }
  }},
    h('h2', {}, t ? t.name : 'Новое произведение'),
    h('label', {}, 'Название'), name, h('label', {}, 'Описание'), about, h('label', {}, 'Тип'), kind, h('label', {}, 'Статус'), status,
    h('label', {}, 'Ссылка на постер (адрес картинки)'), poster, posterSearch(name, kind, poster, link, about), h('label', {}, 'Ссылка, где смотреть'), link,
    h('label', {}, 'Моя оценка'), scores, h('label', {}, 'Мой комментарий'), comment,
    h('p', {class:'row'}, save, t ? h('button', {type:'button', class:'ghost', onclick: () => viewer(t)}, 'Назад') : closeBtn(),
      t ? h('button', {type:'button', class:'link-btn', onclick: async () => {
        if (!confirm(`Удалить «${t.name}» вместе с оценками обоих?`)) return;
        await q(db.from('titles').delete().eq('id', t.id)); dlg.close(); await refresh(); say('Удалил.', '', '📝');;
      }}, 'Удалить') : null)));
}
function pickForDay(day) {
  const busy = S.schedule.filter(s => s.day === day).map(s => s.title_id);
  const free = S.titles.filter(t => !busy.includes(t.id));
  const sel = h('select', {}, free.map(t => h('option', {value:t.id}, `${t.name} (${KINDS[t.kind]})`)));
  open(h('h2', {}, DAYS[day - 1]),
    h('p', {}, h('button', {onclick: () => editor(null, day)}, '+ Новое произведение')),
    free.length ? h('div', {}, h('label', {}, 'Или из списка'), sel, h('p', {}, h('button', {onclick: async () => {
      await q(db.from('schedule').insert({week_start:iso(week), day, title_id:sel.value}));
      dlg.close(); await refresh(); say('Поставил в расписание!', '', '📝');
    }}, 'Добавить'))) : null,
    closeBtn());
}
async function editTheme(day, theme) {
  const label = (prompt(`Тема дня: ${DAYS[day - 1]}`, theme ? theme.label : '') || '').trim();
  if (!label) return;
  await q(db.from('day_themes').update({label}).eq('day', day)); await refresh(); say('Новая тема принята.', '', '📝');
}
async function backup() {
  const [titles, ratings, schedule, day_themes] = await Promise.all(['titles','ratings','schedule','day_themes'].map(n => q(db.from(n).select())));
  const a = h('a', {href: URL.createObjectURL(new Blob([JSON.stringify({titles, ratings, schedule, day_themes}, null, 2)], {type:'application/json'})), download:`anime-day-${iso(new Date())}.json`});
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); say('Копию закопал в загрузках.', 'jump', '🦴');
}

/* ---------- Запуск ---------- */
async function start() {
  try {
    const {data:{session}} = await db.auth.getSession();
    if (!session) return loginScreen();
    await load();
    me = S.profiles.find(p => p.id === session.user.id);
    if (!me) { await db.auth.signOut(); loginScreen(); return say('Тебя нет в списке своих. Выполни users.sql в Supabase.', 'shake'); }
    render(); greet();
  } catch (e) {
    console.error(e);
    app.replaceChildren(h('div', {class:'card'}, h('p', {}, 'Нет связи с базой. Проверьте интернет и проект Supabase (не на паузе ли он).'), h('button', {onclick: start}, 'Повторить')));
  }
}
// При возвращении в приложение подтягиваем изменения второго пользователя
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !dlg.open) refresh().catch(console.error); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
start();
