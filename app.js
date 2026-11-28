import { chapterInterface, chapterPanel } from './chapter.js?v=b4bf939427b3';
import { createChapterAudio } from './chapter-audio.js?v=b4bf939427b3';

const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const root = new URL('./', import.meta.url);
const api = new URL(document.querySelector('meta[name="z-world-api"]')?.content || root);
const onPages = root.origin !== api.origin;
const projection = /^\/projection\/?$/.test(location.pathname) || new URLSearchParams(location.search).get('view') === 'projection';
const asset = filename => new URL(`assets/${filename}`, root).href;
const roomCharacters = [
  { id: 'marine', name: 'Marine', job: 'Infirmière' },
  { id: 'dylan', name: 'Dylan', job: 'Agent de service hospitalier' },
  { id: 'johane', name: 'Johane', job: 'Aide-soignante' },
];
const survivalPortraits = { marine: 'marine-survivante.jpg', dylan: 'dylan-survivant.jpg', johane: 'johane-survivante.jpg' };
const gabrielChoices = { save: 'Sauver Gabriel', leave: 'Laisser Gabriel' };
const properties = [
  { key: 'health', label: 'Vitalité', max: 20, icon: 'heart' },
  { key: 'nerve', label: 'Sang-froid', max: 20, icon: 'pulse' },
  { key: 'force', label: 'Force', max: 10 },
  { key: 'agility', label: 'Agilité', max: 10 },
  { key: 'perception', label: 'Perception', max: 10 },
  { key: 'technique', label: 'Technique', max: 10 },
];
const drawings = {
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  key: '<circle cx="7.5" cy="15.5" r="4"/><path d="m10.4 12.6 9.1-9.1M16 7l3 3m-1.4-4.6 3 3"/>',
  login: '<path d="M11 4h7a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-7m-7-8h11m-4-4 4 4-4 4"/>',
  logout: '<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m4-4 4-4-4-4m4 4H8"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zm6-3v15m6-12v15"/>',
  group: '<path d="M3 20v-2a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v2m2-6a4 4 0 0 1 3 4v2M16 4a4 4 0 0 1 0 8"/><circle cx="9.5" cy="8" r="4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  shield: '<path d="M12 22c5-2.4 8-5 8-10V5l-8-3-8 3v7c0 5 3 7.6 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 4.5-4.5 4 4 4.5-5L21 17"/>',
  video: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  edit: '<path d="m14 6 4 4m-2-6a2.8 2.8 0 0 1 4 4L9 19l-5 1 1-5Z"/>',
  heart: '<path d="M20 6a5 5 0 0 0-8 1 5 5 0 0 0-8-1c-2 2-2 5 .3 7.5L12 21l7.7-7.5C22 11 22 8 20 6Z"/>',
  pulse: '<path d="M2 12h4l3-6 4 13 3-7h6"/>',
  expand: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4zM16 10l5 5m0-5-5 5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  alert: '<path d="M10.3 4.4 2.6 18a1.8 1.8 0 0 0 1.6 2.7h15.6a1.8 1.8 0 0 0 1.6-2.7L13.7 4.4a1.9 1.9 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3.5h.01"/>',
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[name]}</svg>`;
const escape = value => String(value).replace(/[&<>"']/g, letter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter]);
const paintChapter = chapterInterface({ asset, escape, icon });
const chapterAudio = createChapterAudio();

let token = null;
let screenAccess = null;
let view = null;
let state = null;
let story = null;
let online = null;
let refreshNumber = 0;
let acceptedNumber = 0;
let toastTimer;
let uploading = false;
let sceneBusy = false;
let gabrielBusy = false;
let diceBusy = false;
let soundEnabled = false;
let videoNeedsPlay = false;
let updateAt = performance.now();
let roomTimer;
let roomTick = 0;

function remember(newToken) {
  token = newToken;
  try {
    if (token) sessionStorage.setItem('the-z-world-account', token);
    else sessionStorage.removeItem('the-z-world-account');
  } catch {}
}

const validAccessKey = value => /^[a-f0-9]{48}$/.test(value ?? '');

function readAccess() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const linkedInvite = !projection && validAccessKey(fragment.get('invite')) ? fragment.get('invite') : null;
  const linkedScreen = projection && validAccessKey(fragment.get('screen')) ? fragment.get('screen') : null;
  try {
    if (projection) screenAccess = sessionStorage.getItem('the-z-world-screen');
    else {
      token = sessionStorage.getItem('the-z-world-account');
    }
  } catch {}
  if (linkedScreen) screenAccess = linkedScreen;
  try {
    if (linkedScreen) sessionStorage.setItem('the-z-world-screen', linkedScreen);
  } catch {}
  if (linkedInvite || linkedScreen) history.replaceState(null, '', location.pathname + location.search);
  return Boolean(linkedInvite || linkedScreen);
}

function brand() {
  return `<a class="brand" href="${root.href}" aria-label="The Z World, accueil"><img src="${asset('logo.svg')}" alt=""><span><span class="brand-name">THE Z WORLD</span><span class="brand-tag">TABLE DE JEU DE RÔLE</span></span></a>`;
}

function projectionLink(label = 'Projection') {
  const url = new URL(onPages ? '?view=projection' : 'projection', root);
  if (state?.screenInvite) url.hash = new URLSearchParams({ screen: state.screenInvite });
  return `<a class="button" href="${url.href}" data-projection-link target="_blank" rel="noopener" aria-label="${label}">${icon('monitor')}<span class="projection-label">${label}</span></a>`;
}

function statusMarkup() {
  return '<span class="signal waiting" data-connection role="status">Connexion…</span>';
}

function header(account, roleIcon) {
  const accountMarkup = account ? `<span class="account-chip">${icon(roleIcon)}${escape(account)}</span><button class="button ghost icon-only" data-action="logout" aria-label="Se déconnecter" title="Se déconnecter">${icon('logout')}</button>` : '';
  return `<header class="topbar"><div class="container topbar-inner">${brand()}<div class="top-actions">${statusMarkup()}<span class="top-separator" aria-hidden="true"></span>${roleIcon === 'shield' ? '' : projectionLink()}${accountMarkup}</div></div></header>`;
}

function portraitAsset({ id, outfit, skinAsset }) {
  return asset(skinAsset || (outfit === 'survie' && survivalPortraits[id]) || `${id}.jpg`);
}

function roster(editable = false) {
  const cast = roomCharacters.map(person => {
    const body = `<img src="${portraitAsset(person)}" alt="" loading="lazy" ${editable ? `data-character-portrait="${person.id}"` : ''}><strong>${person.name}</strong><span class="job">${person.job}</span>${editable ? `<span class="cast-level" data-character-level="${person.id}"></span><span class="cast-action">${icon('edit')}Modifier la fiche</span>` : ''}`;
    return editable
      ? `<button class="cast-card ${person.id}" data-action="edit" data-id="${person.id}">${body}</button>`
      : `<article class="cast-card ${person.id}">${body}</article>`;
  }).join('');
  return `<section class="roster" aria-labelledby="cast-title"><div class="section-heading">${icon('group')}<h2 id="cast-title">Les personnages</h2></div><div class="cast-grid">${cast}</div></section>`;
}

function lobby() {
  return `${header()}<main class="container">
    <div class="intro"><div><div class="eyebrow">Salon de jeu</div><h1>La table de jeu</h1><p>Retrouve ton personnage et rejoins la partie.</p></div></div>
    <div class="hero-grid">
      <section class="lobby-scene panel" aria-label="Décor de la partie">
        <img src="${asset('service-neuro.jpg')}" alt="Plan en pixel art du service neurologie, avec chambres et poste de soins" fetchpriority="high">
        <span class="scene-badge">${icon('map')} Décor de la partie</span>
        <div class="scene-title"><h2>Service neurologie</h2><span class="scene-caption">${icon('image')} PLAN DU SERVICE</span></div>
      </section>
      <section class="access-card panel" aria-labelledby="access-title">
        <div class="access-icon">${icon('key')}</div><h2 id="access-title">Rejoindre la table</h2>
        <p data-access-help>Entre les trois chiffres de ton code personnel.</p>
        <form id="login-form" novalidate>
          <label for="code">Code d’accès</label><div class="code-field"><input id="code" name="code" type="text" inputmode="numeric" maxlength="3" autocomplete="off" aria-describedby="login-error" required><span class="current" aria-hidden="true">–</span><span aria-hidden="true">–</span><span aria-hidden="true">–</span></div>
          <button class="button primary full" type="submit">${icon('login')} Entrer dans la salle</button>
          <p class="form-message" id="login-error" role="alert"></p>
        </form>
      </section>
    </div>
    ${roster()}
  </main>`;
}

function standby() {
  const message = view === 'mj' ? 'Choisis une image ou une vidéo dans la médiathèque.' : 'Le média choisi par le MJ apparaîtra ici.';
  const missingScreenAccess = projection && (onPages || state?.requiresScreenAccess) && !screenAccess;
  return `<div class="standby"><div class="standby-icon">${icon('monitor')}</div><strong>${missingScreenAccess ? 'Projection sur invitation' : 'En attente de diffusion'}</strong><p>${missingScreenAccess ? 'Ouvre le lien de projection depuis la table connectée.' : message}</p></div>`;
}

function program() {
  return `<section class="panel program-panel" aria-labelledby="program-title">
    <div class="panel-header"><h2 id="program-title">${icon('monitor')}${view === 'mj' ? 'Aperçu de la diffusion' : 'Scène partagée'}</h2><span class="signal waiting" data-live>En attente</span></div>
    <div class="program" data-stage>${standby()}</div>
    <div class="program-footer" data-program-footer hidden></div>
  </section>`;
}

function enemyDesk() {
  return `<section id="bestiaire" class="panel enemy-desk" aria-labelledby="enemy-title">
    <div class="panel-header enemy-header"><h2 id="enemy-title">${icon('alert')}Bestiaire</h2>
      <label class="target-label" for="enemy-target">Écrans ciblés</label>
      <select id="enemy-target"><option value="all">Tous les joueurs et le projecteur</option>${roomCharacters.map(person => `<option value="${person.id}">${person.name}</option>`).join('')}</select>
    </div>
    <div class="active-enemies" data-active-enemies></div>
    <div class="enemy-gallery" data-enemy-gallery></div>
  </section>`;
}

function threatPanel() {
  return `<section class="panel threat-panel" aria-labelledby="threat-title" hidden>
    <div class="panel-header"><h2 id="threat-title">${icon('alert')}Ennemis à l’écran</h2></div>
    <div class="threat-gallery" data-threats role="status"></div>
  </section>`;
}

function openingPanel() {
  return `<section class="panel opening-panel" aria-labelledby="opening-title">
    <img class="opening-thumb" src="${asset('intro-poster.jpg')}" alt="">
    <div class="opening-heading"><h2 id="opening-title">Ouverture de la partie</h2><p>L’intro, puis le choix de Gabriel.</p></div>
    <div class="action-row"><button class="button primary" data-action="play-intro">${icon('play')}Lancer l’intro</button><button class="button" data-action="gabriel" data-step="open">Ouvrir le choix de Gabriel</button></div>
  </section>`;
}

function gabrielPanel() {
  return `<section class="panel gabriel-panel" aria-labelledby="gabriel-title" hidden>
    <div class="gabriel-art"><img src="${asset('gabriel.jpg')}" alt="Gabriel, un bébé emmailloté"></div>
    <div class="gabriel-story"><h2 id="gabriel-title">Le choix de Gabriel</h2><div data-gabriel aria-live="polite"></div></div>
  </section>`;
}

function dicePanel() {
  return `<section id="des" class="panel dice-panel" aria-labelledby="dice-title">
    <div class="panel-header"><h2 id="dice-title">Dés de la partie</h2><div class="action-row">
      <button type="button" class="button small" data-action="roll-die" data-id="6">Lancer un D6</button>
      <button type="button" class="button small primary" data-action="roll-die" data-id="20">Lancer un D20</button>
    </div></div>
    <p class="dice-result" data-dice-result role="status"></p>
    <details class="dice-history"><summary>Historique des lancers</summary><ol data-dice-history></ol></details>
  </section>`;
}

function storyPanel() {
  return `<section id="mj-story" role="tabpanel" aria-labelledby="mj-tab-story" tabindex="0" hidden>
    <header class="panel story-cover">
      <img src="${asset('service-neuro.jpg')}" alt="">
      <div>
        <p class="story-kicker">Acte I · Carnet du MJ</p>
        <h2>NEURO ZERO <span>Patient 0</span></h2>
        <p>Cette nuit-là, ils étaient venus sauver des vies. Désormais, ils allaient devoir sauver la leur.</p>
      </div>
    </header>
    <div class="story-layout" data-story-content aria-busy="false"></div>
  </section>`;
}

function storySection(story, index, focus = false) {
  const panel = app.querySelector('[data-story-content]');
  const section = story.sections[index];
  const paragraphs = list => list.map(line => `<p>${escape(line)}</p>`).join('');
  const transmission = section.transmission;
  const after = transmission?.after ?? section.narration.length;
  const pageButton = (target, label) => `<button type="button" class="button" data-story-page="${target}">${label}</button>`;
  panel.innerHTML = `<nav class="panel story-nav" aria-label="Sommaire de l’histoire">
    <p>Sommaire</p>
    <ol>${story.sections.map((item, position) => `<li><button type="button" class="chapter-nav-item" data-story-page="${position}" ${position === index ? 'aria-current="step"' : ''}>
      <span>${escape(item.label)} · ${escape(item.time)}</span><strong>${escape(item.title)}</strong>
    </button></li>`).join('')}</ol>
  </nav>
  <article class="panel story-article" aria-labelledby="story-section-title">
    <header class="story-section-header">
      <p class="story-kicker">${escape(section.label)} · ${escape(section.time)}</p>
      <h3 id="story-section-title" tabindex="-1">${escape(section.title)}</h3>
      <p>${escape(section.place)}</p>
    </header>
    ${section.image ? `<img class="story-illustration" src="${asset(section.image)}" alt="">` : ''}
    <div class="story-prose">
      <h4>À lire aux joueurs</h4>
      ${paragraphs(section.narration.slice(0, after))}
      ${transmission ? `<blockquote><strong>${escape(transmission.label)}</strong><p>« ${escape(transmission.text)} »</p></blockquote>` : ''}
      ${paragraphs(section.narration.slice(after))}
    </div>
    ${section.choices ? `<div class="story-choices"><h4>Les deux choix</h4><dl>${section.choices.map(([label, consequence]) => `<div><dt>${escape(label)}</dt><dd>${escape(consequence)}</dd></div>`).join('')}</dl></div>` : ''}
    ${section.route ? `<div class="story-prose"><h4>Parcours de fuite</h4><ol>${section.route.map(([label, detail]) => `<li><strong>${escape(label)}</strong> · ${escape(detail)}</li>`).join('')}</ol></div>` : ''}
    <aside class="story-notes" aria-label="Notes du MJ"><h4>Notes du MJ</h4>${paragraphs(section.notes)}
      <p class="story-related"><strong>Dans le scénario</strong> · ${escape(section.scenario)}</p>
    </aside>
    ${section.closing ? `<p class="story-closing">${escape(section.closing)}</p>` : ''}
    <footer class="story-pagination">
      ${index > 0 ? pageButton(index - 1, 'Précédent') : ''}
      ${index + 1 < story.sections.length ? pageButton(index + 1, 'Suivant') : ''}
    </footer>
  </article>`;
  if (focus) panel.querySelector('#story-section-title').focus();
}

async function loadStory(panel) {
  if (panel.getAttribute('aria-busy') === 'true' || story) return;
  panel.setAttribute('aria-busy', 'true');
  panel.innerHTML = '<p class="panel story-message" role="status">Chargement de l’histoire…</p>';
  try {
    const result = await request('/api/story');
    if (!panel.isConnected) return;
    story = result;
    storySection(story, 0);
  } catch (error) {
    if (!panel.isConnected) return;
    panel.innerHTML = `<div class="panel story-message"><p role="alert">${escape(error.message)}</p>
      <button type="button" class="button" data-action="story-retry">Réessayer</button></div>`;
  } finally {
    panel.setAttribute('aria-busy', 'false');
  }
}

function selectMasterTab(tab) {
  for (const control of app.querySelectorAll('[data-mj-tab]')) {
    const selected = control === tab;
    control.setAttribute('aria-selected', String(selected));
    control.tabIndex = selected ? 0 : -1;
    document.getElementById(control.getAttribute('aria-controls')).hidden = !selected;
  }
  if (tab.id === 'mj-tab-story') loadStory(app.querySelector('[data-story-content]'));
}

function master() {
  return `${header('Maître du jeu', 'shield')}<main class="container">
    <div class="intro"><div><div class="eyebrow">Espace maître du jeu</div><h1>Régie de la partie</h1><p>Gère les fiches et choisis ce qui apparaît sur les écrans.</p></div></div>
    <div class="mj-tabs" role="tablist" aria-label="Espace maître du jeu">
      <button type="button" id="mj-tab-regie" role="tab" aria-selected="true" aria-controls="mj-regie" data-mj-tab>Régie</button>
      <button type="button" id="mj-tab-story" role="tab" aria-selected="false" aria-controls="mj-story" tabindex="-1" data-mj-tab>Histoire</button>
    </div>
    <section id="mj-regie" role="tabpanel" aria-labelledby="mj-tab-regie" tabindex="0">
    <nav class="action-row mj-shortcuts" aria-label="Raccourcis de la régie"><a class="button" href="#chapitre">Scénario</a><a class="button" href="#des">Dés</a><a class="button" href="#bestiaire">${icon('alert')}Bestiaire</a>${projectionLink('Ouvrir le projecteur')}</nav>
    ${openingPanel()}${gabrielPanel()}${chapterPanel()}
    <div class="dashboard-grid">${program()}
      <section class="panel" aria-labelledby="media-title">
        <div class="panel-header media-header"><h2 id="media-title">${icon('folder')}Médiathèque</h2><button class="button small primary" data-action="pick">${icon('plus')} Importer</button><input id="media-file" type="file" accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.ogv" hidden></div>
        <div class="media-library"><div class="media-list" id="media-list"></div><p id="upload-state" class="upload-state" role="status" hidden></p><p class="media-help">Images JPG, PNG, WEBP ou GIF et vidéos MP4, WEBM ou OGV. 50 Mo par fichier.</p></div>
      </section>
    </div>
    ${dicePanel()}${roster(true)}${enemyDesk()}<dialog id="edit-dialog" class="panel" aria-labelledby="edit-title"></dialog>
    </section>
    ${storyPanel()}
  </main>`;
}

function player() {
  const { id, name, job } = state.character;
  return `${header(name, 'user')}<main class="container">
    <div class="intro"><div><div class="eyebrow">Fiche de personnage</div><h1>${name}</h1><p>${job}</p></div><a class="button" href="#des">Dés de la partie</a></div>
    ${gabrielPanel()}${chapterPanel()}
    <div class="dashboard-grid player-grid">
      <section class="panel sheet ${id}" aria-labelledby="attributes-title"><div class="sheet-art"><img src="${portraitAsset(state.character)}" alt="Portrait de ${name}" data-character-portrait="${id}"></div><div class="sheet-stats" data-sheet></div></section>
      <div class="player-updates">${threatPanel()}${program()}</div>
    </div>
    <section class="panel inventory-panel" aria-labelledby="inventory-title">
      <div class="panel-header"><h2 id="inventory-title">${icon('folder')}Inventaire</h2></div>
      <div class="inventory-body" data-inventory></div>
    </section>
    ${dicePanel()}
  </main>`;
}

function projector() {
  return `<main class="projection" aria-label="Écran de projection">
    <header class="projection-bar">${brand()}<p class="projection-roll" data-projection-roll role="status" hidden></p><div class="top-actions">${statusMarkup()}<button class="button small" data-action="fullscreen" aria-label="Plein écran">${icon('expand')}<span class="projection-label">Plein écran</span></button></div></header>
    <div class="projection-content"><div class="projection-stage" data-stage>${standby()}</div><aside class="projection-side" hidden>${gabrielPanel()}${chapterPanel()}${threatPanel()}</aside></div>
  </main>`;
}

function show(nextView) {
  if (nextView !== 'mj') story = null;
  view = nextView;
  document.body.classList.toggle('projecting', view === 'projection');
  const page = { lobby, mj: master, player, projection: projector }[view];
  document.title = `The Z World · ${{ lobby: 'Table de jeu', mj: 'Régie', player: state?.character?.name, projection: 'Projection' }[view]}`;
  app.innerHTML = page();
  paint();
}

function paintConnection() {
  const label = app.querySelector('[data-connection]');
  if (!label) return;
  const text = online === null ? 'Connexion…' : online ? (projection ? 'Synchronisé' : 'Salle ouverte') : 'Connexion interrompue';
  if (label.textContent !== text) label.textContent = text;
  label.classList.toggle('waiting', online === null);
  label.classList.toggle('offline', online === false);
  for (const link of app.querySelectorAll('[data-projection-link]')) {
    link.hidden = (onPages || state?.requiresScreenAccess) && !state?.screenInvite;
  }

}

function replaceChanged(container, content) {
  if (container.dataset.content === content) return;
  const active = document.activeElement;
  const action = container.contains(active) && active.dataset.action;
  const { id, step, round } = action ? active.dataset : {};
  container.innerHTML = content;
  container.dataset.content = content;
  if (action) [...container.querySelectorAll('button')].find(button => {
    const { dataset } = button;
    return dataset.action === action && dataset.id === id && dataset.step === step && dataset.round === round;
  })?.focus({ preventScroll: true });
}

function paintLibrary() {
  const list = app.querySelector('#media-list');
  if (!list || !state?.catalog) return;
  replaceChanged(list, state.catalog.map(item => {
    const active = state.scene?.id === item.id;
    const preview = item.poster ?? (item.kind === 'image' && item.builtIn ? item.asset ?? 'service-neuro.jpg' : null);
    const thumbnail = preview ? `<img src="${asset(preview)}" alt="" loading="lazy">` : icon(item.kind);
    const label = active ? 'Relancer' : 'Diffuser';
    return `<div class="media-item${active ? ' active' : ''}"><div class="media-thumbnail">${thumbnail}</div><div class="media-copy"><strong>${escape(item.name)}</strong><span>${item.kind === 'video' ? 'Vidéo' : 'Image'}${active ? ' · En diffusion' : ''}</span></div><button class="button small${active ? '' : ' primary'}" data-action="broadcast" data-id="${item.id}" aria-label="${label} ${escape(item.name)}">${icon('play')}${label}</button></div>`;
  }).join(''));
}

function paintEnemyDesk() {
  const gallery = app.querySelector('[data-enemy-gallery]');
  if (!gallery) return;
  const target = app.querySelector('#enemy-target').value;
  const encounters = state?.encounters ?? [];
  const active = app.querySelector('[data-active-enemies]');
  const labels = Object.fromEntries(roomCharacters.map(person => [person.id, person.name]));
  const entries = encounters.map(({ id, name, target: recipient }) => `<div class="active-enemy"><span><strong>${escape(name)}</strong><small>${recipient === 'all' ? 'Tous les écrans' : labels[recipient]}</small></span><button class="button ghost icon-only" data-action="remove-enemy" data-id="${id}" aria-label="Retirer ${escape(name)} (${recipient === 'all' ? 'tous les écrans' : labels[recipient]})">${icon('close')}</button></div>`).join('');
  replaceChanged(active, encounters.length ? entries : '<p>Aucun ennemi à l’écran.</p>');
  replaceChanged(gallery, (state?.enemyCatalog ?? []).map(({ id, name }) => {
    const encounter = encounters.find(entry => entry.enemyId === id && entry.target === target);
    const label = encounter ? 'Retirer de l’écran' : 'Faire apparaître';
    return `<article class="enemy-card"><img src="${asset(`${id}.jpg`)}" alt="" loading="lazy"><div class="enemy-card-body"><h3>${escape(name)}</h3><button class="button small full" data-action="toggle-enemy" data-id="${id}" data-encounter-id="${encounter?.id ?? ''}" aria-label="${label} : ${escape(name)}">${icon(encounter ? 'close' : 'plus')}${label}</button></div></article>`;
  }).join(''));
}

function paintThreats() {
  const gallery = app.querySelector('[data-threats]');
  if (!gallery) return;
  const enemies = new Map((state?.encounters ?? []).map(enemy => [enemy.enemyId, enemy]));
  gallery.closest('.threat-panel').hidden = enemies.size === 0;
  replaceChanged(gallery, [...enemies.values()].map(({ enemyId, name }) => `<figure class="threat-card"><img src="${asset(`${enemyId}.jpg`)}" alt=""><figcaption>${escape(name)}</figcaption></figure>`).join(''));
}

function paintGabriel() {
  const area = app.querySelector('[data-gabriel]');
  if (!area) return;
  const round = state?.gabriel;
  for (const openButton of app.querySelectorAll('[data-action="gabriel"][data-step="open"]')) openButton.hidden = Boolean(round?.visible);
  area.closest('.gabriel-panel').hidden = !round?.visible;
  if (!round?.visible) return;
  const decision = round.outcome === 'save' ? 'Le groupe a choisi de sauver Gabriel.' : 'Le groupe a choisi de laisser Gabriel sur place.';
  const content = round.outcome ? `<p class="gabriel-outcome" role="status">${decision}</p>` : '<p>Gabriel dort encore, emmailloté. Allez-vous le sauver ou le laisser sur place ?</p>';
  const hideButton = '<button class="button small" data-action="gabriel" data-id="hide" data-step="hide">Masquer</button>';
  if (view === 'mj') {
    const votes = roomCharacters.map(({ id, name }) => `<div class="gabriel-vote"><dt>${name}</dt><dd>${gabrielChoices[round.votes[id]] ?? 'En attente'}</dd></div>`).join('');
    const controls = Object.entries(gabrielChoices).map(([choice, label]) => `<button class="button small" data-action="gabriel" data-id="${choice}" data-step="resolve" data-choice="${choice}">Valider « ${label} »</button>`).join('');
    replaceChanged(area, `${content}<dl class="gabriel-votes">${votes}</dl><div class="action-row gabriel-actions">${round.outcome ? '' : controls}${hideButton}</div>`);
  } else if (view === 'player' && !round.outcome) {
    const buttons = Object.entries(gabrielChoices).map(([choice, label]) => `<button class="button" data-action="gabriel" data-id="${choice}" data-step="vote" data-choice="${choice}" aria-pressed="${round.vote === choice}">${label}</button>`).join('');
    let status = '<p class="gabriel-help">Choisis l’une des deux options.</p>';
    if (round.vote) status = `<p class="gabriel-help">Ton choix est enregistré. Tu peux encore le modifier.</p>`;
    replaceChanged(area, `${content}<div class="action-row gabriel-actions">${buttons}</div>${status}`);
  } else {
    replaceChanged(area, content);
  }
}

function paintCharacters() {
  const characters = state?.characters ?? (state?.character ? [state.character] : []);
  for (const character of characters) {
    const label = app.querySelector(`[data-character-level="${character.id}"]`);
    const value = `Niveau ${character.level ?? 1}`;
    if (label && label.textContent !== value) label.textContent = value;
    const portrait = app.querySelector(`[data-character-portrait="${character.id}"]`);
    const src = portraitAsset(character);
    if (!portrait) continue;
    if (portrait.src !== src) portrait.src = src;
    portrait.classList.toggle('custom-skin', Boolean(character.skinAsset));
  }
}

function paintDice() {
  const roll = app.querySelector('[data-dice-result], [data-projection-roll]');
  if (!roll) return;
  const rolls = state?.rolls ?? [];
  const latest = rolls.at(-1);
  const label = item => `${item.name} · D${item.sides} · ${item.result}`;
  const value = latest ? label(latest) : 'Aucun lancer pour le moment.';
  if (roll.textContent !== value || roll.dataset.rollId !== latest?.id) {
    roll.textContent = value;
    if (latest) roll.dataset.rollId = latest.id;
  }
  if (roll.matches('[data-projection-roll]')) {
    roll.hidden = !latest;
    return;
  }
  const history = app.querySelector('[data-dice-history]');
  history.parentElement.hidden = !latest;
  replaceChanged(history, rolls.toReversed().map(item => `<li>${escape(label(item))}</li>`).join(''));
}

function paintSheet() {
  const sheet = app.querySelector('[data-sheet]');
  if (!sheet || !state?.character) return;
  const { stats, level = 1 } = state.character;
  const bars = properties.slice(0, 2).map(({ key, label, max, icon: glyph }) => `<div class="vital"><div class="vital-label"><span>${icon(glyph)} ${label}</span><strong>${stats[key]} / ${max}</strong></div><div class="meter" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${stats[key]}"><span style="width:${stats[key] * 100 / max}%"></span></div></div>`).join('');
  const attributes = properties.slice(2).map(({ key, label, max }) => `<div class="attribute"><div class="attribute-label">${label}</div><strong>${stats[key]}</strong><small>/ ${max}</small></div>`).join('');
  const progression = `<div class="sheet-level"><span class="level-value" role="status">Niveau <strong>${level}</strong></span><button class="button small" data-action="level-up" ${level >= Number.MAX_SAFE_INTEGER ? 'disabled' : ''}>${icon('plus')}Monter d’un niveau</button></div>`;
  replaceChanged(sheet, `<h2 id="attributes-title">Statistiques</h2>${progression}<div class="vitals">${bars}</div><div class="attribute-grid">${attributes}</div>`);
}

function paintInventory() {
  const panel = app.querySelector('[data-inventory]');
  if (!panel || !state?.character) return;
  const items = state.character.inventory ?? [];
  const content = items.length
    ? `<ul class="inventory-list">${items.map(item => `<li class="inventory-item">
      <img src="${asset(item.asset)}" alt="" loading="lazy">
      <strong>${escape(item.name)}</strong><span class="inventory-count">× ${item.quantity}</span>
    </li>`).join('')}</ul>`
    : '<p class="inventory-empty">Aucun objet dans ton inventaire.</p>';
  replaceChanged(panel, content);
}

function syncVideo(video) {
  const scene = state?.scene;
  if (!scene || video.dataset.revision !== scene.revision || !Number.isFinite(video.duration) || video.error) return;
  let seconds = scene.position;
  if (scene.playing) seconds += Math.max(0, state.serverTime - scene.changedAt + performance.now() - updateAt) / 1000;
  const target = Math.min(seconds, video.duration);
  if (Math.abs(video.currentTime - target) > (scene.playing ? 1.4 : .2)) video.currentTime = target;
  if (!scene.playing || seconds >= video.duration) {
    if (!scene.playing) video.pause();
  } else if (video.paused && !videoNeedsPlay) {
    video.play().catch(error => {
      if (error.name !== 'NotAllowedError' || !video.isConnected) return;
      videoNeedsPlay = true;
      paintSound();
    });
  }
}

function paintSound() {
  const sound = app.querySelector('[data-action="sound"]');
  if (!sound) return;
  const label = videoNeedsPlay ? 'Lire la vidéo' : soundEnabled ? 'Couper le son' : 'Activer le son';
  replaceChanged(sound, `${icon(videoNeedsPlay ? 'play' : soundEnabled ? 'sound' : 'mute')}${label}`);
}

function paintStage() {
  const stage = app.querySelector('[data-stage]');
  if (!stage) return;
  const scene = state?.scene;
  const stamp = scene?.revision ?? '';
  const stageMode = stamp || (projection && (onPages || state?.requiresScreenAccess) && !screenAccess ? 'invite' : 'waiting');
  if (stage.dataset.stamp !== stageMode) {
    stage.dataset.stamp = stageMode;
    stage.classList.toggle('has-scene', Boolean(scene));
    videoNeedsPlay = false;
    if (!scene) stage.innerHTML = standby();
    else {
      const mediaLink = new URL(scene.media.builtIn && scene.media.asset ? asset(scene.media.asset) : scene.media.url, api);
      if (scene.media.kind === 'image') {
        stage.innerHTML = `<img src="${escape(mediaLink.href)}" alt="${escape(scene.media.name)}">`;
      } else {
        mediaLink.searchParams.set('scene', stamp);
        const poster = scene.media.poster ? ` poster="${asset(scene.media.poster)}"` : '';
        stage.innerHTML = `<video playsinline preload="auto" data-revision="${stamp}" src="${escape(mediaLink.href)}"${poster} aria-label="${escape(scene.media.name)}"></video><button class="button small sound" data-action="sound"></button>`;
        const video = stage.querySelector('video');
        video.muted = !soundEnabled;
        video.addEventListener('loadedmetadata', () => syncVideo(video));
        video.addEventListener('error', () => {
          if (video.isConnected) stage.innerHTML = `<div class="standby"><strong>Vidéo indisponible</strong><p>Le navigateur ne parvient pas à lire ce fichier.</p></div>`;
        });
      }
    }
  }
  const video = stage.querySelector('video');
  if (video) { syncVideo(video); paintSound(); }
  const live = app.querySelector('[data-live]');
  if (live) {
    live.classList.toggle('waiting', !scene);
    const text = scene ? 'En diffusion' : 'En attente';
    if (live.textContent !== text) live.textContent = text;
  }
  const footer = app.querySelector('[data-program-footer]');
  if (!footer) return;
  footer.hidden = !scene;
  if (!scene) return;
  const canControl = view === 'mj';
  const playback = scene.playing ? 'Pause' : 'Reprendre';
  const playAction = scene.playing ? 'pause' : 'resume';
  replaceChanged(footer, `<span class="program-name"><strong>${escape(scene.media.name)}</strong></span>${canControl ? `<div class="action-row">${scene.media.kind === 'video' ? `<button class="button small" data-action="${playAction}">${icon(scene.playing ? 'pause' : 'play')}${playback}</button>` : ''}<button class="button small" data-action="stop">${icon('stop')}Arrêter</button></div>` : ''}`);
}

function paint() {
  paintConnection();
  paintStage();
  paintLibrary();
  paintEnemyDesk();
  paintThreats();
  paintChapter(app.querySelector('[data-chapter]'), state?.chapter, view, chapterAudio.enabled, replaceChanged);
  chapterAudio.update(state?.chapter?.scene ? state.chapter.sound : null, state?.serverTime);
  paintGabriel();
  paintDice();
  const side = app.querySelector('.projection-side');
  if (side) {
    side.hidden = !side.querySelector('section:not([hidden])');
    side.parentElement.classList.toggle('with-events', !side.hidden);
  }
  paintCharacters();
  paintSheet();
  paintInventory();
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (projection && screenAccess) headers.set('X-Screen-Access', screenAccess);
  let response;
  try { response = await fetch(new URL(path, api), { ...options, headers, signal: options.signal ?? AbortSignal.timeout(7000) }); }
  catch { throw new Error('Impossible de joindre la régie.'); }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = new Error(body?.error || 'La régie n’a pas répondu correctement.');
    error.status = response.status;
    throw error;
  }
  return body;
}

function post(path, data) {
  return request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}

function applyState(next, number) {
  if (number < acceptedNumber) return;
  if (next.unchanged && state?.revision !== next.revision) return;
  if (state?.revision !== undefined && next.revision < state.revision) return;
  acceptedNumber = number;
  updateAt = performance.now();
  online = true;
  if (next.unchanged) {
    state.serverTime = next.serverTime;
    paintConnection();
    const video = app.querySelector('[data-stage] video');
    if (video) syncVideo(video);
    chapterAudio.update(state.chapter?.scene ? state.chapter.sound : null, next.serverTime);
    return;
  }
  state = next;
  const nextView = projection ? 'projection' : next.role === 'mj' ? 'mj' : next.role ? 'player' : 'lobby';
  if (view !== nextView) show(nextView);
  else paint();
}

async function refresh() {
  const number = ++refreshNumber;
  const requestedToken = token;
  const requestedScreen = screenAccess;
  const revision = state?.revision;
  const unchangedAccess = () => requestedToken === token && requestedScreen === screenAccess;
  try {
    const next = await request(revision === undefined ? '/api/state' : `/api/state?since=${revision}`);
    if (unchangedAccess()) applyState(next, number);
    return true;
  } catch (error) {
    if (!unchangedAccess() || number < acceptedNumber) return false;
    if (error.status === 401 && token) {
      leave();
      toast('Ta session a expiré. Reconnecte-toi.', true);
      return false;
    }
    online = false;
    if (error.status === 403 && projection && screenAccess) {
      screenAccess = null;
      try { sessionStorage.removeItem('the-z-world-screen'); } catch {}
      state = null;
      show('projection');
      toast(error.message, true);
    }
    paintConnection();
    return false;
  }
}

function toast(message, isError = false) {
  notice.textContent = message;
  notice.classList.toggle('error', isError);
  notice.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { notice.hidden = true; }, 4500);
}

function leave() {
  remember(null);
  state = null;
  soundEnabled = false;
  show('lobby');
  document.querySelector('#code').focus();
}

function setDigits(field) {
  field.value = field.value.replace(/[^0-9]/g, '').slice(0, 3);
  [...field.parentElement.querySelectorAll('span')].forEach((slot, index) => {
    slot.textContent = field.value[index] ?? '–';
    slot.classList.toggle('filled', index < field.value.length);
    slot.classList.toggle('current', index === Math.min(field.value.length, 2));
  });
}

async function enter(form) {
  const fields = new FormData(form);
  const code = fields.get('code');
  const error = form.querySelector('[role="alert"]');
  const button = form.querySelector('button');
  if (button.disabled) return;
  if (!/^\d{3}$/.test(code)) {
    error.textContent = 'Saisis un code à trois chiffres.';
    form.elements.code.focus();
    return;
  }
  button.disabled = true;
  error.textContent = '';
  try {
    const account = await post('/api/login', { code });
    if (!form.isConnected) return;
    state = null;
    remember(account.token);
    if (!(await refresh()) && token === account.token && form.isConnected) {
      error.textContent = 'Le code est accepté. La connexion à la partie va se rétablir automatiquement.';
    }
  } catch (problem) {
    if (!form.isConnected) return;
    remember(null);
    error.textContent = problem.message;
    form.elements.code.select();
  } finally { button.disabled = false; }
}

async function changeScene(action, id = state?.scene?.id) {
  if (sceneBusy) return;
  sceneBusy = true;
  const requestedToken = token;
  try {
    const next = await post('/api/scene', { action, id });
    if (requestedToken === token) applyState(next, ++refreshNumber);
  } catch (error) { toast(error.message, true); }
  finally { sceneBusy = false; }
}

async function upload(file) {
  if (!file || uploading) return;
  if (file.size > 50 * 1024 * 1024) { toast('Ce fichier dépasse la limite de 50 Mo.', true); return; }
  uploading = true;
  const button = app.querySelector('[data-action="pick"]');
  const progress = app.querySelector('#upload-state');
  progress.hidden = false;
  progress.textContent = 'Importation en cours…';
  button.disabled = true;
  try {
    const { item } = await request('/api/media', {
      method: 'POST', headers: { 'X-Filename': encodeURIComponent(file.name) }, body: file, signal: AbortSignal.timeout(10 * 60_000),
    });
    await refresh();
    toast(`${item.name} est prêt à être diffusé.`);
  } catch (error) { toast(error.message, true); }
  finally { uploading = false; progress.hidden = true; button.disabled = false; }
}

function editSheet(id) {
  const character = state.characters.find(person => person.id === id);
  const dialog = app.querySelector('#edit-dialog');
  const outfit = character.outfit ?? 'service';
  const outfits = state.outfits ?? [{ id: 'service', name: 'Tenue de service' }, { id: 'survie', name: 'Tenue de survie' }];
  const owned = new Map((character.inventory ?? []).map(({ id, quantity }) => [id, quantity]));
  const inventory = (state.inventoryCatalog ?? []).map(item => `<label class="inventory-item">
    <img src="${asset(item.asset)}" alt="">
    <strong>${escape(item.name)}</strong>
    <input type="number" name="item:${item.id}" inputmode="numeric" min="0" max="999" step="1" value="${owned.get(item.id) ?? 0}" aria-label="Quantité : ${escape(item.name)}" required>
  </label>`).join('');
  dialog.innerHTML = `<div class="panel-header"><h2 id="edit-title">${icon('edit')}Fiche de ${character.name}</h2><button class="button ghost small" data-action="close-edit" aria-label="Fermer">${icon('close')}</button></div>
    <form id="edit-form" class="dialog-body" data-id="${id}">
      <div class="skin-picker"><img src="${portraitAsset(character)}" alt="" data-skin-preview>
        <label>Skin du personnage<select name="outfit" data-original="${outfit}">${outfits.map(option => `<option value="${option.id}" ${outfit === option.id ? 'selected' : ''}>${escape(option.name)}</option>`).join('')}</select></label>
      </div>
      <div class="edit-grid"><label>Niveau<input name="level" type="number" inputmode="numeric" min="1" max="${Number.MAX_SAFE_INTEGER}" step="1" value="${character.level ?? 1}" required></label>${properties.map(({ key, label, max }) => `<label>${label} <span>/ ${max}</span><input name="${key}" type="number" inputmode="numeric" min="0" max="${max}" step="1" value="${character.stats[key]}" required></label>`).join('')}</div>
      <fieldset class="recovery-actions"><legend>Restauration immédiate</legend><div class="action-row"><button type="button" class="button small" data-action="restore" data-resource="health">${icon('heart')}Vitalité</button><button type="button" class="button small" data-action="restore" data-resource="nerve">${icon('pulse')}Sang-froid</button><button type="button" class="button small" data-action="restore" data-resource="both">Restaurer les deux</button></div></fieldset>
      ${inventory ? `<fieldset class="inventory-edit"><legend>Inventaire</legend><p>Indique combien d’exemplaires ce personnage possède. Mets 0 pour retirer un objet.</p><div class="inventory-list">${inventory}</div></fieldset>` : ''}
      <div class="dialog-actions"><button type="button" class="button" data-action="close-edit">Fermer</button><button type="submit" class="button primary">Enregistrer</button></div>
    </form>`;
  dialog.showModal();
}

async function saveSheet(form) {
  if (form.dataset.pending) return;
  const changes = Object.fromEntries([...new FormData(form)].filter(([key, value]) => {
    const field = form.elements.namedItem(key);
    return value !== (field.dataset.original ?? field.defaultValue);
  }));
  if (!Object.keys(changes).length) { form.closest('dialog').close(); return; }
  const { level, outfit, ...changesByField } = changes;
  const stats = {};
  const inventory = {};
  for (const [key, value] of Object.entries(changesByField)) {
    if (key.startsWith('item:')) inventory[key.slice(5)] = Number(value);
    else stats[key] = Number(value);
  }
  const button = form.querySelector('[type="submit"]');
  form.dataset.pending = 'true';
  button.disabled = true;
  const requestedToken = token;
  try {
    const next = await post(`/api/characters/${form.dataset.id}`, { stats, level: level === undefined ? undefined : Number(level), outfit, inventory });
    if (requestedToken !== token) return;
    applyState(next, ++refreshNumber);
    form.closest('dialog').close();
    toast('La fiche a été mise à jour.');
  } catch (error) { toast(error.message, true); }
  finally { delete form.dataset.pending; button.disabled = false; }
}

async function restoreSheet(button) {
  const form = button.form;
  if (form.dataset.pending) return;
  const resource = button.dataset.resource;
  form.dataset.pending = 'true';
  button.disabled = true;
  const requestedToken = token;
  try {
    const next = await post(`/api/characters/${form.dataset.id}/restore`, { resource });
    if (requestedToken !== token) return;
    applyState(next, ++refreshNumber);
    const character = next.characters.find(person => person.id === form.dataset.id);
    const keys = resource === 'both' ? ['health', 'nerve'] : [resource];
    for (const key of keys) {
      const input = form.elements.namedItem(key);
      input.defaultValue = input.value = String(character.stats[key]);
    }
    toast(resource === 'both' ? 'Vitalité et sang-froid restaurés.' : resource === 'health' ? 'Vitalité restaurée.' : 'Sang-froid restauré.');
  } catch (error) { toast(error.message, true); }
  finally { delete form.dataset.pending; button.disabled = false; }
}

async function changeGame(button, path, data, message) {
  button.disabled = true;
  const requestedToken = token;
  try {
    const next = await post(path, data);
    if (requestedToken !== token) return;
    button.disabled = false;
    applyState(next, ++refreshNumber);
    if (message) toast(message);
  } catch (error) {
    toast(error.message, true);
    if (error.status === 409) await refresh();
  } finally { button.disabled = false; }
}

async function changeGabriel(button) {
  if (gabrielBusy) return;
  const action = button.dataset.step;
  const id = state?.gabriel?.id;
  const choice = button.dataset.choice;
  const messages = { open: 'Le choix de Gabriel est ouvert.', vote: 'Ton choix a été enregistré.', resolve: 'La décision a été annoncée.', hide: 'La scène de Gabriel a été masquée.' };
  gabrielBusy = true;
  try {
    const path = action === 'vote' ? '/api/gabriel/vote' : '/api/gabriel';
    await changeGame(button, path, { action, id, choice }, messages[action]);
  } finally { gabrielBusy = false; }
}

function changeChapter(button) {
  const action = button.dataset.step;
  const choosing = action === 'vote' || action === 'decide';
  const data = choosing ? { action, id: button.dataset.round, choice: button.dataset.id }
    : { action, id: button.dataset.id, value: button.dataset.value === 'true' };
  const messages = { vote: 'Ton choix a été enregistré.', decide: 'La décision du groupe a été enregistrée.' };
  return changeGame(button, '/api/chapter', data, messages[action]);
}

async function rollDice(button) {
  if (diceBusy) return;
  diceBusy = true;
  try { await changeGame(button, '/api/dice', { sides: Number(button.dataset.id) }); }
  finally { diceBusy = false; }
}

async function setChapterVolume(input) {
  const requestedToken = token;
  try {
    const next = await post('/api/chapter', { action: 'volume', channel: input.dataset.chapterVolume, value: Number(input.value) });
    if (requestedToken === token) applyState(next, ++refreshNumber);
  } catch (error) { toast(error.message, true); }
}

function sound() {
  const video = app.querySelector('[data-stage] video');
  if (!video) return;
  soundEnabled = videoNeedsPlay || !soundEnabled;
  video.muted = !soundEnabled;
  videoNeedsPlay = false;
  if (state.scene.playing && !video.ended) video.play().catch(() => {});
  paintSound();
}

const actions = {
  logout: leave,
  'story-retry': () => loadStory(app.querySelector('[data-story-content]')),
  pick: () => app.querySelector('#media-file').click(),
  broadcast: button => changeScene('show', button.dataset.id),
  stop: () => changeScene('stop'),
  pause: () => changeScene('pause'),
  resume: () => changeScene('resume'),
  edit: button => editSheet(button.dataset.id),
  'close-edit': () => app.querySelector('#edit-dialog').close(),
  restore: restoreSheet,
  'level-up': button => changeGame(button, '/api/level-up', { level: (state.character.level ?? 1) + 1 }, 'Niveau gagné.'),
  'toggle-enemy': button => {
    const { id: enemyId, encounterId } = button.dataset;
    if (encounterId) return changeGame(button, '/api/encounters', { action: 'remove', id: encounterId }, 'Ennemi retiré.');
    const target = app.querySelector('#enemy-target').value;
    return changeGame(button, '/api/encounters', { action: 'spawn', enemyId, target }, 'Ennemi à l’écran.');
  },
  'remove-enemy': button => changeGame(button, '/api/encounters', { action: 'remove', id: button.dataset.id }, 'Ennemi retiré.'),
  'play-intro': () => changeScene('show', 'intro'),
  gabriel: changeGabriel,
  chapter: changeChapter,
  'roll-die': rollDice,
  'chapter-sound-toggle': async () => {
    try { await chapterAudio.toggle(); paint(); }
    catch { toast('Le navigateur ne permet pas d’activer le son du chapitre.', true); }
  },
  sound,
  fullscreen: async () => {
    try { await app.querySelector('.projection').requestFullscreen(); }
    catch { toast('Le plein écran n’est pas disponible dans ce navigateur.', true); }
  },
};
app.addEventListener('click', event => {
  const tab = event.target.closest('[data-mj-tab]');
  if (tab) selectMasterTab(tab);
  const page = event.target.closest('[data-story-page]');
  if (page && story) storySection(story, Number(page.dataset.storyPage), true);
  const button = event.target.closest('button[data-action]');
  if (button) actions[button.dataset.action]?.(button);
});
app.addEventListener('keydown', event => {
  if (!event.target.matches('[data-mj-tab]')) return;
  const tabs = [...app.querySelectorAll('[data-mj-tab]')];
  let index = tabs.indexOf(event.target);
  if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
  else if (event.key === 'ArrowLeft') index = (index - 1 + tabs.length) % tabs.length;
  else if (event.key === 'Home') index = 0;
  else if (event.key === 'End') index = tabs.length - 1;
  else return;
  event.preventDefault();
  tabs[index].focus();
  selectMasterTab(tabs[index]);
});
app.addEventListener('input', event => {
  if (event.target.matches('[data-chapter-volume]')) event.target.nextElementSibling.textContent = `${event.target.value} %`;
  if (event.target.id !== 'code') return;
  setDigits(event.target);
  app.querySelector('#login-error').textContent = '';
});
app.addEventListener('change', event => {
  if (event.target.matches('#edit-form select[name="outfit"]')) {
    const { form, value } = event.target;
    const selected = state.outfits?.find(option => option.id === value);
    form.querySelector('[data-skin-preview]').src = portraitAsset({ id: form.dataset.id, outfit: value, skinAsset: selected?.asset });
  }
  if (event.target.matches('[data-chapter-volume]')) setChapterVolume(event.target);
  if (event.target.id === 'enemy-target') paintEnemyDesk();
  if (event.target.id !== 'media-file') return;
  upload(event.target.files[0]);
  event.target.value = '';
});
app.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id === 'login-form') enter(event.target);
  if (event.target.id === 'edit-form') saveSheet(event.target);
});

readAccess();
show(projection ? 'projection' : 'lobby');
window.addEventListener('hashchange', () => {
  const previousAccess = screenAccess;
  if (!readAccess() || previousAccess === screenAccess) return;
  acceptedNumber = ++refreshNumber;
  state = null;
  online = null;
  show(projection ? 'projection' : 'lobby');
  followRoom();
});
async function followRoom() {
  clearTimeout(roomTimer);
  const tick = ++roomTick;
  await refresh();
  if (tick !== roomTick) return;
  const audible = (chapterAudio.enabled && state?.chapter?.scene)
    || (soundEnabled && state?.scene?.media.kind === 'video' && state.scene.playing);
  const delay = view === 'lobby' && !token ? 5000 : 950;
  roomTimer = setTimeout(followRoom, document.hidden && !audible ? 10000 : delay);
}
document.addEventListener('visibilitychange', () => { followRoom(); });
followRoom();
