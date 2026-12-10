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

$dataDir = __DIR__ . '/../storage';
if (!is_dir($dataDir)) {
    mkdir($dataDir, 0777, true);
}
$dbFile = $dataDir . '/bilig_full_state.json';
$lockFile = $dbFile . '.lock';

function default_state(): array
{
    return [
        'products' => [
            [
                'id' => 1,
                'title' => 'RO 5-Үе шаттай Ус Шүүгч Картриж',
                'price_mnt' => 85000,
                'discount_percent' => 15,
                'interval_days' => 180,
                'description' => 'Гүн цэвэршүүлэлтийн шүүлтүүр — 6 сар тутам солино.',
            ],
            [
                'id' => 2,
                'title' => 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр',
                'price_mnt' => 42000,
                'discount_percent' => 20,
                'interval_days' => 90,
                'description' => 'Үнэр, хлор арилгах шүүлтүүр — 3 сар тутам солино.',
            ],
            [
                'id' => 3,
                'title' => 'Эрдэсжүүлэгч Шүүлтүүр (Bilig Mineral)',
                'price_mnt' => 54000,
                'discount_percent' => 10,
                'interval_days' => 120,
                'description' => 'Байгалийн эрдсийг нөхөн төлжүүлнэ — 4 сар тутам солино.',
            ],
        ],
        'filter_records' => [
            [
                'id' => 101,
                'user_name' => 'Бат-Эрдэнэ',
                'phone' => '99112233',
                'email' => 'bat@example.mn',
                'filter_title' => 'RO 5-Үе шаттай Ус Шүүгч Картриж',
                'purchased_at' => date('Y-m-d', strtotime('-185 days')),
                'next_replace_date' => date('Y-m-d', strtotime('-5 days')),
                'status' => 'pending_replace',
                'reminded_via' => [],
            ],
            [
                'id' => 102,
                'user_name' => 'Сарантуяа',
                'phone' => '88004455',
                'email' => 'saraa@example.mn',
                'filter_title' => 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр',
                'purchased_at' => date('Y-m-d', strtotime('-15 days')),
                'next_replace_date' => date('Y-m-d', strtotime('+75 days')),
                'status' => 'replaced',
                'reminded_via' => ['email'],
            ],
            [
                'id' => 103,
                'user_name' => 'Тэмүүлэн',
                'phone' => '99887766',
                'email' => 'temuulen@example.mn',
                'filter_title' => 'Эрдэсжүүлэгч Шүүлтүүр (Bilig Mineral)',
                'purchased_at' => date('Y-m-d', strtotime('-122 days')),
                'next_replace_date' => date('Y-m-d'),
                'status' => 'pending_replace',
                'reminded_via' => [],
            ],
        ],
        'orders' => [
            [
                'id' => 501,
                'customer' => 'Бат-Эрдэнэ',
                'phone' => '99112233',
                'address' => 'СБД, 8-р хороо, Оюутны гудамж 14-32',
                'total_mnt' => 72250,
                'delivery_status' => 'Хүргэлтэд гарсан',
            ],
        ],
        'requests' => [
            [
                'id' => 701,
                'contact' => '99112233',
                'message' => 'Шүүлтүүр солих техникийн ажилтан дуудах хүсэлт',
                'created_at' => date('Y-m-d H:i'),
            ],
        ],
        'notifications_outbox' => [],
    ];
}

function load_state(string $dbFile): array
{
    if (!file_exists($dbFile)) {
        return default_state();
    }
    $decoded = json_decode((string)file_get_contents($dbFile), true);
    return is_array($decoded) ? $decoded : default_state();
}

function mutate_state(string $dbFile, string $lockFile, callable $fn): array
{
    $fp = fopen($lockFile, 'c+');
    if ($fp === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Lock file failed'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    flock($fp, LOCK_EX);
    $state = load_state($dbFile);
    $next = $fn($state);
    file_put_contents($dbFile, json_encode($next, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $next;
}

function require_admin(): void
{
    if (empty($_SESSION['bilig_admin'])) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Админ эрхээр нэвтэрнэ үү.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $state = load_state($dbFile);
    $lookup = trim((string)($_GET['lookup'] ?? ''));
    if ($lookup !== '') {
        $matched = array_values(array_filter($state['filter_records'] ?? [], function ($r) use ($lookup) {
            return strcasecmp((string)($r['phone'] ?? ''), $lookup) === 0
                || strcasecmp((string)($r['email'] ?? ''), $lookup) === 0;
        }));
        echo json_encode([
            'ok' => true,
            'records' => $matched,
            'notifications' => $state['notifications_outbox'] ?? [],
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo json_encode([
        'ok' => true,
        'authenticated' => !empty($_SESSION['bilig_admin']),
        'state' => $state,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input) || empty($input)) {
    $input = $_POST;
}
$action = (string)($input['action'] ?? '');

$adminOnlyActions = ['add_product', 'delete_product', 'toggle_replace_status', 'update_delivery'];
if (in_array($action, $adminOnlyActions, true)) {
    require_admin();
}

$dispatchedCount = 0;

$state = mutate_state($dbFile, $lockFile, function (array $s) use ($action, $input, &$dispatchedCount): array {
    $s['products'] = $s['products'] ?? [];
    $s['filter_records'] = $s['filter_records'] ?? [];
    $s['orders'] = $s['orders'] ?? [];
    $s['requests'] = $s['requests'] ?? [];
    $s['notifications_outbox'] = $s['notifications_outbox'] ?? [];

    if ($action === 'add_product') {
        $ids = array_map('intval', array_column($s['products'], 'id'));
        $nextId = (empty($ids) ? 0 : max($ids)) + 1;
        $s['products'][] = [
            'id' => $nextId,
            'title' => trim((string)($input['title'] ?? 'Шинэ шүүлтүүр')),
            'price_mnt' => max(1000, (int)($input['price_mnt'] ?? 45000)),
            'discount_percent' => min(80, max(0, (int)($input['discount_percent'] ?? 0))),
            'interval_days' => max(15, (int)($input['interval_days'] ?? 120)),
            'description' => trim((string)($input['description'] ?? 'Билиг Ус шүүлтүүр')),
        ];
    } elseif ($action === 'delete_product') {
        $pid = (int)($input['id'] ?? 0);
        $s['products'] = array_values(array_filter($s['products'], fn($p) => (int)$p['id'] !== $pid));
    } elseif ($action === 'purchase_filter') {
        $days = max(15, (int)($input['interval_days'] ?? 120));
        $today = date('Y-m-d');
        $nextDate = date('Y-m-d', strtotime("+{$days} days"));
        $recIds = array_map('intval', array_column($s['filter_records'], 'id'));
        $nextId = (empty($recIds) ? 100 : max($recIds)) + 1;

        $userName = trim((string)($input['user_name'] ?? 'Зочин хэрэглэгч'));
        $phone = trim((string)($input['phone'] ?? '99112233'));
        $email = trim((string)($input['email'] ?? 'guest@example.mn'));
        $filterTitle = trim((string)($input['filter_title'] ?? 'Ус шүүгч'));

        $s['filter_records'][] = [
            'id' => $nextId,
            'user_name' => $userName,
            'phone' => $phone,
            'email' => $email,
            'filter_title' => $filterTitle,
            'purchased_at' => $today,
            'next_replace_date' => $nextDate,
            'status' => 'replaced',
            'reminded_via' => [],
        ];

        $ordIds = array_map('intval', array_column($s['orders'], 'id'));
        $oid = (empty($ordIds) ? 500 : max($ordIds)) + 1;
        $s['orders'][] = [
            'id' => $oid,
            'customer' => $userName,
            'phone' => $phone,
            'address' => trim((string)($input['address'] ?? 'Улаанбаатар хот')),
            'total_mnt' => (int)($input['total_mnt'] ?? 0),
            'delivery_status' => 'Захиалга бүртгэгдсэн',
        ];
    } elseif ($action === 'send_reminder') {
        $channel = ($input['channel'] ?? 'email') === 'phone' ? 'phone' : 'email';
        $recId = (int)($input['record_id'] ?? 0);
        foreach ($s['filter_records'] as &$r) {
            if ((int)$r['id'] === $recId) {
                if (!in_array($channel, $r['reminded_via'], true)) {
                    $r['reminded_via'][] = $channel;
                }
                $target = $channel === 'phone' ? $r['phone'] : $r['email'];
                $s['notifications_outbox'][] = [
                    'id' => count($s['notifications_outbox']) + 1,
                    'record_id' => $recId,
                    'user_name' => $r['user_name'],
                    'channel' => $channel,
                    'target' => $target,
                    'message' => "Билиг Ус сануулга: '{$r['filter_title']}' шүүлтүүрийг {$r['next_replace_date']} өдөр солино уу.",
                    'sent_at' => date('Y-m-d H:i:s'),
                ];
                $dispatchedCount++;
            }
        }
        unset($r);
    } elseif ($action === 'try_due_notifications') {
        $today = date('Y-m-d');
        foreach ($s['filter_records'] as &$r) {
            $isDue = ($r['status'] !== 'replaced') || ((string)$r['next_replace_date'] <= $today);
            if ($isDue) {
                $r['status'] = 'pending_replace';
                foreach (['email', 'phone'] as $ch) {
                    $target = $ch === 'phone' ? $r['phone'] : $r['email'];
                    $s['notifications_outbox'][] = [
                        'id' => count($s['notifications_outbox']) + 1,
                        'record_id' => (int)$r['id'],
                        'user_name' => $r['user_name'],
                        'channel' => $ch,
                        'target' => $target,
                        'message' => "[TRY САНАУЛГА] {$r['user_name']} таны '{$r['filter_title']}' шүүлтүүрийн солих хугацаа ({$r['next_replace_date']}) болсон тул солино уу.",
                        'sent_at' => date('Y-m-d H:i:s'),
                    ];
                    if (!in_array($ch, $r['reminded_via'], true)) {
                        $r['reminded_via'][] = $ch;
                    }
                    $dispatchedCount++;
                }
            }
        }
        unset($r);
    } elseif ($action === 'toggle_replace_status') {
        $recId = (int)($input['record_id'] ?? 0);
        foreach ($s['filter_records'] as &$r) {
            if ((int)$r['id'] === $recId) {
                $r['status'] = ($r['status'] === 'replaced') ? 'pending_replace' : 'replaced';
            }
        }
        unset($r);
    } elseif ($action === 'update_delivery') {
        $oid = (int)($input['order_id'] ?? 0);
        $st = trim((string)($input['delivery_status'] ?? 'Хүргэгдсэн'));
        foreach ($s['orders'] as &$o) {
            if ((int)$o['id'] === $oid) {
                $o['delivery_status'] = $st;
            }
        }
        unset($o);
    } elseif ($action === 'add_request') {
        $reqIds = array_map('intval', array_column($s['requests'], 'id'));
        $rid = (empty($reqIds) ? 700 : max($reqIds)) + 1;
        $s['requests'][] = [
            'id' => $rid,
            'contact' => trim((string)($input['contact'] ?? '')),
            'message' => trim((string)($input['message'] ?? '')),
            'created_at' => date('Y-m-d H:i'),
        ];
    }

    return $s;
});

echo json_encode([
    'ok' => true,
    'dispatched_count' => $dispatchedCount,
    'state' => $state,
], JSON_UNESCAPED_UNICODE);