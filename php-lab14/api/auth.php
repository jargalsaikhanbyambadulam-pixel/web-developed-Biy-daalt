<?php
declare(strict_types=1);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$adminUser = 'admin';
$adminPass = 'bilig2026';

if ($method === 'GET') {
    echo json_encode([
        'ok' => true,
        'authenticated' => !empty($_SESSION['bilig_admin']),
        'username' => $_SESSION['bilig_admin'] ?? null,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$raw = file_get_contents('php://input');
$input = json_decode((string)$raw, true);
if (!is_array($input) || empty($input)) {
    $input = $_POST;
}

$action = (string)($input['action'] ?? 'login');

if ($action === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'] ?: '/',
            $params['domain'] ?: '',
            (bool)$params['secure'],
            (bool)$params['httponly']
        );
    }
    session_destroy();
    echo json_encode(['ok' => true, 'authenticated' => false], JSON_UNESCAPED_UNICODE);
    exit;
}

$username = trim((string)($input['username'] ?? ''));
$password = (string)($input['password'] ?? '');

if ($username === $adminUser && $password === $adminPass) {
    session_regenerate_id(true);
    $_SESSION['bilig_admin'] = $username;
    echo json_encode([
        'ok' => true,
        'authenticated' => true,
        'username' => $username,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(401);
echo json_encode([
    'ok' => false,
    'authenticated' => false,
    'error' => 'Нэвтрэх нэр эсвэл нууц үг буруу байна.',
], JSON_UNESCAPED_UNICODE);