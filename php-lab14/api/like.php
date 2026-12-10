<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/http_router.php';
require_once __DIR__ . '/../lib/photos_store.php';

$storeFile = __DIR__ . '/../data/photos.json';
$method = $_SERVER['REQUEST_METHOD'] ?? 'POST';

$routes = [
    '/api/like.php' => [
        'POST' => function () use ($storeFile): array {
            $raw = file_get_contents('php://input') ?: '';
            $json = json_decode($raw, true);
            $input = is_array($json) ? $json : $_POST;
            $id = (int)($input['id'] ?? $_GET['id'] ?? 0);
            $photo = like_photo($storeFile, $id, true);
            return ['status' => 200, 'body' => ['ok' => true, 'item' => $photo]];
        },
    ],
];

$response = route_api($method, '/api/like.php', $routes, $_SERVER);
http_response_code($response['status']);
foreach ($response['headers'] as $k => $v) {
    header($k . ': ' . $v);
}
if ($response['body'] !== null) {
    echo json_encode($response['body'], JSON_UNESCAPED_UNICODE);
}