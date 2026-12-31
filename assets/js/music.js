/*
 * A small original waltz, played by the browser itself, used when no song has been
 * added. Either one starts when she opens the letter, and the button pauses it.
 */
(() => {
    'use strict';
    const BEAT = 0.82;
    // One entry per bar: bass note, two chord notes, then melody as [beat, note, beats held].
    const BARS = [
        [50, [57, 66], [[0, 78, 2], [2, 76, 1]]],
        [47, [54, 62], [[0, 74, 3]]],
        [43, [55, 62], [[0, 71, 1], [1, 74, 1], [2, 78, 1]]],
        [45, [57, 61], [[0, 76, 3]]],
        [50, [57, 66], [[0, 78, 1], [1, 81, 2]]],
        [47, [54, 62], [[0, 78, 2], [2, 74, 1]]],
        [43, [55, 62], [[0, 76, 1], [1, 74, 1], [2, 71, 1]]],
        [50, [57, 66], [[0, 74, 3]]],
        [43, [55, 59], [[0, 79, 2], [2, 78, 1]]],
        [42, [57, 62], [[0, 78, 1], [1, 74, 2]]],
        [40, [55, 59], [[0, 76, 2], [2, 74, 1]]],
        [45, [55, 61], [[0, 73, 3]]],
        [47, [54, 62], [[0, 74, 1], [1, 78, 1], [2, 81, 1]]],
        [43, [55, 62], [[0, 83, 2], [2, 81, 1]]],
        [45, [57, 61], [[0, 78, 1], [1, 76, 2]]],
        [50, [57, 66], [[0, 74, 3]]],
    ];
    const frequency = (note) => 440 * 2 ** ((note - 69) / 12);

    function room(context) {
        const master = context.createGain();
        const soft = context.createBiquadFilter();
        const echo = context.createDelay(1);
        const feedback = context.createGain();
        master.gain.value = 0.5;
        soft.type = 'lowpass';
        soft.frequency.value = 2400;
        echo.delayTime.value = 0.37;
        feedback.gain.value = 0.28;
        soft.connect(master);
        soft.connect(echo);
        echo.connect(feedback);
        feedback.connect(echo);
        feedback.connect(master);
        master.connect(context.destination);
        return soft;
    }

    function strike(context, output, note, start, length, loudness) {
        [[1, 1], [2, 0.28], [3, 0.07]].forEach(([multiple, share]) => {
            const tone = context.createOscillator();
            const envelope = context.createGain();
            tone.frequency.value = frequency(note) * multiple;
            envelope.gain.setValueAtTime(0, start);
            envelope.gain.linearRampToValueAtTime(loudness * share, start + 0.015);
            envelope.gain.exponentialRampToValueAtTime(0.0001, start + length / Math.sqrt(multiple));
            tone.connect(envelope).connect(output);
            tone.start(start);
            tone.stop(start + length);
        });
    }

    function playBar(context, output, index, start) {
        const [bass, chord, melody] = BARS[index % BARS.length];
        strike(context, output, bass, start, 3.2, 0.26);
        [1, 2].forEach((beat) => chord.forEach((note) => strike(context, output, note, start + beat * BEAT, 1.8, 0.09)));
        melody.forEach(([beat, note, held]) => strike(context, output, note, start + beat * BEAT, 1.2 + held * BEAT, 0.24));
    }

    const button = document.getElementById('music');
    const label = button.querySelector('span');

    /** Your own song, decrypted in the browser. */
    async function songPlayer(file, type, changed) {
        const audio = new Audio(await window.openSong(file, type));
        audio.loop = true;
        audio.volume = 0.7;
        audio.onplay = audio.onpause = changed;
        return { play: () => audio.play(), pause: () => audio.pause(), active: () => !audio.paused };
    }

    function waltzPlayer(changed) {
        const context = new (window.AudioContext || window.webkitAudioContext)();
        const output = room(context);
        let bar = 0, time = context.currentTime + 0.15;
        // While paused the audio clock stops, so this has nothing to add.
        const schedule = () => {
            while (time < context.currentTime + 4) {
                playBar(context, output, bar++, time);
                time += 3 * BEAT;
            }
        };
        setInterval(schedule, 700);
        schedule();
        context.onstatechange = changed;
        return { play: () => context.resume(), pause: () => context.suspend(), active: () => context.state === 'running' };
    }

    let player = null;
    let wanted = true; // until she presses pause

    function show() {
        const active = Boolean(player?.active());
        button.setAttribute('aria-pressed', String(active));
        label.textContent = active ? 'Pause music' : 'Play music';
    }
    function play() {
        if (wanted && player && !player.active() && !document.hidden) Promise.resolve(player.play()).catch(() => {});
    }

    button.addEventListener('click', (event) => {
        event.stopPropagation();
        wanted = !player?.active();
        wanted ? play() : player.pause();
    });
    // Phones only allow sound after a touch, so keep offering until it has started.
    for (const touch of ['click', 'touchend', 'keydown']) {
        document.addEventListener(touch, (event) => { if (!button.contains(event.target)) play(); });
    }
    // Go quiet when she switches apps or locks the phone, and come back with her.
    document.addEventListener('visibilitychange', () => { document.hidden ? player?.pause() : play(); });

    (async () => {
        const { song, type } = button.dataset;
        try {
            player = song ? await songPlayer(song, type, show) : waltzPlayer(show);
        } catch {
            try { player = waltzPlayer(show); } catch { button.hidden = true; }
        }
        play();
        show();
    })();
})();
