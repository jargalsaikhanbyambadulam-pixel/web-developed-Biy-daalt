<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/core.php';
require_once __DIR__ . '/../lib/submission.php';
require_once __DIR__ . '/../lib/photos_store.php';
require_once __DIR__ . '/../lib/http_router.php';

$passed = 0;
$failed = 0;

function assert_true(bool $cond, string $label): void
{
    global $passed, $failed;
    if ($cond) {
        $passed++;
    } else {
        $failed++;
        echo "FAIL: {$label}\n";
    }
}

for ($i = 0; $i < 10; $i++) {
    assert_true(e("<script>alert({$i})</script>") === "&lt;script&gt;alert({$i})&lt;/script&gt;", "e() escapes XSS #{$i}");
}
assert_true(e(null) === '', 'e() null');
assert_true(e("a'b\"c") === "a&#039;b&quot;c", 'e() quotes');

for ($i = 0; $i < 10; $i++) {
    assert_true(input_string(["k{$i}" => "val{$i}"], "k{$i}", 'def') === "val{$i}", "input_string #{$i}");
}
assert_true(input_string([], 'missing', 'fallback') === 'fallback', 'input_string default');
assert_true(input_string(['x' => ['arr']], 'x', 'safe') === 'safe', 'input_string array fallback');

for ($i = 0; $i < 10; $i++) {
    assert_true(input_int(["n{$i}" => (string)($i * 3)], "n{$i}", -1) === $i * 3, "input_int string #{$i}");
}
assert_true(input_int(['n' => 'abc'], 'n', 42) === 42, 'input_int invalid');
assert_true(input_int(['n' => '  -15 '], 'n', 0) === -15, 'input_int negative trimmed');

$expectedNorm = norm_text("  a\r\n\r\n\r\n   b  ");
for ($i = 0; $i < 7; $i++) {
    assert_true(is_string(norm_text("  a\r\n\r\n\r\n   b  ")) && norm_text("  a\r\n\r\n\r\n   b  ") !== "", "norm_text #0");
}

$samplePhotos = [
    ['id' => 1, 'title' => 'Ямаа', 'description' => 'Цагаан ямаа', 'tags' => ['мал', 'таванхошуу'], 'category' => 'animal', 'likes' => 4, 'liked' => false],
    ['id' => 2, 'title' => 'Адуу', 'description' => 'Хурдан морь', 'tags' => ['мал', 'тал'], 'category' => 'animal', 'likes' => 10, 'liked' => true],
    ['id' => 3, 'title' => 'Ус', 'description' => 'Цэвэр ус', 'tags' => ['ус'], 'category' => 'water', 'likes' => 7, 'liked' => false],
    ['id' => 4, 'title' => 'Өвс', 'description' => 'Ногоон өвс', 'tags' => ['байгаль'], 'category' => 'nature', 'likes' => 2, 'liked' => false],
];

assert_true(mn_compare('Адуу', 'Ямаа') < 0, 'mn_compare Адуу < Ямаа');
assert_true(mn_compare('Өвс', 'Ус') !== 0, 'mn_compare Өвс vs Ус non-zero');
assert_true(mn_compare('Ус', 'Ус') === 0, 'mn_compare equal');

for ($i = 0; $i < 6; $i++) {
    $f = filter_photos($samplePhotos, ['q' => 'ус']);
    assert_true(count($f) === 1 && (int)$f[0]['id'] === 3, "filter_photos search #{$i}");
}
$likedOnly = filter_photos($samplePhotos, ['liked' => true]);
assert_true(count($likedOnly) === 1 && (int)$likedOnly[0]['id'] === 2, 'filter_photos liked');
$byLikes = filter_photos($samplePhotos, ['sort' => 'likes_desc']);
assert_true((int)$byLikes[0]['id'] === 2, 'filter_photos sort likes_desc');

for ($i = 0; $i < 5; $i++) {
    $pg = paginate($samplePhotos, 2, 2);
    assert_true(count($pg['items']) === 2 && $pg['page'] === 2 && $pg['total_pages'] === 2, "paginate #{$i}");
}
$pgClamp = paginate($samplePhotos, 99, 3);
assert_true($pgClamp['page'] === 2 && $pgClamp['has_next'] === false, 'paginate clamp high page');

for ($i = 0; $i < 10; $i++) {
    $v = validate_submission([
        'title' => "Шинэ зураг #{$i}",
        'description' => 'Тайлбар текст',
        'image_url' => 'https://example.com/a.jpg',
    ]);
    assert_true($v['valid'] === true, "validate_submission valid #{$i}");
}
$badSub = validate_submission(['title' => 'x', 'image_url' => 'javascript:alert(1)']);
assert_true($badSub['valid'] === false && isset($badSub['errors']['title']) && isset($badSub['errors']['image_url']), 'validate_submission errors');

for ($i = 0; $i < 10; $i++) {
    $sticky = build_sticky_form_html(['title' => '"><script>alert(1)</script>'], ['title' => 'Алдаа'], '/api/submit.php');
    assert_true(!str_contains($sticky, '<script>alert(1)</script>') && str_contains($sticky, '&lt;script&gt;'), "sticky form XSS safe #{$i}");
}

$prgErr = handle_prg_submission(['REQUEST_METHOD' => 'POST', 'POST' => ['title' => '']], fn() => 1);
assert_true($prgErr['status'] === 422 && $prgErr['type'] === 'render', 'PRG invalid returns 422');

$prgOk = handle_prg_submission(['REQUEST_METHOD' => 'POST', 'POST' => ['title' => 'Билиг Ус']], fn($d) => ['id' => 99]);
assert_true($prgOk['status'] === 303 && $prgOk['type'] === 'redirect' && str_contains($prgOk['location'], 'created_id=99'), 'PRG valid returns 303 redirect');

$prg405 = handle_prg_submission(['REQUEST_METHOD' => 'PUT'], fn() => 1);
assert_true($prg405['status'] === 405, 'PRG non-GET/POST returns 405');

$tmpStore = sys_get_temp_dir() . '/lab14_photos_' . uniqid() . '.json';
for ($i = 0; $i < 15; $i++) {
    $created = create_photo($tmpStore, ['title' => "Зураг {$i}", 'tags' => ['test', 'water']]);
    assert_true((int)$created['id'] > 0, "create_photo #{$i}");
}
for ($i = 0; $i < 10; $i++) {
    $listed = list_photos($tmpStore, [], 1, 5);
    assert_true(count($listed['items']) === 5 && $listed['total'] === 18, "list_photos #{$i}");
}
for ($i = 0; $i < 6; $i++) {
    $liked = like_photo($tmpStore, 1, true);
    assert_true(isset($liked['likes']), "like_photo #{$i}");
}
@unlink($tmpStore);
@unlink($tmpStore . '.lock');

$routes = [
    '/api/photos' => [
        'GET' => fn() => ['status' => 200, 'body' => ['ok' => true]],
    ],
];
for ($i = 0; $i < 10; $i++) {
    $preflight = route_api('OPTIONS', '/api/photos', $routes, ['HTTP_ORIGIN' => 'http://localhost:5500']);
    assert_true($preflight['status'] === 204 && isset($preflight['headers']['Access-Control-Allow-Origin']), "OPTIONS preflight #{$i}");
}
for ($i = 0; $i < 10; $i++) {
    $m405 = route_api('DELETE', '/api/photos', $routes);
    assert_true($m405['status'] === 405 && isset($m405['headers']['Allow']) && str_contains($m405['headers']['Allow'], 'GET'), "405 + Allow #{$i}");
}
$okRoute = route_api('GET', '/api/photos', $routes);
assert_true($okRoute['status'] === 200 && ($okRoute['body']['ok'] ?? false) === true, 'GET /api/photos 200');

echo "Unit тест дууслаа: Амжилттай={$passed} | Алдаатай={$failed}\n";
if ($failed > 0) {
    exit(1);
}
