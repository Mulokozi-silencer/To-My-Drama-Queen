<?php
/** The pages she sees. build.php supplies $c (the words) and $song, then encrypts the result. */
if (!isset($c)) { http_response_code(404); exit; }

function paragraphs(array $lines): void
{
    foreach ($lines as $line) {
        echo '<p>', e($line), "</p>\n";
    }
}

/** Opens one screen. $chapter, when given, starts a new chapter in the menu and progress bar. */
function page(string $look, string $chapter = '', string $threads = ''): void
{
    echo '<section class="page ', $look, '" tabindex="-1"', $chapter ? ' data-chapter="' . e($chapter) . '"' : '', '>';
    if ($threads !== '') {
        threads($threads);
    }
    echo '<div class="body">', "\n";
}

function end_page(): void
{
    echo "</div></section>\n\n";
}

/**
 * Two threads, one rose and one gold, running sideways across the story pages.
 * Each drawing starts exactly where the previous one leaves the screen.
 */
const THREADS = [
    'together' => ['M0 44H100', 'M0 56H100'],
    'apart' => ['M0 44C40 44 50 8 100 8', 'M0 56C40 56 50 92 100 92'],
    'meet' => ['M0 8C30 8 25 50 50 50S80 44 100 44', 'M0 92C30 92 25 50 50 50S80 56 100 56'],
    'woven' => [
        'M0 44C12 44 12 70 25 70S38 30 50 30 62 70 75 70 88 44 100 44',
        'M0 56C12 56 12 30 25 30S38 70 50 70 62 30 75 30 88 56 100 56',
    ],
];
function threads(string $name): void
{
    [$rose, $gold] = THREADS[$name];
    echo '<div class="threads threads-', $name, '" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">',
        '<path class="rose" d="', $rose, '"/><path class="gold" d="', $gold, '"/></svg></div>';
}
?>
<header class="top">
    <div class="progress" id="progress" aria-hidden="true"></div>
    <button class="control" id="music" type="button" aria-pressed="false"<?php if ($song): ?> data-song="<?= e($song['file']) ?>" data-type="<?= e($song['type']) ?>"<?php endif ?>>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path class="icon-play" d="M6 4v12l10-6z"/><path class="icon-pause" d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z"/></svg>
        <span>Play music</span>
    </button>
    <button class="control" id="chapters-button" type="button" data-opens="chapters">Chapters</button>
</header>

<dialog class="sheet" id="chapters" aria-labelledby="chapters-title">
    <h2 id="chapters-title">Chapters</h2>
    <ol id="chapter-list"></ol>
    <div class="sheet-actions">
        <button class="text-button" type="button" data-close>Close</button>
        <button class="text-button" id="lock" type="button">Lock this letter</button>
    </div>
</dialog>

<main class="deck" id="deck">
<section class="page night opening" tabindex="-1" data-chapter="The beginning">
    <canvas class="sky" aria-hidden="true"></canvas>
    <div class="body" data-clear>
        <h1><?= e($c['opening']['hello']) ?></h1>
        <div class="opening-lines"><?php paragraphs($c['opening']['lines']) ?></div>
        <button class="button" type="button" data-next><?= e($c['opening']['button']) ?></button>
    </div>
</section>

<?php foreach ($c['story']['chapters'] as $i => $chapter):
    page('story', $i === 0 ? 'Our story' : '', $chapter['thread']); ?>
    <?php if ($i === 0): ?><h2><?= e($c['story']['title']) ?></h2><?php endif ?>
    <h3><?= e($chapter['title']) ?></h3>
    <?php paragraphs($chapter['text']);
    end_page();
endforeach;

page('story story-ending', '', 'woven');
paragraphs($c['story']['ending']);
end_page();

foreach ($c['letter']['pages'] as $i => $lines):
    page('paper letter', $i === 0 ? 'A letter from my heart' : '');
    if ($i === 0): ?>
        <h2><?= e($c['letter']['title']) ?></h2>
        <p class="greeting"><?= e($c['letter']['greeting']) ?></p>
    <?php endif;
    paragraphs($lines);
    if ($i === count($c['letter']['pages']) - 1): ?>
        <p class="signature"><strong><?= e($c['letter']['signature']) ?></strong></p>
    <?php endif;
    end_page();
endforeach;

page('night little-things', 'Little things to remember'); ?>
    <h2><?= e($c['little_things']['title']) ?></h2>
    <p class="intro"><?= e($c['little_things']['intro']) ?></p>
    <ul class="stars">
        <?php foreach ($c['little_things']['stars'] as $i => [$title]): ?>
        <li><button class="star" type="button" data-opens="star-<?= $i ?>">
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2c1.5 14 6 20.5 22 22-16 1.5-20.5 8-22 22-1.5-14-6-20.5-22-22 16-1.5 20.5-8 22-22z"/></svg>
            <span><?= e($title) ?></span>
        </button></li>
        <?php endforeach ?>
    </ul>
<?php end_page();

foreach ($c['why_you']['pages'] as $i => $lines):
    page('blush letter', $i === 0 ? 'Why you?' : '');
    if ($i === 0): ?><h2><?= e($c['why_you']['title']) ?></h2>
    <?php elseif ($i === 1): ?><p class="aside"><?= e($c['why_you']['aside']) ?></p>
    <?php endif;
    paragraphs($lines);
    end_page();
endforeach;

page('wine admire', 'Things I admire'); ?>
    <h2><?= e($c['admire']['title']) ?></h2>
    <div class="crown" id="crown">
        <svg viewBox="0 0 360 210" aria-hidden="true">
            <path class="crown-body" d="M34 176 24 84l34 48 18-76 34 66 18-88 34 80 18-96 18 96 34-80 18 88 34-66 18 76 34-48-10 92q-146 26-292 0z"/>
            <path class="crown-band" d="M36 184q144 26 288 0M39 196q141 25 282 0"/>
        </svg>
        <?php foreach ($c['admire']['jewels'] as $i => [$name]): ?>
        <button class="jewel jewel-<?= $i + 1 ?>" type="button" aria-pressed="false" aria-controls="jewel-text-<?= $i ?>" aria-label="<?= e($name) ?>"><i></i></button>
        <?php endforeach ?>
    </div>
    <div class="jewel-texts" aria-live="polite">
        <p class="jewel-text current"><?= e($c['admire']['intro']) ?></p>
        <?php foreach ($c['admire']['jewels'] as $i => [$name, $text]): ?>
        <div class="jewel-text" id="jewel-text-<?= $i ?>"><h3><?= e($name) ?></h3><p><?= e($text) ?></p></div>
        <?php endforeach ?>
        <p class="crown-complete" id="crown-complete" hidden><?= e($c['admire']['complete']) ?></p>
    </div>
<?php end_page();

page('paper build', 'What we can build'); ?>
    <h2><?= e($c['build']['title']) ?></h2>
    <p><?= e($c['build']['intro']) ?></p>
    <ul class="values"><?php foreach ($c['build']['values'] as $value): ?><li><?= e($value) ?></li> <?php endforeach ?></ul>
<?php end_page();
page('paper letter');
paragraphs($c['build']['message']);
end_page();

page('gold new-year', 'Your 2027'); ?>
    <p class="year" aria-hidden="true"><span>202</span><span class="digit"><b>6</b><b>7</b></span></p>
    <h2><?= e($c['new_year']['title']) ?></h2>
    <?php paragraphs($c['new_year']['message']);
end_page();
page('gold wishes'); ?>
    <p class="wishes-lead"><?= e($c['new_year']['lead']) ?></p>
    <ul><?php foreach ($c['new_year']['wishes'] as $wish): ?><li><?= e($wish) ?></li><?php endforeach ?></ul>
    <p><?= e($c['new_year']['ending']) ?></p>
<?php end_page();

page('wine promise', 'My promise'); ?>
    <h2><?= e($c['promise']['title']) ?></h2>
    <?php paragraphs($c['promise']['before']);
end_page();
page('wine vows');
paragraphs($c['promise']['vows']);
end_page();
page('night mango-tree'); ?>
    <p><?= e($c['promise']['mango_tree']['before']) ?></p>
    <p class="vow"><?= e($c['promise']['mango_tree']['vow']) ?></p>
    <?php paragraphs($c['promise']['mango_tree']['after']);
end_page();

foreach ($c['last']['pages'] as $i => $lines):
    page('paper letter', $i === 0 ? 'One last thing' : '');
    if ($i === 0): ?><h2><?= e($c['last']['title']) ?></h2><?php endif;
    paragraphs($lines);
    if ($i === 1): ?><p class="kept-promise"><?= e($c['last']['promise']) ?></p><?php endif;
    if ($i === count($c['last']['pages']) - 1): ?>
        <p class="signature"><?= e($c['last']['signoff']) ?><strong><?= e($c['last']['signature']) ?></strong></p>
    <?php endif;
    end_page();
endforeach; ?>

<section class="page night finale" id="finale" tabindex="-1">
    <canvas class="sky" data-petals="more" aria-hidden="true"></canvas>
    <div class="body">
        <p class="finale-line" id="finale-line" data-clear><?= e($c['last']['new_year']) ?></p>
        <button class="envelope" id="envelope" type="button" aria-expanded="false" aria-controls="question">
            <span class="envelope-drawing" aria-hidden="true">
                <svg viewBox="0 0 280 180">
                    <rect class="env-back" x="2" y="2" width="276" height="176" rx="6"/>
                    <path class="env-front" d="M2 172V12l138 92L278 12v160q0 6-6 6H8q-6 0-6-6z"/>
                    <path class="env-fold" d="M5 176 112 86M275 176 168 86"/>
                </svg>
                <svg class="env-flap" viewBox="0 0 280 120"><path d="M4 4q136-4 272 0L148 108q-8 6-16 0z"/></svg>
                <svg class="env-seal" viewBox="0 0 60 60"><circle cx="30" cy="30" r="27"/><path d="m18 39-2-17 8 7 6-11 6 11 8-7-2 17z"/></svg>
            </span>
            <span class="envelope-label"><?= e($c['question']['found']) ?></span>
        </button>
    </div>
</section>

<section class="page night midnight" id="midnight" tabindex="-1" data-chapter="For midnight" data-unlock="<?= e($c['midnight']['opens']) ?>">
    <canvas class="sky" data-petals="more" aria-hidden="true"></canvas>
    <div class="body" data-clear>
        <div id="midnight-locked">
            <h2><?= e($c['midnight']['locked_title']) ?></h2>
            <p class="countdown" id="countdown" role="timer"></p>
            <p><?= e($c['midnight']['locked_text']) ?></p>
        </div>
        <div id="midnight-open" hidden>
            <h2><?= e($c['midnight']['title']) ?></h2>
            <?php paragraphs($c['midnight']['text']) ?>
        </div>
    </div>
</section>
</main>

<nav class="turn" id="turn" aria-label="Pages">
    <button class="turn-back" id="back" type="button" aria-label="Previous page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="turn-next" id="next" type="button">Next<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    <button class="turn-next" id="home" type="button" aria-label="Home, back to the beginning">Home<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7M6 10v10h12V10"/></svg></button>
</nav>

<?php foreach ($c['little_things']['stars'] as $i => [$title, $text]): ?>
<dialog class="note" id="star-<?= $i ?>" aria-labelledby="star-title-<?= $i ?>">
    <h3 id="star-title-<?= $i ?>"><?= e($title) ?></h3>
    <?php paragraphs($text) ?>
    <button class="text-button" type="button" data-close>Keep it for later</button>
</dialog>
<?php endforeach ?>

<dialog class="note question" id="question" aria-labelledby="question-title">
    <h2 id="question-title"><?= e($c['question']['title']) ?></h2>
    <p><?= e($c['question']['text']) ?></p>
    <p class="question-note"><?= e($c['question']['note']) ?></p>
    <div class="answers">
        <?php foreach ($c['question']['answers'] as $i => [$answer]): ?>
        <button class="answer" type="button" aria-pressed="false" data-answer="<?= $i ?>"><?= e($answer) ?></button>
        <?php endforeach ?>
    </div>
    <div aria-live="polite">
        <?php foreach ($c['question']['answers'] as $i => [$answer, $reply, $number]): ?>
        <div class="reply" data-reply="<?= $i ?>" hidden>
            <p><?= e($reply) ?></p>
            <a class="button whatsapp" target="_blank" rel="noopener noreferrer" href="https://wa.me/<?= e($number) ?>?text=<?= rawurlencode($answer) ?>"><?= e($c['question']['share']) ?></a>
        </div>
        <?php endforeach ?>
    </div>
    <button class="text-button" type="button" data-close>Close the envelope</button>
</dialog>
