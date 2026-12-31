<?php
/**
 * Seals private/content.php, and a song if there is one in private/, into letter.js and
 * song-*.js, which are what goes online. Run it again after every change:
 *   C:\xampp\php\php.exe tools\build.php
 */
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

const ROOT = __DIR__ . '/..';
const ITERATIONS = 600000;
const MIN_LENGTH = 8;
const SONG_TYPES = ['mp3' => 'audio/mpeg', 'm4a' => 'audio/mp4'];

function e(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function stop(string $message): never
{
    fwrite(STDERR, "\n{$message}\n");
    exit(1);
}

function ask(string $question): string
{
    echo $question;
    return trim((string) fgets(STDIN));
}

/** Capital letters and extra spaces never count. Must match derive() in unlock.js. */
function normalise_passcode(string $passcode): string
{
    return strtolower(trim((string) preg_replace('/\s+/', ' ', $passcode)));
}

function seal(string $plain, string $key): string
{
    $iv = random_bytes(12);
    $sealed = openssl_encrypt($plain, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    if ($sealed === false) {
        stop('Encryption failed. Nothing should be uploaded.');
    }
    return $iv . $sealed . $tag;
}

function save(string $file, string $data): void
{
    if (file_put_contents($file, $data) !== strlen($data)) {
        stop("Could not write {$file}.");
    }
}

if (!is_file(ROOT . '/private/content.php')) {
    stop('private/content.php is missing.');
}
$c = require ROOT . '/private/content.php';

echo "Use a phrase of a few words only she would know. Not \"drama queen\" or the school's name.\n";
$passcode = normalise_passcode(ask('Passcode (at least ' . MIN_LENGTH . " characters, capitals don't matter): "));
if (strlen($passcode) < MIN_LENGTH) {
    stop('Too short. Nothing was changed.');
}
if (preg_match('/[^\x20-\x7e]/', $passcode)) {
    stop('Please use only plain letters, numbers and symbols. Nothing was changed.');
}
$hint = ask('Hint, visible to anyone with the link (press Enter for none): ');
echo "\n";

$salt = random_bytes(16);
$key = hash_pbkdf2('sha256', $passcode, $salt, ITERATIONS, 32, true);

array_map('unlink', glob(ROOT . '/song-*.js'));
$song = null;
foreach (scandir(ROOT . '/private') as $name) {
    $type = SONG_TYPES[strtolower(pathinfo($name, PATHINFO_EXTENSION))] ?? null;
    if ($type === null || $name[0] === '.') {
        continue;
    }
    $data = (string) file_get_contents(ROOT . "/private/{$name}");
    if (strlen($data) > 6_000_000) {
        printf("The song is large (%.1f MB) and may start late on mobile data.\n", strlen($data) / 1e6);
    }
    // A new name each time, so a phone never mixes an old song with a new key.
    $song = ['file' => 'song-' . bin2hex(random_bytes(4)) . '.js', 'type' => $type, 'name' => $name];
    save(ROOT . '/' . $song['file'], 'window.sealedSong="' . base64_encode(seal($data, $key)) . "\";\n");
    break;
}

ob_start();
require __DIR__ . '/template.php';
$html = ob_get_clean();

save(ROOT . '/letter.js', 'window.sealedLetter=' . json_encode([
    'salt' => base64_encode($salt),
    'iterations' => ITERATIONS,
    'hint' => $hint,
    'letter' => base64_encode(seal($html, $key)),
], JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . ";\n");

echo 'Sealed the letter. Music: ' . ($song ? $song['name'] : 'the built-in waltz (no song found in private/)') . "
";
echo "It opens with: {$passcode}
";
