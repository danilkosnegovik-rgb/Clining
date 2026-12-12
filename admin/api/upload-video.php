<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    ict_json_response(405, ['ok' => false, 'error' => 'Метод не поддерживается']);
}

ict_require_admin();

if (!isset($_FILES['video'])) {
    ict_json_response(400, ['ok' => false, 'error' => 'Видеофайл не получен (возможно, превышен лимит post_max_size хостинга).']);
}

$file = $_FILES['video'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    $errCode = (int)$file['error'];
    if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
        ict_json_response(413, ['ok' => false, 'error' => 'Файл превышает лимит загрузки PHP на сервере. Сожмите видео (до 50 МБ) или увеличьте upload_max_filesize в настройках PHP.']);
    }
    ict_json_response(400, ['ok' => false, 'error' => 'Ошибка загрузки видео (код ' . $errCode . ').']);
}

$maxSize = 64 * 1024 * 1024; // 64 MB universal safe limit
if ($file['size'] > $maxSize) {
    ict_json_response(413, ['ok' => false, 'error' => 'Видео больше 64 МБ. Пожалуйста, сожмите файл перед загрузкой.']);
}

$origName = (string)($file['name'] ?? 'video.mp4');
$ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
$allowedExt = ['mp4', 'webm', 'mov', 'm4v'];
if (!in_array($ext, $allowedExt, true)) {
    ict_json_response(400, ['ok' => false, 'error' => 'Поддерживаются только видеоформаты: MP4, WebM, MOV.']);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = (string)$finfo->file($file['tmp_name']);
$allowedMime = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'application/octet-stream'];
if (!in_array($mime, $allowedMime, true)) {
    ict_json_response(400, ['ok' => false, 'error' => 'Недопустимый тип файла: ' . $mime]);
}

$rootDir = dirname(__DIR__, 2);
$videosDir = $rootDir . '/assets/videos';
if (!is_dir($videosDir) && !mkdir($videosDir, 0755, true)) {
    ict_json_response(500, ['ok' => false, 'error' => 'Не удалось создать папку assets/videos']);
}

$base = preg_replace('/[^a-zA-Z0-9_-]/', '', pathinfo((string)($_POST['filename'] ?? $origName), PATHINFO_FILENAME));
if ($base === '') {
    $base = 'video-' . date('Ymd-His');
}
$targetName = $base . '.' . ($ext === 'm4v' ? 'mp4' : $ext);
$targetPath = $videosDir . '/' . $targetName;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
    ict_json_response(500, ['ok' => false, 'error' => 'Не удалось сохранить видеофайл на сервере.']);
}

$relPath = 'assets/videos/' . $targetName;

if (!empty($_POST['mediaJson'])) {
    $decoded = json_decode((string)$_POST['mediaJson'], true);
    if (is_array($decoded)) {
        $mediaPath = $rootDir . '/data/media.json';
        $encoded = json_encode($decoded, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
        file_put_contents($mediaPath, $encoded . "\n", LOCK_EX);
    }
}

ict_json_response(200, [
    'ok' => true,
    'path' => $relPath
]);
