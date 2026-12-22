// Highlights the navigation link for the section being read, keeps the footer
// year current, switches between light and dark, runs the mood slider, wakes the project demos early, and
// plays blog videos.
(() => {
  'use strict';

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const links = new Map();
  document.querySelectorAll('.nav nav a[href^="#"]').forEach((a) => {
    links.set(a.getAttribute('href').slice(1), a);
  });
  const sections = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  if (!sections.length) return;

  function update() {
    const vh = window.innerHeight;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    // Same sliding reference line the background uses: top of the window at
    // the top of the page, bottom of the window at the end.
    const line = vh * Math.min(1, Math.max(0, window.scrollY / max));
    let active = sections[0];
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= line + 1) active = s;
    }
    links.forEach((a, id) => {
      if (id === active.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();

// Light/dark button. The page follows the visitor's system setting until they
// press it; after that their choice is kept in this browser. Choosing the same
// look as the system goes back to following the system.
(() => {
  'use strict';

  const button = document.getElementById('theme-toggle');
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const KEY = 'theme';
  if (!button) return;

  let chosen = null;
  try { chosen = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  if (chosen !== 'light' && chosen !== 'dark') chosen = null;

  const systemTheme = () => (system.matches ? 'dark' : 'light');

  function show(theme) {
    const changed = root.dataset.theme !== theme;
    if (changed) root.classList.add('theme-switching');
    root.dataset.theme = theme;
    const other = theme === 'dark' ? 'light' : 'dark';
    button.setAttribute('aria-label', `Switch to ${other} mode`);
    button.title = other === 'dark' ? 'Dark mode' : 'Light mode';
    if (changed) {
      document.dispatchEvent(new Event('themechange'));   // background.js repaints
      getComputedStyle(root).color;                       // apply the new colours before transitions return
      setTimeout(() => root.classList.remove('theme-switching'), 50);
    }
  }

  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    chosen = next === systemTheme() ? null : next;
    try {
      if (chosen) localStorage.setItem(KEY, chosen);
      else localStorage.removeItem(KEY);
    } catch (e) { /* private mode */ }
    show(next);
  });

  system.addEventListener('change', () => { if (!chosen) show(systemTheme()); });
  show(chosen || systemTheme());
})();

// "How's your week going?" The slider has no labels on purpose: the visitor
// answers by feel, and the background and a short line respond.
(() => {
  'use strict';

  const slider = document.getElementById('mood');
  const reply = document.getElementById('mood-reply');
  if (!slider || !reply) return;

  const KEY = 'week-mood';
  // [up to this point on the slider, label for screen readers, reply]
  const REPLIES = [
    [0.2, 'rough week', 'I’ve slowed things down for you :)'],
    [0.4, 'tough week', 'The weekend’s coming!'],
    [0.6, 'okay week', 'Not bad at all'],
    [0.8, 'good week', 'Love to hear it'],
    [1.01, 'great week', 'Let\'s goooooo!!'],
  ];

  // The fill colour follows the answer, through the site's own section colours:
  // calm blue at the low end, sage in the middle, warm amber at the top.
  const box = slider.closest('.mood-slider');

  const STOPS = [[127, 163, 200], [143, 176, 138], [224, 154, 79]];

  function paint(v) {
    if (!box) return;
    const t = v * 2;
    const [a, b] = t < 1 ? [STOPS[0], STOPS[1]] : [STOPS[1], STOPS[2]];
    const f = t < 1 ? t : t - 1;
    const c = a.map((x, i) => Math.round(x + (b[i] - x) * f));
    box.style.setProperty('--v', v.toFixed(4));
    box.style.setProperty('--mood-fill', `rgb(${c.join(', ')})`);
  }

  function respond(value, remember) {
    const v = Math.min(1, Math.max(0, value / 100));
    const [, label, text] = REPLIES.find(([upTo]) => v < upTo);
    paint(v);
    slider.setAttribute('aria-valuetext', label);
    reply.textContent = text;
    reply.classList.add('shown');
    if (window.livingBackground) window.livingBackground.setMood(v);
    if (remember) {
      try { localStorage.setItem(KEY, String(Math.round(value))); } catch (e) { /* private mode */ }
    }
  }

  slider.addEventListener('input', () => respond(Number(slider.value), true));
  // A pressed state for browsers without :has()
  slider.addEventListener('pointerdown', () => box && box.classList.add('dragging'));
  window.addEventListener('pointerup', () => box && box.classList.remove('dragging'));

  paint(Number(slider.value) / 100);
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  if (saved !== null && !Number.isNaN(Number(saved))) {
    slider.value = saved;
    respond(Number(saved), false);
  }
})();

// The project demos run on Render's free plan, which puts them to sleep after
// about 15 minutes without visitors and takes 15 to 30 seconds to wake them.
// Pinging them as soon as someone opens this page means they are usually
// awake by the time a visitor scrolls down and clicks.
(() => {
  'use strict';

  const urls = [...document.querySelectorAll('a[data-wake]')].map((a) => a.href);
  if (!urls.length) return;

  const KEY = 'demos-woken-at';
  const EVERY_MS = 10 * 60 * 1000;   // no need to ping more often than this

  function wake() {
    let last = 0;
    try { last = Number(sessionStorage.getItem(KEY)) || 0; } catch (e) { /* private mode */ }
    if (Date.now() - last < EVERY_MS) return;
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) { /* private mode */ }
    // no-cors: the response can't be read, but the request still wakes the server.
    urls.forEach((url) => {
      fetch(url, { mode: 'no-cors', cache: 'no-store', credentials: 'omit' }).catch(() => {});
    });
  }

  // Shortly after the page has loaded, so it never slows the page itself.
  window.addEventListener('load', () => setTimeout(wake, 800));
  // And again if the visitor comes back to the tab, or reaches for a card, after a long while.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  document.querySelectorAll('a[data-wake]').forEach((a) => {
    a.addEventListener('pointerenter', wake);
    a.addEventListener('focus', wake);
  });
})();

// Blog posts with music: YouTube videos and SoundCloud tracks.
// Until someone presses a cover, only the cover image (stored on this site)
// is shown, so YouTube and SoundCloud are not contacted at all. Pressing it
// opens the player under the post and starts it; after that the cover works
// as a play/pause button. One post plays at a time. While one plays, the
// background moves with it, pulsing on the beat if the post has data-bpm.
(() => {
  'use strict';

  const posts = [...document.querySelectorAll('.post[data-kind]')];
  if (!posts.length) return;

  const scripts = {};
  function loadScript(src, ready) {
    if (!scripts[src]) {
      scripts[src] = new Promise((resolve, reject) => {
        const done = ready();
        if (done) { resolve(done); return; }
        const tag = document.createElement('script');
        tag.src = src;
        tag.onerror = reject;
        if (src.includes('youtube')) {
          const previous = window.onYouTubeIframeAPIReady;
          window.onYouTubeIframeAPIReady = () => { if (previous) previous(); resolve(ready()); };
        } else {
          tag.onload = () => resolve(ready());
        }
        document.head.appendChild(tag);
      });
    }
    return scripts[src];
  }
  const youtubeApi = () => loadScript('https://www.youtube.com/iframe_api', () => window.YT && window.YT.Player && window.YT);
  const soundcloudApi = () => loadScript('https://w.soundcloud.com/player/api.js', () => window.SC && window.SC.Widget && window.SC);

  const bg = () => window.livingBackground;
  let active = null;   // the post whose music is driving the background

  function syncBackground(post) {
    if (active !== post || !bg()) return;
    bg().setMusic({ playing: true, bpm: Number(post.dataset.bpm) || 0, time: post.ctrl.time() });
  }

  function onState(post, playing) {
    const art = post.querySelector('.post-art');
    const title = post.querySelector('.post-title').textContent.trim();
    post.classList.toggle('is-playing', playing);
    if (art) art.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${title}`);
    clearInterval(post.timer);
    if (playing) {
      if (active && active !== post && active.ctrl) active.ctrl.pause();
      active = post;
      syncBackground(post);
      // Re-sync with the player's clock now and then, so seeking or buffering
      // never leaves the pulse off the beat for long.
      post.timer = setInterval(() => syncBackground(post), 2000);
    } else if (active === post) {
      if (bg()) bg().setMusic({ playing: false });
      active = null;
    }
  }

  // Shown in the panel when a player can't play the post on this device.
  function showFallback(post, box) {
    const link = post.querySelector('.post-meta a');
    const note = document.createElement('div');
    note.className = 'player-fallback';
    note.innerHTML = '<p>This one can’t play here on your device.</p>';
    if (link) {
      const a = document.createElement('a');
      a.className = 'btn';
      a.href = link.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = `Watch on ${link.textContent.replace('↗', '').trim()} ↗`;
      note.appendChild(a);
    }
    box.replaceChildren(note);
  }

  function openYouTube(post, box) {
    return youtubeApi().then((YT) => {
      box.classList.add('youtube');
      const slot = document.createElement('div');
      box.appendChild(slot);
      let playing = false;
      const player = new YT.Player(slot, {
        videoId: post.dataset.id,
        playerVars: { autoplay: 1, rel: 0, playsinline: 1, origin: location.origin },
        events: {
          onReady: (e) => e.target.playVideo(),
          onStateChange: (e) => {
            playing = e.data === YT.PlayerState.PLAYING;
            onState(post, playing);
          },
          // YouTube refused to play it here (for example, a music rights
          // claim that blocks playback on other sites on some devices).
          onError: () => {
            playing = false;
            onState(post, false);
            showFallback(post, box);
          },
        },
      });
      return {
        toggle: () => (playing ? player.pauseVideo() : player.playVideo()),
        play: () => player.playVideo(),
        pause: () => player.pauseVideo(),
        time: () => player.getCurrentTime(),
      };
    });
  }

  function openSoundCloud(post, box) {
    return soundcloudApi().then((SC) => {
      box.classList.add('soundcloud');
      const track = encodeURIComponent(`https://api.soundcloud.com/tracks/${post.dataset.id}`);
      const iframe = document.createElement('iframe');
      iframe.title = post.querySelector('.post-title').textContent.trim();
      iframe.allow = 'autoplay; encrypted-media';
      iframe.src = 'https://w.soundcloud.com/player/?url=' + track +
        '&auto_play=true&visual=false&show_artwork=false&hide_related=true' +
        '&show_comments=false&show_reposts=false&show_teaser=false&color=%234c80b8';
      box.appendChild(iframe);
      const widget = SC.Widget(iframe);
      let position = 0;   // ms, kept fresh by the widget's progress events
      const E = SC.Widget.Events;
      widget.bind(E.READY, () => widget.play());
      widget.bind(E.PLAY_PROGRESS, (e) => { position = e.currentPosition; });
      widget.bind(E.PLAY, () => onState(post, true));
      widget.bind(E.PAUSE, () => onState(post, false));
      widget.bind(E.FINISH, () => onState(post, false));
      return {
        toggle: () => widget.toggle(),
        play: () => widget.play(),
        pause: () => widget.pause(),
        time: () => position / 1000,
      };
    });
  }

  // Open or close a post's player panel. Closing also pauses it, so nothing
  // keeps playing out of sight; pressing the cover opens it again.
  function setOpen(post, open) {
    post.classList.toggle('is-open', open);
    const drawer = post.querySelector('.post-drawer');
    if (drawer) drawer.inert = !open;
    const hide = post.querySelector('.post-collapse');
    if (hide) hide.setAttribute('aria-expanded', String(open));
  }

  posts.forEach((post) => {
    const art = post.querySelector('.post-art');
    const box = post.querySelector('.post-player');
    const hide = post.querySelector('.post-collapse');
    if (!art || !box) return;
    setOpen(post, false);

    if (hide) {
      hide.addEventListener('click', () => {
        if (post.ctrl) post.ctrl.pause();
        setOpen(post, false);
        art.focus();
      });
    }

    art.addEventListener('click', () => {
      if (post.ctrl) {
        if (post.classList.contains('is-open')) post.ctrl.toggle();
        else { setOpen(post, true); post.ctrl.play(); }
        return;
      }
      if (post.opening) return;
      post.opening = true;
      setOpen(post, true);
      const open = post.dataset.kind === 'youtube' ? openYouTube : openSoundCloud;
      open(post, box).then((ctrl) => {
        post.ctrl = ctrl;
      }).catch(() => {
        // The player could not be loaded: open the post's own link instead.
        setOpen(post, false);
        const link = post.querySelector('.post-meta a');
        if (link) window.open(link.href, '_blank', 'noopener');
      }).finally(() => { post.opening = false; });
    });
  });
})();
