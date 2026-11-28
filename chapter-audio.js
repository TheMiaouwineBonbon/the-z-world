const profiles = {
  ward: { root: 55, music: .11, air: .39, pulse: 1.14, phrase: 11 },
  tense: { root: 49, music: .23, air: .28, pulse: 2.7, phrase: 7 },
  hunt: { root: 46.25, music: .44, air: .23, pulse: 0, phrase: 4.5 },
  escape: { root: 55, music: .5, air: .36, pulse: 0, phrase: 3.6 },
  night: { root: 41.2, music: .2, air: .34, pulse: 0, phrase: 10 },
  blackout: { root: 46.25, music: .29, air: .12, pulse: 0, phrase: 7 },
  quiet: { root: 49, music: .11, air: .12, pulse: 0, phrase: 12 },
};

export function createChapterAudio() {
  let ctx, noise, air, buses, clock, sound, receivedAt, serverTime, lastCue, nextPulse = 0, nextPhrase = 0, lastMix;
  let enabled = false;

  function gain(value, destination) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(destination);
    return node;
  }

  function voice(out, source, at, length, volume, color) {
    const envelope = gain(.0001, out);
    let filter;
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + Math.min(.036, length / 5));
    envelope.gain.exponentialRampToValueAtTime(.0001, at + length);
    if (color) {
      filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = color;
      filter.Q.value = .72;
      source.connect(filter).connect(envelope);
    } else source.connect(envelope);
    source.onended = () => {
      source.disconnect();
      filter?.disconnect();
      envelope.disconnect();
    };
    source.start(at);
    source.stop(at + length + .02);
  }

  function tone(out, at, length, start, end, volume, type = 'sine', color) {
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(start, at);
    source.frequency.exponentialRampToValueAtTime(end, at + length);
    voice(out, source, at, length, volume, color);
  }

  function rustle(out, at, length, color, volume) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    voice(out, source, at, length, volume, color);
  }

  function trigger(id, at, out = buses.effects) {
    switch (id) {
      case 'monitor':
        tone(out, at, .12, 920, 890, .12);
        break;
      case 'vent':
        rustle(out, at, 2.3, 260, .33);
        tone(out, at, 2.1, 73, 65, .15);
        break;
      case 'steps':
        for (const step of [0, .32, .67, 1.04]) {
          rustle(out, at + step, .19, 190, .35);
          tone(out, at + step, .13, 115, 42, .38, 'triangle');
        }
        break;
      case 'door':
        tone(out, at, .75, 520, 178, .15, 'sawtooth', 620);
        rustle(out, at + .65, .42, 340, .44);
        tone(out, at + .67, .27, 96, 35, .47, 'triangle');
        break;
      case 'phone':
        for (const ring of [0, .19, .68, .87]) {
          tone(out, at + ring, .14, 1046, 1046, .15, 'triangle');
          tone(out, at + ring, .14, 1318, 1318, .10, 'triangle');
        }
        break;
      case 'alarm':
        for (const ring of [0, .34, .68, 1.02, 1.36]) tone(out, at + ring, .28, 545, 865, .20, 'square', 740);
        break;
      case 'scream':
        tone(out, at, .94, 510, 295, .22, 'sawtooth', 1060);
        tone(out, at + .08, 1.04, 590, 369, .13, 'triangle');
        rustle(out, at + .30, .84, 1750, .19);
        break;
      case 'growl':
        tone(out, at, 1.28, 75, 36, .45, 'sawtooth', 185);
        rustle(out, at + .14, .97, 510, .38);
        tone(out, at + .13, .82, 104, 57, .21, 'triangle');
        break;
      case 'glass':
        rustle(out, at, .24, 3700, .46);
        for (const [delay, pitch] of [[.08, 2330], [.14, 4020], [.24, 2860], [.39, 1930], [.53, 3310]]) {
          tone(out, at + delay, .21, pitch, pitch * .88, .16);
        }
        break;
      case 'radio':
        for (const [delay, length] of [[0, .19], [.24, .31], [.67, .14], [.94, .33]]) rustle(out, at + delay, length, 1420, .44);
        tone(out, at + 1.16, .17, 850, 530, .12, 'square');
        break;
    }
  }

  function initialize() {
    ctx = new AudioContext();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -17;
    limiter.connect(ctx.destination);
    const master = gain(.58, limiter);
    buses = { music: gain(0, master), effects: gain(0, master), ambience: gain(0, master) };
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const values = noise.getChannelData(0);
    for (let index = 0; index < values.length; index += 1) values[index] = Math.random() * 2 - 1;
    const ventilation = ctx.createBufferSource();
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 375;
    air = gain(0, buses.ambience);
    ventilation.buffer = noise;
    ventilation.loop = true;
    ventilation.connect(low).connect(air);
    ventilation.start();
  }

  function tick() {
    if (!enabled || !sound || sound.silent) return;
    const profile = profiles[sound.profile] ?? profiles.quiet;
    const at = ctx.currentTime + .03;
    if (profile.pulse && at >= nextPulse) {
      trigger('monitor', at, buses.ambience);
      nextPulse = at + profile.pulse;
    }
    if (at >= nextPhrase) {
      const length = Math.min(profile.phrase + 1, 8);
      tone(buses.music, at, length, profile.root, profile.root * .97, .50, 'triangle');
      tone(buses.music, at + .31, length * .8, profile.root * 1.5, profile.root * 1.474, .22, 'sine');
      tone(buses.music, at + 1.02, length * .53, profile.root * 2.38, profile.root * 2.39, .12, 'sine');
      nextPhrase = at + profile.phrase;
    }
  }

  function mix() {
    if (!ctx) return;
    const stamp = JSON.stringify([sound?.profile, sound?.volumes, sound?.silent, Boolean(sound?.cue)]);
    if (stamp !== lastMix) {
      lastMix = stamp;
      const profile = profiles[sound?.profile] ?? profiles.quiet;
      const playing = sound && !sound.silent;
      const at = ctx.currentTime;
      buses.music.gain.setTargetAtTime(playing ? profile.music * sound.volumes.music / 100 : 0, at, .14);
      buses.ambience.gain.setTargetAtTime(playing ? sound.volumes.ambience / 100 : 0, at, .23);
      buses.effects.gain.setTargetAtTime(sound && (!sound.silent || sound.cue) ? sound.volumes.effects / 100 : 0, at, .08);
      air.gain.setTargetAtTime(playing ? profile.air : 0, at, .25);
      nextPhrase = nextPulse = at;
    }
    const cue = sound?.cue;
    if (enabled && cue && lastCue !== cue.id && serverTime + performance.now() - receivedAt - cue.at < 3500) {
      lastCue = cue.id;
      trigger(cue.sound, ctx.currentTime + .07);
    }
  }

  return {
    get enabled() { return enabled; },
    update(next, time) {
      sound = next;
      serverTime = time;
      receivedAt = performance.now();
      mix();
    },
    async toggle() {
      if (enabled) {
        enabled = false;
        clearInterval(clock);
        await ctx.suspend();
        return;
      }
      if (!ctx) initialize();
      await ctx.resume();
      enabled = true;
      mix();
      tick();
      clock = setInterval(tick, 90);
    },
  };
}
