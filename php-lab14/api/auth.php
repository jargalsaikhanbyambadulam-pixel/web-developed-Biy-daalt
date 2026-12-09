<?php
declare(strict_types=1);

session_start();
header('Content-Type: application/json; charset=utf-8');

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

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}
$action = (string)($input['action'] ?? 'login');

if ($action === 'logout') {
    unset($_SESSION['bilig_admin']);
    echo json_encode(['ok' => true, 'authenticated' => false], JSON_UNESCAPED_UNICODE);
    exit;
}

$u = trim((string)($input['username'] ?? ''));
$p = (string)($input['password'] ?? '');

if ($u === $adminUser && $p === $adminPass) {
    $_SESSION['bilig_admin'] = $adminUser;
    echo json_encode(['ok' => true, 'authenticated' => true, 'username' => $adminUser], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(401);
echo json_encode(['ok' => false, 'error' => 'Нэвтрэх нэр эсвэл нууц үг буруу байна.'], JSON_UNESCAPED_UNICODE);