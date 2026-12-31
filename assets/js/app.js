(() => {
    'use strict';
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const body = document.body;
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));

    // Remembers the page she reached, so she can stop and continue later.
    const bookmark = {
        get() { try { return Number(localStorage.getItem('drama-queen-page')) || 0; } catch { return 0; } },
        set(page) { try { localStorage.setItem('drama-queen-page', page); } catch { /* private mode */ } },
    };

    /* ---------- Pages ---------- */
    const pages = $$('.page');
    const chapters = pages.flatMap((page, start) => (page.dataset.chapter ? [{ title: page.dataset.chapter, start }] : []));
    chapters.forEach((chapter, i) => { chapter.end = chapters[i + 1]?.start ?? pages.length; });
    let current = -1;

    for (const chapter of chapters) {
        const bar = document.createElement('i');
        $('#progress').append(bar);
        chapter.bar = bar.appendChild(document.createElement('b'));

        const item = document.createElement('li');
        chapter.link = document.createElement('button');
        chapter.link.type = 'button';
        chapter.link.textContent = chapter.title;
        chapter.link.addEventListener('click', () => { $('#chapters').close(); turnTo(chapter.start); });
        item.append(chapter.link);
        $('#chapter-list').append(item);
    }

    function turnTo(index) {
        index = Math.max(0, Math.min(pages.length - 1, index));
        if (index === current) return;
        const first = current === -1;
        const previous = pages[current];
        const forward = index > current;
        current = index;

        pages.forEach((page, i) => {
            const here = i === index;
            page.classList.toggle('current', here);
            page.classList.toggle('leaving', page === previous);
            page.classList.toggle('before', i < index);
            page.inert = !here;
        });
        // Jumping several pages: bring the new one in from the side she is heading to.
        if (previous && Math.abs(index - pages.indexOf(previous)) > 1) {
            const page = pages[index];
            page.style.transition = 'none';
            page.style.transform = `translateX(${forward ? 100 : -100}%)`;
            page.getBoundingClientRect();
            page.style.transition = page.style.transform = '';
        }

        $('.body', pages[index]).scrollTop = 0;
        body.dataset.tone = /paper|blush|gold/.test(pages[index].className) ? 'light' : 'dark';
        body.classList.toggle('at-start', index === 0);
        body.classList.toggle('at-end', index === pages.length - 1);
        for (const { start, end, bar, link } of chapters) {
            bar.style.transform = `scaleX(${Math.max(0, Math.min(1, (index + 1 - start) / (end - start)))})`;
            if (index >= start && index < end) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        }
        bookmark.set(index);
        if (!first) pages[index].focus({ preventScroll: true });
        if (pages[index].id === 'finale') revealEnvelope();
        else body.classList.remove('envelope-waiting');
    }

    // Shrinks a page's words a little when they would not fit this screen.
    // When 80% is still too big (a phone held sideways, or very large text), the words
    // keep their full size and scroll between the buttons instead.
    function fit() {
        for (const page of pages) {
            const words = $('.body', page);
            const fits = () => page.scrollHeight <= page.clientHeight;
            page.classList.remove('scrolls');
            words.removeAttribute('tabindex');
            let size = 100;
            do words.style.zoom = size / 100; while (!fits() && (size -= 2) >= 80);
            if (fits()) continue;
            words.style.zoom = 1;
            page.classList.add('scrolls');
            words.tabIndex = 0;
        }
    }
    addEventListener('resize', fit);
    document.fonts.ready.then(fit);

    const next = () => turnTo(current + 1);
    const back = () => turnTo(current - 1);
    $('#next').addEventListener('click', next);
    $('#back').addEventListener('click', back);
    $('[data-next]').addEventListener('click', next);
    $('#home').addEventListener('click', () => turnTo(0));
    $('.opening').addEventListener('click', () => $('.opening').classList.add('hurry'));

    addEventListener('keydown', (event) => {
        if ($('dialog[open]') || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowRight' || event.key === 'PageDown') next();
        if (event.key === 'ArrowLeft' || event.key === 'PageUp') back();
    });

    let touch = null;
    const deck = $('#deck');
    deck.addEventListener('touchstart', (event) => {
        const { clientX: x, clientY: y } = event.touches[0];
        touch = event.touches.length === 1 ? { x, y } : null;
    }, { passive: true });
    deck.addEventListener('touchend', (event) => {
        if (!touch) return;
        const across = event.changedTouches[0].clientX - touch.x;
        const down = event.changedTouches[0].clientY - touch.y;
        touch = null;
        if (Math.abs(across) < 45 || Math.abs(across) < Math.abs(down) * 1.4) return;
        across < 0 ? next() : back();
    }, { passive: true });

    /* ---------- Dialogs: stars, chapters, the question ---------- */
    $$('[data-opens]').forEach((button) => button.addEventListener('click', () => {
        document.getElementById(button.dataset.opens).showModal();
        button.classList.add('opened');
    }));
    $$('dialog').forEach((dialog) => dialog.addEventListener('click', (event) => {
        // The backdrop belongs to the dialog element itself, so check the position too.
        const box = dialog.getBoundingClientRect();
        const outside = event.target === dialog && (event.clientX < box.left || event.clientX > box.right
            || event.clientY < box.top || event.clientY > box.bottom);
        if (outside || event.target.closest('[data-close]')) dialog.close();
    }));

    /* ---------- Crown ---------- */
    const jewels = $$('.jewel');
    jewels.forEach((jewel, index) => jewel.addEventListener('click', () => {
        jewels.forEach((other) => other.setAttribute('aria-pressed', String(other === jewel)));
        jewel.classList.add('lit');
        $$('.jewel-text').forEach((text) => text.classList.toggle('current', text.id === `jewel-text-${index}`));
        if (jewels.every((one) => one.classList.contains('lit'))) {
            $('#crown').classList.add('complete');
            $('#crown-complete').hidden = false;
        }
    }));

    /* ---------- The hidden envelope ---------- */
    const envelope = $('#envelope');
    const question = $('#question');

    async function revealEnvelope() {
        if (envelope.classList.contains('found')) return;
        body.classList.add('envelope-waiting'); // so she doesn't tap past it
        await wait(3500);
        if (pages[current].id !== 'finale') return;
        envelope.classList.add('found');
        body.classList.remove('envelope-waiting');
    }
    envelope.addEventListener('click', async () => {
        if (envelope.classList.contains('open')) return;
        envelope.classList.add('open');
        envelope.setAttribute('aria-expanded', 'true');
        await wait(calm.matches ? 0 : 850);
        question.showModal();
    });
    question.addEventListener('close', () => {
        envelope.classList.remove('open');
        envelope.setAttribute('aria-expanded', 'false');
    });
    $$('.answer').forEach((answer) => answer.addEventListener('click', () => {
        $$('.answer').forEach((other) => other.setAttribute('aria-pressed', String(other === answer)));
        $$('.reply').forEach((reply) => { reply.hidden = reply.dataset.reply !== answer.dataset.answer; });
        $('.reply:not([hidden])').scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth', block: 'nearest' });
    }));

    /* ---------- The message that opens at midnight ---------- */
    const unlocksAt = new Date($('#midnight').dataset.unlock).getTime();

    function checkMidnight() {
        const left = Math.ceil((unlocksAt - Date.now()) / 1000);
        if (left <= 0) {
            clearInterval(midnightClock);
            $('#midnight-locked').hidden = true;
            $('#midnight-open').hidden = false;
            fit();
            return;
        }
        const days = Math.floor(left / 86400);
        const clock = [left / 3600 % 24, left / 60 % 60, left % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');
        $('#countdown').textContent = (days ? `${days} ${days === 1 ? 'day' : 'days'} ` : '') + clock;
    }
    const midnightClock = setInterval(checkMidnight, 1000);

    /* ---------- Stars and petals ---------- */
    function sky(canvas) {
        const context = canvas.getContext('2d');
        const petalCount = canvas.dataset.petals === 'more' ? 20 : 9;
        const words = $('[data-clear]', canvas.parentElement);
        const colours = ['#eba9b1', '#d9808e', '#f4d3d2', '#b8485c'];
        let width = 0, height = 0, stars = [], petals = [], frame = 0, visible = false;

        const petal = (anywhere) => ({
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : -30,
            size: 6 + Math.random() * 8,
            fall: 14 + Math.random() * 18,
            sway: Math.random() * 6.28,
            spin: (Math.random() - 0.5) * 0.9,
            colour: colours[Math.floor(Math.random() * colours.length)],
        });

        function resize() {
            const ratio = Math.min(devicePixelRatio || 1, 2);
            const previous = width;
            width = canvas.clientWidth;
            height = canvas.clientHeight;
            canvas.width = width * ratio;
            canvas.height = height * ratio;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            // A phone's address bar changes only the height; keep the same sky then.
            if (width !== previous) {
                stars = Array.from({ length: Math.min(110, Math.round(width / 9) + 30) }, () => ({
                    x: Math.random(), y: Math.random() ** 1.5 * 0.85, r: 0.5 + Math.random() * 1.2, phase: Math.random() * 6.28,
                }));
                petals = Array.from({ length: petalCount }, () => petal(true));
            }
            // Stars behind the words stay faint, or they look like stray punctuation.
            const sky = canvas.getBoundingClientRect();
            const box = words.getBoundingClientRect();
            for (const star of stars) {
                const x = star.x * width + sky.left, y = star.y * height + sky.top;
                star.glow = x > box.left - 8 && x < box.right + 8 && y > box.top && y < box.bottom ? 0.22 : 1;
            }
            draw(performance.now(), 0);
        }

        function draw(now, seconds) {
            const time = now / 1000;
            context.clearRect(0, 0, width, height);
            context.fillStyle = '#fbf4e8';
            for (const star of stars) {
                context.globalAlpha = star.glow * (0.45 + 0.4 * Math.sin(time * 0.9 + star.phase));
                context.beginPath();
                context.arc(star.x * width, star.y * height, star.r, 0, 6.29);
                context.fill();
            }
            context.globalAlpha = 0.6;
            petals.forEach((p, i) => {
                p.y += p.fall * seconds;
                p.x += Math.sin(time * 0.6 + p.sway) * 14 * seconds;
                if (p.y > height + 30) petals[i] = petal(false);
                context.save();
                context.translate(p.x, p.y);
                context.rotate(p.sway + time * p.spin);
                context.scale(1, 0.55 + 0.35 * Math.sin(time * 0.8 + p.sway));
                context.fillStyle = p.colour;
                context.beginPath();
                context.moveTo(0, p.size);
                context.bezierCurveTo(-p.size * 1.3, 0, -p.size * 0.7, -p.size, 0, -p.size * 0.7);
                context.bezierCurveTo(p.size * 0.7, -p.size, p.size * 1.3, 0, 0, p.size);
                context.fill();
                context.restore();
            });
        }

        let last = 0;
        function tick(now) {
            draw(now, Math.min((now - last) / 1000, 0.1));
            last = now;
            frame = requestAnimationFrame(tick);
        }
        function update() {
            cancelAnimationFrame(frame);
            if (visible && !calm.matches) {
                last = performance.now();
                frame = requestAnimationFrame(tick);
            }
        }
        new ResizeObserver(resize).observe(canvas);
        new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(canvas);
        calm.addEventListener('change', update);
    }
    $$('.sky').forEach(sky);

    checkMidnight();
    fit();
    turnTo(bookmark.get());
    // Slide only after the first page is in place.
    requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('ready')));
})();
