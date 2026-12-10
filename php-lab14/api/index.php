<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/http_router.php';
require_once __DIR__ . '/../lib/photos_store.php';

$storeFile = __DIR__ . '/../data/photos.json';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = $_SERVER['REQUEST_URI'] ?? '/api/photos';

$routes = [
    '/api/photos' => [
        'GET' => function () use ($storeFile): array {
            $res = list_photos(
                $storeFile,
                [
                    'q' => $_GET['q'] ?? '',
                    'tag' => $_GET['tag'] ?? '',
                    'liked' => $_GET['liked'] ?? '',
                    'sort' => $_GET['sort'] ?? 'id_asc',
                ],
                max(1, (int)($_GET['page'] ?? 1)),
                max(1, min(100, (int)($_GET['per_page'] ?? 20)))
            );
            return ['status' => 200, 'body' => ['ok' => true] + $res];
        },
        'POST' => function () use ($storeFile): array {
            $raw = file_get_contents('php://input') ?: '';
            $json = json_decode($raw, true);
            $input = is_array($json) ? $json : $_POST;
            $photo = create_photo($storeFile, $input);
            return ['status' => 201, 'body' => ['ok' => true, 'item' => $photo]];
        },
    ],
    '/api/like' => [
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

$response = route_api($method, $uri, $routes, $_SERVER);
http_response_code($response['status']);
foreach ($response['headers'] as $k => $v) {
    header($k . ': ' . $v);
}
if ($response['body'] !== null) {
    echo json_encode($response['body'], JSON_UNESCAPED_UNICODE);
}