# To My Drama Queen

A private page made with plain HTML, CSS and JavaScript. No server, no database.

The words and the song are encrypted before they go online. The passcode opens them in the reader's own browser.

## Prepare it

1. **Read every word** in `private/content.php` and change what you like.
2. **Add the song** (optional): put one MP3 or M4A file that you own inside `private/`, ideally under 5 MB.
   Without one, a small built-in waltz plays. Music starts when the reader opens the letter.
3. **Seal it.** In this folder run:

       C:\xampp\php\php.exe tools\build.php

   It asks for the passcode and an optional public hint, then writes `letter.js` (and `song-*.js`).
   **Run it again after every change** to the words or the song.
4. **Try it:** double-click `index.html`.

## Put it on GitHub Pages

1. Check with `git status` that nothing from `private/` except `.htaccess` is listed.
2. Commit and push to `main`.
3. On GitHub: **Settings > Pages > Deploy from a branch > main > / (root) > Save**.
4. After a minute or two, open the address GitHub shows, on a phone, and read it to the end.

## Privacy

- Anyone can download the encrypted files and try to guess the passcode for as long as they like,
  so the passcode's strength is the protection. Use a phrase of several words.
- A changed passcode does not protect older copies: earlier versions stay in the git history.
- Everything in `private/` is ignored by git, so git does not back it up. Keep a copy.
- After the first time, the letter opens by itself on that device until "Lock this letter" is pressed.

Fonts: Cormorant and Figtree, both under the SIL Open Font License.
