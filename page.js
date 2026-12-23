// The Stealthy Games website gets a new address every time it starts. The host puts the address of this moment in link.json
// (branch "live" of this repository). This page reads it, asks the website if it is there, and shows the link.
const REPO = 'cooliekiqe/stealthy-games';
const SOURCES = [
  () => fetch(`https://api.github.com/repos/${REPO}/contents/link.json?ref=live`, {headers: {Accept: 'application/vnd.github.raw+json'}, cache: 'no-store'}),
  () => fetch(`https://raw.githubusercontent.com/${REPO}/live/link.json?t=${Math.floor(Date.now() / 60000)}`)
];
const GOOD = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+){0,2}\.trycloudflare\.com$/;
const $ = id => document.getElementById(id);
let site = '', readAt = 0;

async function currentLink() {
  if (site && Date.now() - readAt < 60000) return site;      // the same visitor does not ask again within a minute
  for (const source of SOURCES) {
    try {
      const answer = await source();
      if (!answer.ok) continue;
      const link = (await answer.json()).link;
      readAt = Date.now();
      return site = GOOD.test(link) ? link : '';
    } catch {}
  }
  return site = '';
}

async function ask(link) {                                   // is the website there? null = no
  if (!link) return null;
  try {
    const answer = await fetch(link + '/api/open', {cache: 'no-store', signal: AbortSignal.timeout(12000)});
    const now = await answer.json();
    return now.sg === 1 ? now : null;
  } catch { return null; }
}

function show(now) {
  $('status').hidden = false;
  $('status').classList.toggle('on', !!(now && now.on));
  $('status').querySelector('span').textContent = now && now.on ? 'Server is on' : 'Server is off';
  // the website only tells a number when it is 10 or more
  const parts = now ? [[now.here, 'online'], [now.playing, 'in game']].filter(p => p[0] >= 10) : [];
  $('people').replaceChildren(...parts.map(([n, word]) => {
    const s = document.createElement('span'), b = document.createElement('b');
    b.textContent = n.toLocaleString('en'); s.append(b, ' ' + word); return s;
  }));
  $('people').hidden = !parts.length;
}

function say(text) {
  const p = document.createElement('p'); p.textContent = text; $('result').replaceChildren(p);
}

$('make').addEventListener('click', async () => {
  const button = $('make');
  button.disabled = true; say('Getting your link...');
  if (!await ask(site)) readAt = 0;                          // the address may have changed since this page was opened
  const link = await currentLink(), now = await ask(link);
  show(now); button.disabled = false;
  if (!now) return say('Stealthy Games is offline right now. Try again in a few minutes.');
  const text = document.createElement('code'), row = document.createElement('div'), open = document.createElement('a'), copy = document.createElement('button');
  text.className = 'link'; text.textContent = link;
  row.className = 'row';
  open.className = 'btn'; open.href = link; open.target = '_blank'; open.rel = 'noopener noreferrer'; open.textContent = 'Open the website';
  copy.className = 'btn plain'; copy.type = 'button'; copy.textContent = 'Copy link';
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(link); copy.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(text); copy.textContent = 'Press Ctrl+C'; }
    setTimeout(() => { copy.textContent = 'Copy link'; }, 2500);
  });
  row.append(open, copy); $('result').replaceChildren(text, row);
  if (!now.on) { const p = document.createElement('p'); p.textContent = 'The game server is having a short break, so joining may not work for a minute.'; $('result').prepend(p); }
});

// The tutorial video. It is only downloaded when somebody opens it.
$('how').addEventListener('click', () => { $('film').showModal(); $('video').play().catch(() => {}); });
const shut = () => { $('video').pause(); if ($('film').open) $('film').close(); };
$('shut').addEventListener('click', shut);
$('film').addEventListener('click', ev => { if (ev.target === $('film')) shut(); });      // a click next to the video
for (const how of ['cancel', 'close']) $('film').addEventListener(how, shut);              // the Esc key

async function refresh() { if (!document.hidden) show(await ask(await currentLink())); }
refresh(); setInterval(refresh, 30000);
document.addEventListener('visibilitychange', refresh);     // opened in the background: look as soon as it is shown
