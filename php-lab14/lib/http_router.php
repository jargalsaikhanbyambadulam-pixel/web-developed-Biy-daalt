<?php
declare(strict_types=1);

function cors_headers(array $server = [], array $allowedOrigins = ['*']): array
{
    $origin = (string)($server['HTTP_ORIGIN'] ?? '*');
    $allowOrigin = in_array('*', $allowedOrigins, true) || in_array($origin, $allowedOrigins, true)
        ? ($origin !== '' ? $origin : '*')
        : $allowedOrigins[0];

    return [
        'Access-Control-Allow-Origin' => $allowOrigin,
        'Access-Control-Allow-Methods' => 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers' => 'Content-Type, Authorization, X-Requested-With',
        'Access-Control-Max-Age' => '86400',
        'Vary' => 'Origin',
    ];
}

function route_api(string $method, string $path, array $routes, array $server = []): array
{
    $upperMethod = strtoupper($method);
    $cleanPath = '/' . trim(parse_url($path, PHP_URL_PATH) ?: '/', '/');
    if ($cleanPath !== '/' && str_ends_with($cleanPath, '/')) {
        $cleanPath = rtrim($cleanPath, '/');
    }

    $headers = cors_headers($server);

    if ($upperMethod === 'OPTIONS') {
        return [
            'status' => 204,
            'headers' => $headers,
            'body' => null,
        ];
    }

    $matchedRoute = null;
    foreach ($routes as $pattern => $handlers) {
        $normPattern = '/' . trim($pattern, '/');
        if ($normPattern !== '/' && str_ends_with($normPattern, '/')) {
            $normPattern = rtrim($normPattern, '/');
        }
        if ($normPattern === $cleanPath) {
            $matchedRoute = $handlers;
            break;
        }
    }

    if ($matchedRoute === null) {
        return [
            'status' => 404,
            'headers' => array_merge($headers, ['Content-Type' => 'application/json; charset=utf-8']),
            'body' => ['ok' => false, 'error' => 'Not Found'],
        ];
    }

    $allowedMethods = array_map('strtoupper', array_keys($matchedRoute));
    if (!in_array('OPTIONS', $allowedMethods, true)) {
        $allowedMethods[] = 'OPTIONS';
    }

    if (!isset($matchedRoute[$upperMethod])) {
        $allowHeader = implode(', ', array_unique($allowedMethods));
        return [
            'status' => 405,
            'headers' => array_merge($headers, [
                'Allow' => $allowHeader,
                'Content-Type' => 'application/json; charset=utf-8',
            ]),
            'body' => ['ok' => false, 'error' => 'Method Not Allowed', 'allow' => $allowHeader],
        ];
    }

    $handler = $matchedRoute[$upperMethod];
    $payload = $handler();

    return [
        'status' => (int)($payload['status'] ?? 200),
        'headers' => array_merge($headers, [
            'Content-Type' => 'application/json; charset=utf-8',
        ], is_array($payload['headers'] ?? null) ? $payload['headers'] : []),
        'body' => $payload['body'] ?? $payload,
    ];
}