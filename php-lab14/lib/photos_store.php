<?php
declare(strict_types=1);

require_once __DIR__ . '/core.php';

function ensure_photos_store(string $filePath): array
{
    $dir = dirname($filePath);
    if (!is_dir($dir)) {
        mkdir($dir, 0777, true);
    }
    if (!file_exists($filePath)) {
        $initial = [
            ['id' => 1, 'title' => 'Усны дусал', 'description' => 'Цэвэр усны макро зураг', 'tags' => ['water', 'nature'], 'category' => 'water', 'likes' => 5, 'liked' => false],
            ['id' => 2, 'title' => 'Хөвдтэй чулуу', 'description' => 'Голын эрэг орчим', 'tags' => ['river', 'stone'], 'category' => 'nature', 'likes' => 8, 'liked' => false],
            ['id' => 3, 'title' => 'Цэнгэг горхи', 'description' => 'Уулын горхины урсгал', 'tags' => ['water', 'mountain'], 'category' => 'water', 'likes' => 12, 'liked' => true],
        ];
        file_put_contents($filePath, json_encode($initial, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
        return $initial;
    }

    $raw = file_get_contents($filePath);
    $decoded = json_decode($raw ?: '[]', true);
    return is_array($decoded) ? $decoded : [];
}

function with_store_lock(string $filePath, callable $callback)
{
    $dir = dirname($filePath);
    if (!is_dir($dir)) {
        mkdir($dir, 0777, true);
    }
    $lockPath = $filePath . '.lock';
    $fp = fopen($lockPath, 'c+');
    if ($fp === false) {
        throw new RuntimeException('Lock файл нээж чадсангүй.');
    }

    try {
        if (!flock($fp, LOCK_EX)) {
            throw new RuntimeException('flock авч чадсангүй.');
        }
        $items = ensure_photos_store($filePath);
        $result = $callback($items);
        $nextItems = is_array($result) && array_key_exists('items', $result) ? $result['items'] : $items;
        file_put_contents(
            $filePath,
            json_encode(array_values($nextItems), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
            LOCK_EX
        );
        return is_array($result) && array_key_exists('value', $result) ? $result['value'] : $result;
    } finally {
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}

function list_photos(string $filePath, array $filters = [], int $page = 1, int $perPage = 10): array
{
    $all = ensure_photos_store($filePath);
    $filtered = filter_photos($all, $filters);
    return paginate($filtered, $page, $perPage);
}

function create_photo(string $filePath, array $input): array
{
    $title = norm_text(input_string($input, 'title', ''));
    if ($title === '') {
        throw new InvalidArgumentException('Гарчиг хоосон байж болохгүй.');
    }

    $desc = norm_text(input_string($input, 'description', ''));
    $category = trim(input_string($input, 'category', 'general')) ?: 'general';
    $tagsRaw = $input['tags'] ?? [];
    if (is_string($tagsRaw)) {
        $tags = array_values(array_filter(array_map('trim', explode(',', $tagsRaw))));
    } elseif (is_array($tagsRaw)) {
        $tags = array_values(array_filter(array_map(fn($t) => trim((string)$t), $tagsRaw)));
    } else {
        $tags = [];
    }

    return with_store_lock($filePath, function (array $items) use ($title, $desc, $category, $tags): array {
        $maxId = 0;
        foreach ($items as $item) {
            $maxId = max($maxId, (int)($item['id'] ?? 0));
        }
        $newPhoto = [
            'id' => $maxId + 1,
            'title' => $title,
            'description' => $desc,
            'tags' => $tags,
            'category' => $category,
            'likes' => 0,
            'liked' => false,
        ];
        $items[] = $newPhoto;
        return ['items' => $items, 'value' => $newPhoto];
    });
}

function like_photo(string $filePath, int $id, bool $toggle = true): array
{
    if ($id <= 0) {
        throw new InvalidArgumentException('Буруу ID.');
    }

    return with_store_lock($filePath, function (array $items) use ($id, $toggle): array {
        foreach ($items as $idx => $item) {
            if ((int)($item['id'] ?? 0) === $id) {
                $likes = (int)($item['likes'] ?? 0);
                $liked = !empty($item['liked']);
                if ($toggle) {
                    if ($liked) {
                        $likes = max(0, $likes - 1);
                        $liked = false;
                    } else {
                        $likes += 1;
                        $liked = true;
                    }
                } else {
                    $likes += 1;
                    $liked = true;
                }
                $items[$idx]['likes'] = $likes;
                $items[$idx]['liked'] = $liked;
                return ['items' => $items, 'value' => $items[$idx]];
            }
        }
        throw new OutOfBoundsException('Зураг олдсонгүй.');
    });
}