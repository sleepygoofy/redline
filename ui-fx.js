(() => {
  const { gsap, Howl, Phaser } = window;
  if (!gsap || !Howl || !Phaser) {
    console.error('[ui-fx] GSAP, Howler, and Phaser must load before ui-fx.js.');
    return;
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speed = reducedMotion ? 0.55 : 1;
  const toneSpecs = [
    ['tap', 0.07, 720, 920],
    ['menu', 0.15, 440, 700],
    ['score', 0.22, 660, 1180],
    ['success', 0.34, 520, 1560],
    ['crash', 0.38, 180, 75],
  ];
  const rate = 22050;
  const gap = 0.025;
  const sprites = {};
  let sampleCount = 0;
  for (const [name, seconds] of toneSpecs) {
    const count = Math.ceil(seconds * rate);
    sprites[name] = [Math.round(sampleCount / rate * 1000), Math.round(seconds * 1000)];
    sampleCount += count + Math.ceil(gap * rate);
  }
  const wavBytes = new Uint8Array(44 + sampleCount * 2);
  const wav = new DataView(wavBytes.buffer);
  const write = (offset, value) => { for (let i = 0; i < value.length; i++) wavBytes[offset + i] = value.charCodeAt(i); };
  write(0, 'RIFF'); wav.setUint32(4, 36 + sampleCount * 2, true); write(8, 'WAVE'); write(12, 'fmt ');
  wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); write(36, 'data'); wav.setUint32(40, sampleCount * 2, true);
  let offset = 0;
  for (const [, seconds, startHz, endHz] of toneSpecs) {
    const count = Math.ceil(seconds * rate);
    for (let i = 0; i < count; i++) {
      const t = i / rate, progress = i / count;
      const frequency = startHz + (endHz - startHz) * progress;
      const envelope = Math.pow(1 - progress, 2.2);
      const signal = Math.sin(2 * Math.PI * frequency * t) + Math.sin(2 * Math.PI * frequency * 1.51 * t) * 0.28;
      wav.setInt16(44 + (offset + i) * 2, Math.round(signal * envelope * 6200), true);
    }
    offset += count + Math.ceil(gap * rate);
  }
  let binary = '';
  for (const byte of wavBytes) binary += String.fromCharCode(byte);
  const uiSounds = new Howl({
    src: ['data:audio/wav;base64,' + btoa(binary)],
    format: ['wav'],
    sprite: sprites,
    volume: 0.45,
    pool: 12,
  });

  let transitionLayer;
  let transitionTitle;
  let transitionDetail;
  let phaserGame;
  let phaserReady = false;
  const pendingPhaserEffects = [];
  let lastPhaserScoreAt = 0;

  function buildTransitionLayer() {
    if (transitionLayer || !document.body) return;
    const style = document.createElement('style');
    style.textContent = `
      #redlineTransition{position:fixed;inset:0;z-index:1800;display:grid;place-content:center;text-align:center;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(ellipse at center,rgba(20,6,9,.88),rgba(2,3,9,.94));clip-path:inset(0 0 100% 0)}
      #redlineTransition strong{display:block;color:#fff;font:900 clamp(38px,10vw,96px)/.95 Arial,sans-serif;letter-spacing:.12em;text-shadow:0 4px 0 #7a1119,0 0 32px #ff273f;transform:skew(-7deg)}
      #redlineTransition span{display:block;margin-top:16px;color:#ffd23f;font:700 clamp(11px,2vw,18px)/1.3 Arial,sans-serif;letter-spacing:.32em}
      #redlinePhaser{position:fixed;inset:0;z-index:1850;pointer-events:none;overflow:hidden}
      #redlinePhaser canvas{display:block;width:100%;height:100%;pointer-events:none}
      @media(prefers-reduced-motion:reduce){#redlineTransition{clip-path:none!important}}
    `;
    document.head.append(style);
    transitionLayer = document.createElement('div');
    transitionLayer.id = 'redlineTransition';
    transitionLayer.setAttribute('aria-hidden', 'true');
    transitionLayer.innerHTML = '<strong></strong><span></span>';
    document.body.append(transitionLayer);
    transitionTitle = transitionLayer.querySelector('strong');
    transitionDetail = transitionLayer.querySelector('span');
    const phaserMount = document.createElement('div');
    phaserMount.id = 'redlinePhaser';
    phaserMount.setAttribute('aria-hidden', 'true');
    document.body.append(phaserMount);
    startPhaser(phaserMount);
  }

  function startPhaser(parent) {
    if (phaserGame) return;
    class RedlineEffects extends Phaser.Scene {
      constructor() {
        super({ key: 'redline-effects' });
        this.bursts = [];
        this.effectLabel = null;
        this.hasRenderedEffects = false;
      }

      create() {
        this.events.on('redline-fx', this.playEffect, this);
        phaserGame.events.on(Phaser.Core.Events.STEP, this.advanceEffects, this);
        phaserGame.events.on(Phaser.Core.Events.POST_RENDER, this.renderEffects, this);
        phaserReady = true;
        pendingPhaserEffects.splice(0).forEach(effect => this.playEffect(effect));
      }

      playEffect({ type, text, color }) {
        const { width, height } = this.scale;
        const centerX = width * 0.5;
        const centerY = type === 'score' ? height * 0.37 : height * 0.48;
        const tint = Phaser.Display.Color.HexStringToColor(color || '#ff334f').color;
        const particleCount = type === 'crash' ? 54 : type === 'transition' ? 36 : 28;
        for (let i = 0; i < particleCount; i++) {
          const angle = Math.PI * 2 * i / particleCount + Math.random() * 0.16;
          const velocity = (type === 'crash' ? 150 : 95) + Math.random() * 240;
          const life = (650 + Math.random() * 650) * speed;
          this.bursts.push({
            x: centerX + (Math.random() - 0.5) * 36,
            y: centerY + (Math.random() - 0.5) * 22,
            vx: Math.cos(angle) * velocity,
            vy: Math.sin(angle) * velocity - 28,
            radius: 2 + Math.random() * (type === 'crash' ? 5 : 3),
            tint: `#${tint.toString(16).padStart(6, '0')}`,
            life,
            age: 0,
          });
        }
        if (text) {
          this.effectLabel = {
            text,
            color: color || '#ffffff',
            x: centerX,
            y: centerY,
            size: Math.round(Math.min(width * (type === 'score' ? 0.05 : 0.085), type === 'score' ? 42 : 72)),
            age: 0,
            life: (type === 'score' ? 880 : 1120) * speed,
            type,
          };
        }
        this.renderEffects();
      }

      advanceEffects(_time, delta) {
        const seconds = Math.min(delta / 1000, 0.05);
        this.bursts = this.bursts.filter(particle => {
          particle.age += delta;
          particle.x += particle.vx * seconds;
          particle.y += particle.vy * seconds;
          particle.vy += 260 * seconds;
          return particle.age < particle.life;
        });
        if (this.effectLabel) {
          this.effectLabel.age += delta;
          if (this.effectLabel.age >= this.effectLabel.life) this.effectLabel = null;
        }
      }

      renderEffects() {
        if (!this.bursts.length && !this.effectLabel && !this.hasRenderedEffects) return;
        const canvas = phaserGame.canvas;
        const context = canvas.getContext('2d');
        if (!context) return;
        const scaleX = canvas.width / Math.max(1, window.innerWidth);
        const scaleY = canvas.height / Math.max(1, window.innerHeight);
        context.save();
        context.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        context.clearRect(0, 0, window.innerWidth, window.innerHeight);
        this.hasRenderedEffects = Boolean(this.bursts.length || this.effectLabel);
        if (!this.hasRenderedEffects) {
          context.restore();
          return;
        }
        for (const particle of this.bursts) {
          const progress = particle.age / particle.life;
          const alpha = Math.max(0, 1 - progress);
          context.globalAlpha = alpha;
          context.shadowBlur = 16 * alpha;
          context.shadowColor = particle.tint;
          context.fillStyle = particle.tint;
          context.beginPath();
          context.arc(particle.x, particle.y, particle.radius * (1 - progress * 0.45), 0, Math.PI * 2);
          context.fill();
        }
        if (this.effectLabel) {
          const { text, color, x, y, size, age, life, type } = this.effectLabel;
          const progress = Math.min(1, age / life);
          const opacity = Math.min(1, 0.3 + age / (120 * speed), (life - age) / (180 * speed));
          const pop = progress < 0.28 ? 0.55 + 0.45 * Math.sin(progress / 0.28 * Math.PI / 2) : 1;
          context.globalAlpha = Math.max(0, opacity);
          context.shadowBlur = type === 'score' ? 20 : 30;
          context.shadowColor = color;
          context.textAlign = 'center';
          context.textBaseline = 'middle';
          context.font = `900 ${size * pop}px Arial, sans-serif`;
          context.lineJoin = 'round';
          context.lineWidth = Math.max(5, size * 0.18);
          context.strokeStyle = '#08070c';
          context.strokeText(text, x, y - progress * (type === 'score' ? 72 : 34));
          context.fillStyle = color;
          context.fillText(text, x, y - progress * (type === 'score' ? 72 : 34));
        }
        context.restore();
      }
    }

    phaserGame = new Phaser.Game({
      type: Phaser.CANVAS,
      parent,
      width: window.innerWidth,
      height: window.innerHeight,
      transparent: true,
      banner: false,
      audio: { noAudio: true },
      render: { antialias: true, transparent: true, clearBeforeRender: true, pixelArt: false },
      scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
      scene: [RedlineEffects],
    });
  }

  function emitPhaser(type, text = '', color = '#ff334f') {
    if (!phaserGame) return;
    const effect = { type, text, color };
    if (!phaserReady) pendingPhaserEffects.push(effect);
    else phaserGame.scene.getScene('redline-effects').events.emit('redline-fx', effect);
  }

  function playCue(name = 'tap', volume = 0.36) {
    uiSounds.volume(volume);
    uiSounds.play(name);
  }

  function transition(kind = 'start') {
    buildTransitionLayer();
    if (!transitionLayer) return;
    const crash = kind === 'crash';
    const title = crash ? 'WIPEOUT' : 'DROP IN';
    transitionTitle.textContent = title;
    transitionDetail.textContent = crash ? 'SHAKE IT OFF · NEXT RUN STARTS NOW' : 'OWN THE LINE · EARN THE SCORE';
    gsap.killTweensOf(transitionLayer);
    gsap.set(transitionLayer, { autoAlpha: 1, clipPath: 'inset(0 0 100% 0)' });
    gsap.timeline({ onComplete: () => gsap.set(transitionLayer, { autoAlpha: 0, clipPath: 'inset(0 0 0 0)' }) })
      .to(transitionLayer, { clipPath: 'inset(0 0 0% 0)', duration: 0.22 * speed, ease: 'power3.in' })
      .to(transitionLayer, { clipPath: 'inset(0 0 100% 0)', duration: 0.46 * speed, delay: 0.28 * speed, ease: 'power3.inOut' });
    playCue(crash ? 'crash' : 'success', crash ? 0.55 : 0.28);
    emitPhaser('transition', title, crash ? '#ff4056' : '#ffd23f');
  }

  document.addEventListener('DOMContentLoaded', buildTransitionLayer, { once: true });
  document.addEventListener('click', event => {
    const button = event.target.closest('button,summary');
    if (button && !button.disabled) playCue('tap', 0.22);
  }, true);
  document.addEventListener('toggle', event => {
    const menu = event.target;
    if (!(menu instanceof HTMLDetailsElement) || menu.id !== 'accountMenu') return;
    const panel = menu.querySelector('#accountPanel');
    if (!panel || panel.hidden) return;
    gsap.killTweensOf(panel);
    if (menu.open) {
      playCue('menu', 0.34);
      gsap.fromTo(panel, { autoAlpha: 0, y: -18, scale: 0.94, rotateX: -8 }, {
        autoAlpha: 1, y: 0, scale: 1, rotateX: 0, duration: 0.42 * speed, ease: 'back.out(1.7)',
      });
    } else {
      gsap.to(panel, { autoAlpha: 0, y: -12, scale: 0.98, duration: 0.2 * speed, ease: 'power2.in' });
    }
  }, true);

  window.RedlineUI = {
    animateScorePopup(popup) {
      gsap.fromTo(popup, { uiY: 26, uiScale: 0.3, uiAlpha: 0 }, {
        uiY: 0, uiScale: 1.55, uiAlpha: 1, duration: 0.34 * speed, ease: 'elastic.out(1, 0.48)',
        onComplete: () => gsap.to(popup, {
          uiY: -40, uiScale: 0.88, uiAlpha: 0, delay: 0.75 * speed,
          duration: 0.48 * speed, ease: 'power3.in',
        }),
      });
      const text = [popup.text, popup.sub].filter(Boolean).join('  ');
      const now = performance.now();
      if (now - lastPhaserScoreAt > 260) {
        lastPhaserScoreAt = now;
        emitPhaser('score', text, popup.col || '#ffd23f');
      }
      playCue('score', 0.28);
    },
    intro(element) {
      gsap.fromTo(element, {
        autoAlpha: 0,
        y: 56,
        scale: 0.86,
        filter: 'blur(14px)',
        boxShadow: '0 0 0 rgba(232,68,68,0)',
      }, {
        autoAlpha: 1,
        y: 0,
        scale: 1,
        filter: 'blur(0px)',
        boxShadow: '0 18px 70px rgba(0,0,0,.76), 0 0 36px rgba(232,68,68,.3)',
        duration: 0.82 * speed,
        ease: 'elastic.out(1, 0.72)',
      });
      const items = [...element.querySelectorAll('h2,label,input,button:not([hidden]),.terms,#accountMessage')];
      gsap.fromTo(items, { autoAlpha: 0, y: 16 }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.42 * speed,
        delay: 0.13 * speed,
        stagger: 0.055 * speed,
        ease: 'power3.out',
      });
      playCue('success', 0.18);
    },
    reveal(element) {
      element.hidden = false;
      gsap.fromTo(element, { autoAlpha: 0, backdropFilter: 'blur(0px)' }, {
        autoAlpha: 1, backdropFilter: 'blur(5px)', duration: 0.28 * speed, ease: 'power2.out',
      });
      const dialog = element.querySelector('[role="dialog"]');
      if (dialog) gsap.fromTo(dialog, { y: 42, scale: 0.88, rotateX: -5 }, {
        y: 0, scale: 1, rotateX: 0, duration: 0.5 * speed, ease: 'back.out(1.6)',
      });
      playCue('menu', 0.34);
    },
    conceal(element, done) {
      gsap.to(element, { autoAlpha: 0, scale: 0.98, duration: 0.22 * speed, ease: 'power2.in', onComplete: () => {
        element.hidden = true;
        gsap.set(element, { clearProps: 'opacity,visibility,transform,backdropFilter' });
        done?.();
      } });
    },
    transition,
    playCue,
  };
})();
