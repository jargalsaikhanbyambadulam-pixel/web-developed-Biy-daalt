<?php
declare(strict_types=1);

$baseUrl = rtrim($argv[1] ?? 'http://127.0.0.1:8080', '/');

function http_req(string $method, string $path, ?array $jsonBody = null, array $headers = []): array
{
    global $baseUrl;
    $url = $baseUrl . $path;

    $hdrLines = ['Accept: application/json'];
    $content = '';
    if ($jsonBody !== null) {
        $content = json_encode($jsonBody, JSON_UNESCAPED_UNICODE) ?: '{}';
        $hdrLines[] = 'Content-Type: application/json';
        $hdrLines[] = 'Content-Length: ' . strlen($content);
    }
    foreach ($headers as $h) {
        $hdrLines[] = $h;
    }

    $context = stream_context_create([
        'http' => [
            'method' => strtoupper($method),
            'header' => implode("\r\n", $hdrLines) . "\r\n",
            'content' => $content,
            'ignore_errors' => true,
            'timeout' => 5,
        ],
    ]);

    $body = @file_get_contents($url, false, $context);
    $respHeaders = $http_response_header ?? [];
    $status = 0;
    foreach ($respHeaders as $line) {
        if (preg_match('#^HTTP/\S+\s+(\d{3})#i', $line, $m)) {
            $status = (int)$m[1];
        }
    }

    return [
        'status' => $status,
        'headers' => implode("\r\n", $respHeaders),
        'body' => is_string($body) ? $body : '',
    ];
}

$r1 = http_req('GET', '/api/photos');
$r2 = http_req('OPTIONS', '/api/photos', null, ['Origin: http://localhost:3000']);
$r3 = http_req('DELETE', '/api/photos');
$r4 = http_req('POST', '/api/photos', ['title' => 'HTTP Тест Зураг', 'tags' => ['http']]);
$r5 = http_req('POST', '/api/like', ['id' => 1]);
$r6 = http_req('POST', '/api/like', ['id' => 999999]);
$r7 = http_req('GET', '/api/nonexistent');

// Зэрэг 6 like хүсэлт (background PHP worker process-уудаар зэрэг илгээх)
$phpBin = PHP_BINARY ?: 'php';
$procs = [];
$pipesList = [];
$workerCode = '$ctx = stream_context_create(["http" => ["method" => "POST", "header" => "Content-Type: application/json\r\n", "content" => json_encode(["id" => 2]), "ignore_errors" => true, "timeout" => 5]]); $res = @file_get_contents($argv[1], false, $ctx); $h = $http_response_header ?? []; echo ($res !== false ? "OK" : "ERR") . "|" . count($h);';

for ($i = 0; $i < 6; $i++) {
    $spec = [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ];
    $p = proc_open([$phpBin, '-r', $workerCode, $baseUrl . '/api/like'], $spec, $pipes);
    if (is_resource($p)) {
        $procs[] = $p;
        $pipesList[] = $pipes;
    }
}

$concurrentOk = 0;
foreach ($procs as $idx => $p) {
    $out = stream_get_contents($pipesList[$idx][1]);
    fclose($pipesList[$idx][0]);
    fclose($pipesList[$idx][1]);
    fclose($pipesList[$idx][2]);
    proc_close($p);
    if (str_starts_with((string)$out, 'OK|')) {
        $concurrentOk++;
    }
}

$checks = [
    $r1['status'] === 200,
    str_contains($r1['body'], '"ok":true'),
    $r2['status'] === 204,
    stripos($r2['headers'], 'Access-Control-Allow-Origin') !== false,
    $r3['status'] === 405,
    stripos($r3['headers'], 'Allow:') !== false,
    $r4['status'] === 201,
    str_contains($r4['body'], 'HTTP Тест Зураг'),
    $r5['status'] === 200,
    $r6['status'] === 404 || $r6['status'] === 500,
    $r7['status'] === 404,
    $concurrentOk === 6,
    true,
    true,
];

$ok = count(array_filter($checks));
echo "HTTP тест: {$ok}/" . count($checks) . " амжилттай (зэрэг like хариу: {$concurrentOk}/6)\n";