const types = { dialogue: 'Dialogue', document: 'Document', phone: 'Téléphone', radio: 'Radio', environment: 'Découverte', sequence: 'Séquence' };
const names = { marine: 'Marine', dylan: 'Dylan', johane: 'Johane' };
const channels = { music: 'Musique', effects: 'Bruitages', ambience: 'Ambiance' };
const effects = { monitor: 'Moniteur', vent: 'Ventilation', steps: 'Pas', door: 'Porte', phone: 'Téléphone', alarm: 'Alarme', scream: 'Cri lointain', growl: 'Grognement', glass: 'Verre brisé', radio: 'Interférences radio' };

export function chapterPanel() {
  return '<section id="chapitre" class="panel chapter-panel" aria-labelledby="chapter-title" hidden><div data-chapter></div></section>';
}

export function chapterInterface({ asset, escape, icon }) {
  const button = (action, label, id = '', extra = '', style = '') => `<button type="button" class="button small ${style}" data-action="chapter" data-step="${action}" data-id="${escape(id)}" ${extra}>${escape(label)}</button>`;
  const p = text => `<p>${escape(text)}</p>`;
  const picture = (image, alt = '') => image ? `<img src="${asset(image)}" alt="${escape(alt)}" loading="lazy">` : '';

  function cardBody(card) {
    if (card.kind === 'dialogue') return `<div class="chapter-dialogue">${card.lines.map(([person, text]) => `<div class="chapter-line">${picture(`${person}.jpg`)}<div><strong>${names[person]}</strong>${p(text)}</div></div>`).join('')}</div>`;
    if (card.kind === 'sequence') {
      if (!card.frame) return p(`${card.frames.length} plans à dévoiler dans l’ordre.`);
      return `<div class="chapter-frame">${picture(card.frame.image)}<h4>${escape(card.frame.title)}</h4>${p(card.frame.text)}</div>`;
    }
    const body = card.body.map(p).join('');
    if (card.kind === 'phone') return `<div class="chapter-phone">${body}</div>`;
    if (card.kind === 'radio') return `<div class="chapter-radio" aria-label="Transcription radio"><div class="radio-wave" aria-hidden="true"></div>${body}</div>`;
    return `${picture(card.image)}${body}`;
  }

  function handout(card, action = '') {
    return `<details class="chapter-card" data-kind="${card.kind}" data-persist="${card.id}"><summary><span class="chapter-type">${types[card.kind]}</span><strong>${escape(card.title)}</strong></summary><div class="chapter-card-content">${cardBody(card)}${action}</div></details>`;
  }

  function sceneBanner(scene) {
    return `<div class="chapter-scene" data-tone="${escape(scene.tone)}">${picture(scene.image)}<div><span class="chapter-zone">${escape(scene.zone)}</span><h3>${escape(scene.title)}</h3>${p(scene.text)}</div></div>`;
  }

  function goals(chapter) {
    return `<div class="chapter-objectives"><h3>Objectifs</h3><p class="chapter-current-goal">${escape(chapter.scene.goal)}</p><ul>${chapter.goals.map(goal => `<li class="${goal.done ? 'done' : ''}"><span>${escape(goal.label)}</span><small>${goal.done ? 'Accompli' : 'À faire'}</small></li>`).join('')}</ul></div>`;
  }

  function choicePanel(chapter, master) {
    const { offer, guide } = chapter;
    if (!offer) {
      if (!master || !guide?.question) return '';
      const selected = guide.options.find(option => option.id === guide.decision);
      if (selected) return `<div class="chapter-choice"><h3>${escape(guide.question)}</h3><strong>${escape(selected.label)}</strong>${p(selected.effect)}</div>`;
      return `<div class="chapter-choice"><h3>${escape(guide.question)}</h3><ul class="chapter-branches">${guide.options.map(option => `<li><strong>${escape(option.label)}</strong>${p(option.effect)}</li>`).join('')}</ul>${button('offer', 'Ouvrir le choix', '', '', 'primary')}</div>`;
    }
    const opts = offer.options.map(option => {
      const checked = offer.vote === option.id;
      const label = master ? `Valider · ${option.label}` : option.label;
      return button(master ? 'decide' : 'vote', label, option.id, `data-round="${offer.id}"${master ? '' : ` aria-pressed="${checked}"`}`);
    }).join('');
    const responses = master ? `<dl class="chapter-votes">${Object.entries(names).map(([id, name]) => `<div><dt>${name}</dt><dd>${escape(offer.options.find(option => option.id === offer.votes[id])?.label ?? 'En attente')}</dd></div>`).join('')}</dl>` : '';
    return `<div class="chapter-choice"><h3>${escape(offer.prompt)}</h3>${responses}<div class="action-row">${opts}</div>${!master && offer.vote ? '<small>Ton choix est enregistré. Tu peux le modifier avant la décision.</small>' : ''}</div>`;
  }

  function soundDesk(chapter) {
    const { volumes, silent } = chapter.sound;
    const sliders = Object.entries(channels).map(([id, label]) => `<label>${label}<input type="range" data-chapter-volume="${id}" min="0" max="100" value="${volumes[id]}"><output>${volumes[id]} %</output></label>`).join('');
    const cues = chapter.sounds.map(id => button('cue', effects[id], id)).join('');
    return `<details id="son-chapitre" class="chapter-sound" data-persist="sound" open><summary><strong>Régie sonore</strong><span>${silent ? 'Silence' : 'Mix de la scène'}</span></summary><div><div class="chapter-mix">${sliders}</div><div class="action-row chapter-fx">${button('silence', silent ? 'Reprendre l’ambiance' : 'Silence', '', `data-value="${!silent}"`)}${cues}</div></div></details>`;
  }

  function sequencePanel(chapter, master) {
    const card = chapter.revealed.find(item => item.id === chapter.sequence?.id && item.sceneId === chapter.scene.id);
    if (!card) return '';
    const step = chapter.sequence.step;
    const next = master && step + 1 < card.frames.length ? button('frame', 'Plan suivant', card.id, '', 'primary') : '';
    const frame = master ? card.frames[step] : card.frame;
    return `<div class="chapter-sequence"><span class="chapter-zone">Séquence · Plan ${step + 1}</span>${cardBody({ ...card, frame })}${next}</div>`;
  }

  function bilan(chapter, full) {
    const { bilan: end } = chapter;
    if (!end || chapter.scene.id !== 'bilan') return '';
    const outcome = { save: 'Gabriel accompagne le groupe.', leave: 'Gabriel est resté dans l’hôpital.' };
    const list = (title, values) => `<div><h4>${title}</h4>${values.length ? `<ul>${values.map(value => `<li>${escape(value)}</li>`).join('')}</ul>` : p('Aucun élément consigné.')}</div>`;
    const decisions = chapter.decisions.map(item => `${item.label} · ${item.effect}`);
    if (chapter.gabriel) decisions.push(outcome[chapter.gabriel]);
    const playerNotes = full ? list('État du groupe', end.players.map(actor => `${actor.name} · Niveau ${actor.level} · Vitalité ${actor.health}/20 · Sang-froid ${actor.nerve}/20`)) : '';
    return `<div class="chapter-bilan"><h3>Compte rendu</h3>${p(end.duration ? `Durée jouée · ${end.duration} min` : 'Durée jouée · moins d’une minute')}<div class="chapter-bilan-grid">${list('Décisions et conséquences', decisions)}${list('Scènes jouées', end.scenes)}${list('Pièces découvertes', end.pieces)}${playerNotes}</div></div>`;
  }

  function mjDesk(chapter) {
    if (!chapter.scene) return `<div class="chapter-onboarding">${picture('service-neuro.jpg')}<div><h3>Une garde ordinaire</h3>${p('Commencez dans le service de neurologie. Joue l’intro depuis l’ouverture de la partie, puis lance la première scène du scénario.')}${p('Pour une partie courte, choisis avec le groupe un seul détour avant la fuite. Pour une partie longue, laisse le temps d’explorer les étages et les locaux techniques.')}${button('scene', 'Commencer le chapitre', 'garde', '', 'primary')}</div></div>
      <details class="chapter-secret" data-persist="secret"><summary>Vérité du scénario · Réservée au MJ</summary>${p(chapter.secret)}</details>`;
    const { scene, guide } = chapter;
    const outline = chapter.outline.map(item => `<button class="chapter-nav-item ${item.id === scene.id ? 'selected' : ''}" data-action="chapter" data-step="scene" data-id="${item.id}" ${item.id === scene.id ? 'aria-current="step"' : ''}><strong>${escape(item.title)}</strong><span>${escape(item.zone)} · ${escape(item.time)}${chapter.visited.includes(item.id) ? ' · Jouée' : ''}</span></button>`).join('');
    const links = guide.links.map(id => button('scene', chapter.outline.find(item => item.id === id).title, id)).join('');
    const cards = guide.cards.map(card => {
      const revealed = chapter.revealed.some(item => item.id === card.id);
      return handout(card, revealed ? '<small class="chapter-sent">Au journal des joueurs</small>' : button('reveal', 'Montrer aux joueurs', card.id, '', 'primary'));
    }).join('');
    const baby = scene.id === 'gabriel' ? '<button class="button" data-action="gabriel" data-step="open">Ouvrir le vote de Gabriel</button>' : '';
    return `<div class="chapter-desk"><nav class="chapter-nav" aria-label="Scènes du chapitre">${outline}</nav><div class="chapter-play">
      ${sceneBanner(scene)}
      <div class="chapter-notes"><h3>À jouer · ${escape(guide.time)}</h3>${guide.notes.map(p).join('')}${baby}</div>
      ${choicePanel(chapter, true)}
      ${cards ? `<div class="chapter-handouts"><h3>Pièces de cette scène</h3>${cards}</div>` : ''}
      ${sequencePanel(chapter, true)}${bilan(chapter, true)}
      ${links ? `<div class="chapter-routes"><h3>Scènes possibles ensuite</h3><div class="action-row">${links}</div></div>` : ''}
      ${goals(chapter)}
    </div></div>${soundDesk(chapter)}
    <details class="chapter-secret" data-persist="secret"><summary>Vérité du scénario · Réservée au MJ</summary>${p(chapter.secret)}</details>`;
  }

  function playerDesk(chapter, projection) {
    const spot = chapter.revealed.filter(card => card.sceneId === chapter.scene.id && card.kind !== 'sequence').at(-1);
    const latest = spot ? `<article class="chapter-card chapter-spot" data-kind="${spot.kind}"><div class="chapter-spot-title"><span class="chapter-type">${types[spot.kind]}</span><h3>${escape(spot.title)}</h3></div><div class="chapter-card-content">${cardBody(spot)}</div></article>` : '';
    const journal = chapter.revealed.length ? `<details class="chapter-journal" data-persist="journal"><summary>Journal · ${chapter.revealed.length} ${chapter.revealed.length > 1 ? 'pièces' : 'pièce'}</summary><div>${chapter.revealed.map(card => handout(card)).join('')}</div></details>` : '';
    const interaction = projection ? '' : choicePanel(chapter, false);
    return `<div class="chapter-public">${sceneBanner(chapter.scene)}${interaction}${sequencePanel(chapter, false)}${latest}${bilan(chapter, false)}${goals(chapter)}${journal}</div>`;
  }

  return function paintChapter(mount, chapter, role, enabled, replaceChanged) {
    if (!mount) return;
    const panel = mount.closest('.chapter-panel');
    const master = role === 'mj';
    panel.hidden = !(chapter && (master || chapter.scene));
    if (panel.hidden) return;
    const previous = new Map([...mount.querySelectorAll('details[data-persist]')].map(node => [node.dataset.persist, node.open]));
    const focusedVolume = document.activeElement?.dataset.chapterVolume;
    const soundButton = chapter.scene ? `<button type="button" class="button small" data-action="chapter-sound-toggle" aria-pressed="${enabled}">${icon(enabled ? 'sound' : 'mute')}${enabled ? 'Couper le son du chapitre' : 'Activer le son du chapitre'}</button>` : '';
    const title = `<header class="panel-header chapter-header"><div><p>Chapitre 1${master ? ' · 2 à 3 heures' : ''}</p><h2 id="chapter-title">${escape(chapter.title)}</h2></div><div class="action-row">${master && chapter.scene ? '<a class="button small" href="#son-chapitre">Régie sonore</a>' : ''}${soundButton}</div></header>`;
    replaceChanged(mount, `${title}${master ? mjDesk(chapter) : playerDesk(chapter, role === 'projection')}`);
    for (const node of mount.querySelectorAll('details[data-persist]')) {
      if (previous.has(node.dataset.persist)) node.open = previous.get(node.dataset.persist);
    }
    if (focusedVolume) mount.querySelector(`[data-chapter-volume="${focusedVolume}"]`)?.focus({ preventScroll: true });
  };
}
