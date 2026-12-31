/*
 * The letter and song are stored encrypted (AES-256-GCM). The passcode is never sent
 * anywhere: it is turned into the key here, on her own device.
 */
(async () => {
    'use strict';
    const STORE = 'drama-queen-key';
    const form = document.getElementById('gate-form');
    const input = document.getElementById('passcode');
    const button = form.querySelector('button');
    const say = (text) => { document.getElementById('gate-error').textContent = text; };
    const bytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const saved = {
        get() { try { return localStorage.getItem(STORE); } catch { return null; } },
        set(value) { try { localStorage.setItem(STORE, value); } catch { /* private mode */ } },
        clear() { try { localStorage.removeItem(STORE); } catch { /* private mode */ } },
    };
    let sealed = null;

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (button.disabled) return;
        button.disabled = true;
        button.textContent = 'Opening...';
        say('');
        try {
            sealed ??= await load();
            const raw = await derive(input.value);
            if (await open(raw)) {
                saved.set(btoa(String.fromCharCode(...raw)));
                return;
            }
            say('Not quite. Try once more.');
            input.select();
        } catch (error) {
            say(error.message);
        }
        button.disabled = false;
        button.textContent = 'Open it';
    });

    async function load() {
        if (!globalThis.crypto?.subtle) throw new Error('Please open this with the full https:// link.');
        try {
            await addScript('letter.js');
        } catch {
            throw new Error('The letter could not be loaded. Please check the connection and try again.');
        }
        return window.sealedLetter;
    }

    /** Scripts, unlike fetch(), also load when index.html is opened straight from a folder. */
    function addScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.async = false;
            script.onload = resolve;
            script.onerror = () => { script.remove(); reject(new Error(src)); };
            document.head.append(script);
        });
    }

    async function derive(passcode) {
        // Must match normalise_passcode() in tools/build.php.
        const clean = passcode.trim().replace(/\s+/g, ' ').toLowerCase();
        const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(clean), 'PBKDF2', false, ['deriveBits']);
        return new Uint8Array(await crypto.subtle.deriveBits(
            { name: 'PBKDF2', hash: 'SHA-256', salt: bytes(sealed.salt), iterations: sealed.iterations }, material, 256));
    }

    const decrypt = (key, data) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));

    /** Shows the letter, or returns false when the key is wrong. */
    async function open(raw) {
        const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
        let html;
        try {
            html = new TextDecoder().decode(await decrypt(key, bytes(sealed.letter)));
        } catch {
            return false;
        }
        document.title = 'To My Drama Queen';
        document.body.className = '';
        document.body.innerHTML = html;
        document.getElementById('lock').addEventListener('click', () => {
            saved.clear();
            try { localStorage.removeItem('drama-queen-page'); } catch { /* private mode */ }
            location.replace(location.pathname);
        });
        // music.js calls this when the letter comes with a song.
        window.openSong = async (file, type) => {
            await addScript(file);
            const song = await decrypt(key, bytes(window.sealedSong));
            delete window.sealedSong;
            return URL.createObjectURL(new Blob([song], { type }));
        };
        addScript('assets/js/music.js');
        addScript('assets/js/app.js');
        return true;
    }

    try {
        sealed = await load();
        if (sealed.hint) {
            const hint = document.getElementById('gate-hint');
            hint.textContent = `Hint: ${sealed.hint}`;
            hint.hidden = false;
        }
        // Not if she has already started typing or pressed the button.
        if (saved.get() && !button.disabled) await open(bytes(saved.get()));
    } catch (error) {
        say(error.message);
    }
})();
