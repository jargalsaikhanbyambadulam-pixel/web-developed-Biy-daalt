<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/http_router.php';
require_once __DIR__ . '/../lib/submission.php';
require_once __DIR__ . '/../lib/photos_store.php';

$storeFile = __DIR__ . '/../data/photos.json';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$cors = cors_headers($_SERVER);
if ($method === 'OPTIONS') {
    http_response_code(204);
    foreach ($cors as $k => $v) {
        header($k . ': ' . $v);
    }
    exit;
}

$result = handle_prg_submission(
    [
        'REQUEST_METHOD' => $method,
        'POST' => $_POST,
        'GET' => $_GET,
    ],
    fn(array $data) => create_photo($storeFile, $data),
    '/lottery.html'
);

foreach ($cors as $k => $v) {
    header($k . ': ' . $v);
}

if ($result['type'] === 'redirect') {
    http_response_code(303);
    header('Location: ' . $result['location']);
    exit;
}

http_response_code($result['status']);
header('Content-Type: text/html; charset=utf-8');
if (isset($result['flash'])) {
    echo '<p class="notice">' . e($result['flash']['message']) . '</p>';
}
if (!empty($result['errors'])) {
    foreach ($result['errors'] as $msg) {
        echo '<p class="error">' . e($msg) . '</p>';
    }
}
echo $result['form_html'] ?? '';