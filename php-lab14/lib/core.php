<?php
declare(strict_types=1);

function e(?string $value): string
{
    return htmlspecialchars($value ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function str_lower_u(string $s): string
{
    return function_exists('mb_strtolower') ? mb_strtolower($s, 'UTF-8') : strtolower($s);
}

function str_len_u(string $s): int
{
    if (function_exists('mb_strlen')) {
        return mb_strlen($s, 'UTF-8');
    }
    preg_match_all('/./u', $s, $m);
    return count($m[0]);
}

function str_pos_u(string $haystack, string $needle): int|false
{
    if ($needle === '') {
        return 0;
    }
    return function_exists('mb_strpos') ? mb_strpos($haystack, $needle, 0, 'UTF-8') : strpos($haystack, $needle);
}

function input_string(array $source, string $key, string $default = ''): string
{
    if (!array_key_exists($key, $source) || $source[$key] === null) {
        return $default;
    }
    return is_scalar($source[$key]) ? (string)$source[$key] : $default;
}

function input_int(array $source, string $key, int $default = 0): int
{
    if (!array_key_exists($key, $source) || $source[$key] === null || $source[$key] === '') {
        return $default;
    }
    $val = $source[$key];
    if (is_int($val)) {
        return $val;
    }
    if (is_string($val)) {
        $trimmed = trim($val);
        if (preg_match('/^[+-]?\d+$/', $trimmed) === 1) {
            return (int)$trimmed;
        }
    }
    if (is_float($val) && is_finite($val) && floor($val) === $val) {
        return (int)$val;
    }
    return $default;
}

function norm_text(?string $text): string
{
    if ($text === null) {
        return '';
    }
    $clean = str_replace(["\r\n", "\r"], "\n", $text);
    $clean = preg_replace('/[^\S\n]+/u', ' ', $clean) ?? $clean;
    $clean = preg_replace('/\n{3,}/', "\n\n", $clean) ?? $clean;
    return trim($clean);
}

function mn_compare(string $a, string $b): int
{
    $order = [
        'а' => 1, 'б' => 2, 'в' => 3, 'г' => 4, 'д' => 5, 'е' => 6, 'ё' => 7,
        'ж' => 8, 'з' => 9, 'и' => 10, 'й' => 11, 'к' => 12, 'л' => 13, 'м' => 14,
        'н' => 15, 'о' => 16, 'ө' => 17, 'п' => 18, 'р' => 19, 'с' => 20, 'т' => 21,
        'у' => 22, 'ү' => 23, 'ф' => 24, 'х' => 25, 'ц' => 26, 'ч' => 27, 'ш' => 28,
        'щ' => 29, 'ъ' => 30, 'ы' => 31, 'ь' => 32, 'э' => 33, 'ю' => 34, 'я' => 35,
    ];

    $cleanA = preg_replace('/^\xEF\xBB\xBF/u', '', trim($a)) ?? trim($a);
    $cleanB = preg_replace('/^\xEF\xBB\xBF/u', '', trim($b)) ?? trim($b);
    $la = str_lower_u($cleanA);
    $lb = str_lower_u($cleanB);
    if ($la === $lb) {
        return 0;
    }

    preg_match_all('/./u', $la, $mA);
    preg_match_all('/./u', $lb, $mB);
    $charsA = $mA[0] ?? [];
    $charsB = $mB[0] ?? [];
    $len = min(count($charsA), count($charsB));

    for ($i = 0; $i < $len; $i++) {
        $ca = $charsA[$i];
        $cb = $charsB[$i];
        if ($ca === $cb) {
            continue;
        }
        $ra = $order[$ca] ?? null;
        $rb = $order[$cb] ?? null;
        if ($ra !== null && $rb !== null) {
            return $ra <=> $rb;
        }
        if ($ra !== null) {
            return -1;
        }
        if ($rb !== null) {
            return 1;
        }
        return $ca <=> $cb;
    }

    return count($charsA) <=> count($charsB);
}

function filter_photos(array $photos, array $filters = []): array
{
    $q = str_lower_u(trim(input_string($filters, 'q', '')));
    $tag = str_lower_u(trim(input_string($filters, 'tag', '')));
    $onlyLiked = !empty($filters['liked']);
    $sort = input_string($filters, 'sort', 'id_asc');

    $matched = array_values(array_filter($photos, function ($item) use ($q, $tag, $onlyLiked): bool {
        if (!is_array($item)) {
            return false;
        }
        if ($onlyLiked && empty($item['liked'])) {
            return false;
        }
        if ($tag !== '' && $tag !== 'all') {
            $itemTags = array_map(
                fn($t) => str_lower_u((string)$t),
                is_array($item['tags'] ?? null) ? $item['tags'] : []
            );
            $itemCat = str_lower_u((string)($item['category'] ?? ''));
            if (!in_array($tag, $itemTags, true) && $itemCat !== $tag) {
                return false;
            }
        }
        if ($q !== '') {
            $title = str_lower_u((string)($item['title'] ?? ''));
            $desc = str_lower_u((string)($item['description'] ?? ''));
            $tagsText = str_lower_u(implode(' ', is_array($item['tags'] ?? null) ? $item['tags'] : []));
            $haystack = $title . ' ' . $desc . ' ' . $tagsText;
            if (str_pos_u($haystack, $q) === false) {
                return false;
            }
        }
        return true;
    }));

    usort($matched, function (array $a, array $b) use ($sort): int {
        return match ($sort) {
            'title_asc' => mn_compare((string)($a['title'] ?? ''), (string)($b['title'] ?? '')),
            'title_desc' => mn_compare((string)($b['title'] ?? ''), (string)($a['title'] ?? '')),
            'likes_desc' => ((int)($b['likes'] ?? 0) <=> (int)($a['likes'] ?? 0))
                ?: ((int)($a['id'] ?? 0) <=> (int)($b['id'] ?? 0)),
            'id_desc' => (int)($b['id'] ?? 0) <=> (int)($a['id'] ?? 0),
            default => (int)($a['id'] ?? 0) <=> (int)($b['id'] ?? 0),
        };
    });

    return $matched;
}

function paginate(array $items, int $page = 1, int $perPage = 10): array
{
    $safePerPage = max(1, $perPage);
    $total = count($items);
    $totalPages = max(1, (int)ceil($total / $safePerPage));
    $safePage = min(max(1, $page), $totalPages);
    $offset = ($safePage - 1) * $safePerPage;

    return [
        'items' => array_slice($items, $offset, $safePerPage),
        'page' => $safePage,
        'per_page' => $safePerPage,
        'total' => $total,
        'total_pages' => $totalPages,
        'has_prev' => $safePage > 1,
        'has_next' => $safePage < $totalPages,
    ];
}