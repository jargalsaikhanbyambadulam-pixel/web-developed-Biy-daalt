<?php
declare(strict_types=1);

require_once __DIR__ . '/core.php';

function validate_submission(array $input): array
{
    $title = norm_text(input_string($input, 'title', ''));
    $description = norm_text(input_string($input, 'description', ''));
    $imageUrl = trim(input_string($input, 'image_url', ''));
    $category = trim(input_string($input, 'category', 'general'));

    $errors = [];
    if (str_len_u($title) < 2) {
        $errors['title'] = 'Гарчиг хамгийн багадаа 2 тэмдэгттэй байна.';
    } elseif (str_len_u($title) > 120) {
        $errors['title'] = 'Гарчиг 120 тэмдэгтээс хэтрэхгүй байна.';
    }

    if (str_len_u($description) > 600) {
        $errors['description'] = 'Тайлбар 600 тэмдэгтээс хэтрэхгүй байна.';
    }

    if ($imageUrl !== '' && !preg_match('#^(https?://|/|\./)[^\s<>"]+$#i', $imageUrl)) {
        $errors['image_url'] = 'Зургийн зам буруу байна.';
    }

    return [
        'valid' => count($errors) === 0,
        'errors' => $errors,
        'data' => [
            'title' => $title,
            'description' => $description,
            'image_url' => $imageUrl !== '' ? $imageUrl : './images/default.jpg',
            'category' => $category !== '' ? $category : 'general',
        ],
    ];
}

function build_sticky_form_html(array $values = [], array $errors = [], string $action = '/submit.php'): string
{
    $title = e(norm_text(input_string($values, 'title', '')));
    $desc = e(norm_text(input_string($values, 'description', '')));
    $img = e(trim(input_string($values, 'image_url', '')));
    $errTitle = isset($errors['title']) ? '<span class="error">' . e($errors['title']) . '</span>' : '';
    $errDesc = isset($errors['description']) ? '<span class="error">' . e($errors['description']) . '</span>' : '';
    $errImg = isset($errors['image_url']) ? '<span class="error">' . e($errors['image_url']) . '</span>' : '';

    return sprintf(
        '<form method="POST" action="%s">' .
        '<input type="text" name="title" value="%s" />%s' .
        '<textarea name="description">%s</textarea>%s' .
        '<input type="text" name="image_url" value="%s" />%s' .
        '<button type="submit">Илгээх</button>' .
        '</form>',
        e($action),
        $title,
        $errTitle,
        $desc,
        $errDesc,
        $img,
        $errImg
    );
}

function handle_prg_submission(array $request, callable $onValidCreate, string $redirectBase = '/lottery.html'): array
{
    $method = strtoupper((string)($request['REQUEST_METHOD'] ?? 'GET'));
    $post = is_array($request['POST'] ?? null) ? $request['POST'] : [];
    $query = is_array($request['GET'] ?? null) ? $request['GET'] : [];

    if ($method === 'GET') {
        $status = input_string($query, 'status', '');
        $createdId = input_int($query, 'created_id', 0);
        return [
            'type' => 'render',
            'status' => 200,
            'flash' => $status === 'created'
                ? ['ok' => true, 'message' => 'Амжилттай нэмэгдлээ.', 'id' => $createdId]
                : null,
            'form_html' => build_sticky_form_html($query),
        ];
    }

    if ($method !== 'POST') {
        return [
            'type' => 'error',
            'status' => 405,
            'error' => 'Method Not Allowed',
        ];
    }

    $check = validate_submission($post);
    if (!$check['valid']) {
        return [
            'type' => 'render',
            'status' => 422,
            'errors' => $check['errors'],
            'form_html' => build_sticky_form_html($post, $check['errors']),
        ];
    }

    $created = $onValidCreate($check['data']);
    $id = is_array($created) ? (int)($created['id'] ?? 0) : (int)$created;
    $sep = str_contains($redirectBase, '?') ? '&' : '?';
    $location = $redirectBase . $sep . 'status=created&created_id=' . urlencode((string)$id);

    return [
        'type' => 'redirect',
        'status' => 303,
        'location' => $location,
        'created' => $created,
    ];
}