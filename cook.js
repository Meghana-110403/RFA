/* ============================================================
   SAFFRON | cook.js
   Cooking mode: one step at a time in large type, with timers
   read from the text and the screen kept awake.
   Uses helpers from script.js, which must load first.
   ============================================================ */
const Cook = (() => {
    const dialog = $('cookMode');
    let recipe = null, steps = [], at = 0;

    // ── Steps ──
    function listSteps(r) {
        let section = '';
        return getSteps(r).flatMap(s => {
            if (s.heading) { section = s.text; return []; }
            return [{ text: s.text, section }];
        });
    }

    function show(r, step) {
        if (recipe?.id !== r.id || !dialog.open) {
            recipe = r;
            steps = listSteps(r);
            $('cookTitle').textContent = r.title;
            $('cookProgress').replaceChildren(...steps.map(() => el('span')));
            at = -1;
        }
        const next = Math.min(Math.max(step, 1), steps.length) - 1;
        if (!dialog.open) { dialog.showModal(); keepAwake(); }
        $('cookIngredients').replaceChildren(...[...document.querySelectorAll('#mIngredients .ingr-line')].map(line => {
            const li = el('li');
            li.append(...[...line.childNodes].map(n => n.cloneNode(true)));
            return li;
        }));
        if (next === at) return;

        const card = $('cookStep');
        card.classList.remove('turn-next', 'turn-back');
        void card.offsetWidth;   // restart the page-turn animation
        if (at >= 0) card.classList.add(next > at ? 'turn-next' : 'turn-back');
        at = next;

        $('cookCount').textContent = `Step ${at + 1} of ${steps.length}`;
        $('cookSection').textContent = steps[at].section;
        $('cookSection').hidden = !steps[at].section;
        $('cookText').textContent = steps[at].text;
        $('cookText').classList.toggle('is-long', steps[at].text.length > 260);
        $('cookTimers').replaceChildren(...findTimes(steps[at].text).map(seconds => {
            const btn = el('button', 'btn btn-line', `Start ${nameTime(seconds)} timer`);
            btn.type = 'button';
            btn.addEventListener('click', () => startTimer(seconds));
            return btn;
        }));
        [...$('cookProgress').children].forEach((dot, i) => dot.classList.toggle('done', i <= at));
        $('cookBack').disabled = at === 0;
        $('cookNext').textContent = at === steps.length - 1 ? 'Finish' : 'Next step';
        dialog.querySelector('.cook-main').scrollTop = 0;
    }

    function move(by) {
        if (at + by < 0) return;
        if (at + by >= steps.length) dialog.close();
        else navigate({ cook: at + by + 1 }, { replace: true });
    }
    $('cookNext').addEventListener('click', () => move(1));
    $('cookBack').addEventListener('click', () => move(-1));
    dialog.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' && at < steps.length - 1) move(1);
        if (e.key === 'ArrowLeft') move(-1);
    });

    // ── Timers ──
    // Finds "10 minutes", "5 to 10 minutes" (uses the shorter, so you check early), "1 hour and 30 minutes"
    const RANGE = `(${NUM})(?:\\s*(?:-|–|to|or)\\s*${NUM})?\\s*-?\\s*`;
    const TIME = new RegExp(`${RANGE}(?:hours?|hrs?)\\b(?:\\s*(?:and|,)?\\s*(${NUM})\\s*(?:minutes?|mins?)\\b)?|${RANGE}(minutes?|mins?|seconds?|secs?)\\b`, 'gi');

    function findTimes(text) {
        const found = [...text.matchAll(TIME)].map(([, hours, extra, amount, unit]) => Math.round(hours
            ? toNumber(hours) * 3600 + (extra ? toNumber(extra) * 60 : 0)
            : toNumber(amount) * (/^s/i.test(unit) ? 1 : 60)));
        return [...new Set(found)].filter(s => s >= 10 && s <= 24 * 3600);
    }

    function nameTime(seconds) {
        const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
        return [h && `${h} hr`, m && `${m} min`, s && `${s} sec`].filter(Boolean).join(' ');
    }

    function clock(seconds) {
        const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = String(seconds % 60).padStart(2, '0');
        return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
    }

    let timers = [], ticker = null, audio = null;

    function startTimer(seconds) {
        // Sound has to be unlocked by a tap, so do it now rather than when the time is up
        try { audio ??= new AudioContext(); audio.resume(); } catch { /* no sound available */ }
        const row = el('li', 'timer'), time = el('strong', '', clock(seconds)), stop = el('button', 'btn-text', 'Cancel');
        const label = `Step ${at + 1}, ${nameTime(seconds)}`;
        stop.type = 'button';
        stop.setAttribute('aria-label', `Cancel timer: ${label}`);
        row.append(time, el('span', '', label), stop);
        const timer = { ends: Date.now() + seconds * 1000, row, time, stop, title: recipe.title, label, rings: 0 };
        stop.addEventListener('click', () => {
            timers = timers.filter(t => t !== timer);
            row.remove();
        });
        timers.push(timer);
        $('runningTimers').append(row);
        ticker ??= setInterval(tick, 500);
    }

    function tick() {
        timers.forEach(t => {
            // Measured against the clock, so it stays right if the browser slows a hidden tab
            const left = Math.max(0, Math.ceil((t.ends - Date.now()) / 1000));
            t.time.textContent = left ? clock(left) : 'Time’s up';
            if (left) return;
            if (!t.rings) {
                t.row.classList.add('ringing');
                t.stop.textContent = 'Stop';
                t.stop.setAttribute('aria-label', `Stop timer: ${t.label}`);
                // In cooking mode the timer itself flashes
                if (!dialog.open) showToast(`Time’s up: ${t.label} (${t.title})`);
            }
            if (t.rings++ % 4 === 0 && t.rings < 120) ring();   // every 2 seconds, for a minute
        });
        if (!timers.length) { clearInterval(ticker); ticker = null; }
    }

    function ring() {
        navigator.vibrate?.(300);
        if (!audio) return;
        [0, 0.22].forEach(delay => {
            const tone = audio.createOscillator(), volume = audio.createGain(), start = audio.currentTime + delay;
            tone.frequency.value = 880;
            volume.gain.setValueAtTime(0.25, start);
            volume.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
            tone.connect(volume).connect(audio.destination);
            tone.start(start);
            tone.stop(start + 0.2);
        });
    }

    // Leaving the page would lose a running timer
    window.addEventListener('beforeunload', e => { if (timers.some(t => !t.rings)) e.preventDefault(); });

    // ── Keep the screen on ──
    let lock = null;
    async function keepAwake() {
        try {
            const held = await navigator.wakeLock.request('screen');
            if (dialog.open) lock = held; else held.release();
        } catch { /* unsupported or low battery */ }
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && dialog.open) keepAwake(); });
    dialog.addEventListener('close', () => { lock?.release(); lock = null; });

    return { show, listSteps, findTimes };
})();
route();
