<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$dataDir = __DIR__ . '/../storage';
if (!is_dir($dataDir)) {
    mkdir($dataDir, 0777, true);
}
$dbFile = $dataDir . '/bilig_full_state.json';
$lockFile = $dbFile . '.lock';

function load_state(string $dbFile): array
{
    if (!file_exists($dbFile)) {
        return [
            'products' => [
                [
                    'id' => 1,
                    'title' => 'RO 5-Үе шаттай Ус Шүүгч Картриж',
                    'price_mnt' => 85000,
                    'discount_percent' => 15,
                    'interval_days' => 180,
                    'image_url' => './images/filter-ro.jpg',
                    'description' => 'Гүн цэвэршүүлэлтийн шүүлтүүр — 6 сар тутам солино.',
                ],
                [
                    'id' => 2,
                    'title' => 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр',
                    'price_mnt' => 42000,
                    'discount_percent' => 20,
                    'interval_days' => 90,
                    'image_url' => './images/filter-carbon.jpg',
                    'description' => 'Үнэр, хлор арилгах шүүлтүүр — 3 сар тутам солино.',
                ],
                [
                    'id' => 3,
                    'title' => 'Эрдэсжүүлэгч Шүүлтүүр (Bilig Mineral)',
                    'price_mnt' => 54000,
                    'discount_percent' => 10,
                    'interval_days' => 120,
                    'image_url' => './images/filter-mineral.jpg',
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
                    'purchased_at' => date('Y-m-d', strtotime('-170 days')),
                    'next_replace_date' => date('Y-m-d', strtotime('+10 days')),
                    'status' => 'pending_replace', // replaced | pending_replace
                    'reminded_via' => [],
                ],
                [
                    'id' => 102,
                    'user_name' => 'Сарантуяа',
                    'phone' => '88004455',
                    'email' => 'saraa@example.mn',
                    'filter_title' => 'Идэвхжүүлсэн Нүүрсний Шүүлтүүр',
                    'purchased_at' => date('Y-m-d', strtotime('-20 days')),
                    'next_replace_date' => date('Y-m-d', strtotime('+70 days')),
                    'status' => 'replaced',
                    'reminded_via' => ['email'],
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
    $raw = file_get_contents($dbFile);
    $decoded = json_decode((string)$raw, true);
    return is_array($decoded) ? $decoded : [];
}

function save_state(string $dbFile, string $lockFile, callable $mutator): array
{
    $fp = fopen($lockFile, 'c+');
    if ($fp === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Lock file error']);
        exit;
    }
    flock($fp, LOCK_EX);
    $state = load_state($dbFile);
    $updated = $mutator($state);
    file_put_contents($dbFile, json_encode($updated, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $updated;
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $state = load_state($dbFile);
    $lookup = trim((string)($_GET['lookup'] ?? ''));
    if ($lookup !== '') {
        $matched = array_values(array_filter($state['filter_records'] ?? [], function ($r) use ($lookup) {
            return strcasecmp((string)($r['phone'] ?? ''), $lookup) === 0
                || strcasecmp((string)($r['email'] ?? ''), $lookup) === 0;
        }));
        echo json_encode(['ok' => true, 'records' => $matched], JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo json_encode(['ok' => true, 'state' => $state], JSON_UNESCAPED_UNICODE);
    exit;
}

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}
$action = (string)($input['action'] ?? '');

if ($method === 'POST') {
    $state = save_state($dbFile, $lockFile, function (array $s) use ($action, $input): array {
        if ($action === 'add_product') {
            $nextId = (max(array_column($s['products'], 'id') ?: [0])) + 1;
            $s['products'][] = [
                'id' => $nextId,
                'title' => trim((string)($input['title'] ?? 'Шинэ шүүлтүүр')),
                'price_mnt' => max(1000, (int)($input['price_mnt'] ?? 45000)),
                'discount_percent' => min(80, max(0, (int)($input['discount_percent'] ?? 0))),
                'interval_days' => max(15, (int)($input['interval_days'] ?? 120)),
                'image_url' => trim((string)($input['image_url'] ?? './images/default.jpg')),
                'description' => trim((string)($input['description'] ?? 'Билиг Ус шүүлтүүр')),
            ];
        } elseif ($action === 'delete_product') {
            $pid = (int)($input['id'] ?? 0);
            $s['products'] = array_values(array_filter($s['products'], fn($p) => (int)$p['id'] !== $pid));
        } elseif ($action === 'purchase_filter') {
            $days = max(15, (int)($input['interval_days'] ?? 120));
            $today = date('Y-m-d');
            $nextDate = date('Y-m-d', strtotime("+{$days} days"));
            $nextId = (max(array_column($s['filter_records'], 'id') ?: [100])) + 1;
            $rec = [
                'id' => $nextId,
                'user_name' => trim((string)($input['user_name'] ?? 'Хэрэглэгч')),
                'phone' => trim((string)($input['phone'] ?? '99000000')),
                'email' => trim((string)($input['email'] ?? 'user@example.mn')),
                'filter_title' => trim((string)($input['filter_title'] ?? 'Ус шүүгч')),
                'purchased_at' => $today,
                'next_replace_date' => $nextDate,
                'status' => 'replaced',
                'reminded_via' => [],
            ];
            $s['filter_records'][] = $rec;

            if (!empty($input['address'])) {
                $oid = (max(array_column($s['orders'], 'id') ?: [500])) + 1;
                $s['orders'][] = [
                    'id' => $oid,
                    'customer' => $rec['user_name'],
                    'phone' => $rec['phone'],
                    'address' => trim((string)$input['address']),
                    'total_mnt' => (int)($input['total_mnt'] ?? 0),
                    'delivery_status' => 'Захиалга баталгаажсан',
                ];
            }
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
                        'channel' => $channel,
                        'target' => $target,
                        'message' => "Билиг Ус сануулга: '{$r['filter_title']}' шүүлтүүрийг {$r['next_replace_date']} өдөр солих хугацаа болж байна.",
                        'sent_at' => date('Y-m-d H:i:s'),
                    ];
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
        } elseif ($action === 'add_request') {
            $rid = (max(array_column($s['requests'], 'id') ?: [700])) + 1;
            $s['requests'][] = [
                'id' => $rid,
                'contact' => trim((string)($input['contact'] ?? '')),
                'message' => trim((string)($input['message'] ?? '')),
                'created_at' => date('Y-m-d H:i'),
            ];
        } elseif ($action === 'update_delivery') {
            $oid = (int)($input['order_id'] ?? 0);
            $st = trim((string)($input['delivery_status'] ?? 'Хүргэлтэд гарсан'));
            foreach ($s['orders'] as &$o) {
                if ((int)$o['id'] === $oid) {
                    $o['delivery_status'] = $st;
                }
            }
            unset($o);
        }
        return $s;
    });

    echo json_encode(['ok' => true, 'state' => $state], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(405);
echo json_encode(['ok' => false, 'error' => 'Method Not Allowed']);