<?php

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');

$isHttps = isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_name('azlan_admin');
session_set_cookie_params([
    'httponly' => true,
    'secure' => $isHttps,
    'samesite' => 'Strict',
    'path' => '/',
]);
session_start();

function respond(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function requestPayload(): array
{
    if (str_contains(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json')) {
        try {
            $payload = json_decode(file_get_contents('php://input'), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            respond(400, ['error' => 'Format data tidak valid.']);
        }
        if (!is_array($payload)) {
            respond(400, ['error' => 'Format data tidak valid.']);
        }
        return $payload;
    }

    return $_POST;
}

function requireAdmin(): void
{
    if (empty($_SESSION['admin_id'])) {
        respond(401, ['error' => 'Silakan masuk kembali sebagai admin.']);
    }
}

function requireCsrf(): void
{
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $expected = $_SESSION['csrf_token'] ?? '';
    if ($provided === '' || $expected === '' || !hash_equals($expected, $provided)) {
        respond(403, ['error' => 'Sesi keamanan tidak valid. Muat ulang halaman admin dan coba lagi.']);
    }
}

function createCsrfToken(): string
{
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf_token'];
}

function productFromRow(array $row): array
{
    try {
        $variants = json_decode($row['variants'], true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        respond(500, ['error' => 'Data varian produk di database tidak valid.']);
    }
    if (!is_array($variants)) {
        respond(500, ['error' => 'Data varian produk di database tidak valid.']);
    }

    return [
        'id' => $row['id'],
        'name' => $row['name'],
        'category' => $row['category'],
        'badge' => $row['badge'],
        'badgeType' => $row['badge_type'],
        'pricePrefix' => $row['price_prefix'],
        'price' => (int) $row['price'],
        'unit' => $row['unit'],
        'image' => $row['image'],
        'shortDesc' => $row['short_desc'],
        'specs' => $row['specs'],
        'storage' => $row['storage_note'],
        'variants' => $variants,
        'isFavorite' => (bool) $row['is_favorite'],
        'discountPercent' => (int) $row['discount_percent'],
    ];
}

function cleanText(array $input, string $key, int $maxLength, bool $required = false): string
{
    $value = trim((string) ($input[$key] ?? ''));
    if (($required && $value === '') || mb_strlen($value) > $maxLength) {
        respond(422, ['error' => "Periksa kembali kolom {$key}."]);
    }
    return $value;
}

function normalizeVariants(mixed $value): array
{
    if (is_string($value)) {
        try {
            $value = json_decode($value, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            respond(422, ['error' => 'Format daftar varian tidak valid.']);
        }
    }

    if (!is_array($value) || count($value) < 1 || count($value) > 30) {
        respond(422, ['error' => 'Tambahkan minimal satu varian dan maksimal 30 varian.']);
    }

    $variants = [];
    foreach ($value as $variant) {
        if (!is_array($variant)) {
            respond(422, ['error' => 'Format varian produk tidak valid.']);
        }
        $label = trim((string) ($variant['label'] ?? ''));
        $price = filter_var($variant['price'] ?? null, FILTER_VALIDATE_INT);
        if ($label === '' || mb_strlen($label) > 120 || $price === false || $price < 0 || $price > 2147483647) {
            respond(422, ['error' => 'Setiap varian harus memiliki nama dan harga yang valid.']);
        }
        $variants[] = ['label' => $label, 'price' => $price];
    }
    return $variants;
}

function saveUploadedImage(): string
{
    $file = $_FILES['imageFile'] ?? null;
    if (!$file || $file['error'] === UPLOAD_ERR_NO_FILE) {
        return '';
    }
    if ($file['error'] !== UPLOAD_ERR_OK || $file['size'] > 5 * 1024 * 1024) {
        respond(422, ['error' => 'Unggah gambar JPG, PNG, atau WebP maksimal 5 MB.']);
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = $finfo->file($file['tmp_name']);
    $extensions = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($extensions[$mime]) || getimagesize($file['tmp_name']) === false) {
        respond(422, ['error' => 'Format gambar harus JPG, PNG, atau WebP yang valid.']);
    }

    $directory = dirname(__DIR__) . '/uploads';
    if (!is_dir($directory) && !mkdir($directory, 0755, true) && !is_dir($directory)) {
        respond(500, ['error' => 'Folder upload tidak dapat dibuat di server.']);
    }
    $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
    if (!move_uploaded_file($file['tmp_name'], $directory . '/' . $filename)) {
        respond(500, ['error' => 'Gambar gagal disimpan. Periksa izin folder uploads di Hostinger.']);
    }
    return 'uploads/' . $filename;
}

function normalizeProduct(array $input, string $uploadedImage = ''): array
{
    $id = strtolower(trim((string) ($input['id'] ?? '')));
    if (!preg_match('/^[a-z0-9][a-z0-9-]{1,79}$/', $id)) {
        respond(422, ['error' => 'ID produk tidak valid. Gunakan huruf kecil, angka, dan tanda hubung.']);
    }

    $categories = ['unggas', 'sapi', 'kambing', 'seafood', 'olahan'];
    $category = trim((string) ($input['category'] ?? ''));
    if (!in_array($category, $categories, true)) {
        respond(422, ['error' => 'Pilih kategori produk yang tersedia.']);
    }

    $variants = normalizeVariants($input['variants'] ?? null);
    $basePrice = min(array_column($variants, 'price'));
    $discountPercent = filter_var($input['discountPercent'] ?? 0, FILTER_VALIDATE_INT);
    if ($discountPercent === false || $discountPercent < 0 || $discountPercent > 90) {
        respond(422, ['error' => 'Diskon harus antara 0 sampai 90 persen.']);
    }

    $image = $uploadedImage !== '' ? $uploadedImage : cleanText($input, 'image', 500, true);
    $isHttpsImage = preg_match('~^https://[^\s]+$~i', $image) === 1;
    $isLocalImage = preg_match('~^(images|uploads)/[A-Za-z0-9._/-]+$~', $image) === 1
        && !str_contains($image, '..');
    if (!$isHttpsImage && !$isLocalImage) {
        respond(422, ['error' => 'Gunakan gambar HTTPS atau file dari folder images/uploads.']);
    }

    $badgeType = trim((string) ($input['badgeType'] ?? 'amber'));
    if (!in_array($badgeType, ['hot', 'sage', 'amber'], true)) {
        $badgeType = 'amber';
    }

    return [
        'id' => $id,
        'name' => cleanText($input, 'name', 180, true),
        'category' => $category,
        'badge' => cleanText($input, 'badge', 80),
        'badge_type' => $badgeType,
        'price_prefix' => cleanText($input, 'pricePrefix', 24) ?: 'Mulai',
        'price' => $basePrice,
        'unit' => cleanText($input, 'unit', 120, true),
        'image' => $image,
        'short_desc' => cleanText($input, 'shortDesc', 1000, true),
        'specs' => cleanText($input, 'specs', 1000),
        'storage_note' => cleanText($input, 'storage', 500),
        'variants' => json_encode($variants, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
        'is_favorite' => filter_var($input['isFavorite'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
        'discount_percent' => $discountPercent,
    ];
}

function saveProduct(PDO $pdo, array $input, bool $isNew, string $uploadedImage = ''): array
{
    $product = normalizeProduct($input, $uploadedImage);
    $exists = $pdo->prepare('SELECT id FROM products WHERE id = :id');
    $exists->execute(['id' => $product['id']]);
    $existingId = $exists->fetchColumn();

    if ($isNew && $existingId) {
        respond(409, ['error' => 'ID produk sudah digunakan. Ubah nama produk atau ID-nya.']);
    }
    if (!$isNew && !$existingId) {
        respond(404, ['error' => 'Produk yang ingin diedit tidak ditemukan.']);
    }

    if ($isNew) {
        $order = (int) $pdo->query('SELECT COALESCE(MAX(sort_order), -1) + 1 FROM products')->fetchColumn();
        $product['sort_order'] = $order;
        $statement = $pdo->prepare(
            'INSERT INTO products
              (id, name, category, badge, badge_type, price_prefix, price, unit, image, short_desc, specs, storage_note, variants, is_favorite, discount_percent, sort_order)
             VALUES
              (:id, :name, :category, :badge, :badge_type, :price_prefix, :price, :unit, :image, :short_desc, :specs, :storage_note, :variants, :is_favorite, :discount_percent, :sort_order)'
        );
    } else {
        $statement = $pdo->prepare(
            'UPDATE products SET
              name=:name, category=:category, badge=:badge, badge_type=:badge_type, price_prefix=:price_prefix,
              price=:price, unit=:unit, image=:image, short_desc=:short_desc, specs=:specs, storage_note=:storage_note,
              variants=:variants, is_favorite=:is_favorite, discount_percent=:discount_percent
             WHERE id=:id'
        );
    }
    $statement->execute($product);

    $fetch = $pdo->prepare('SELECT * FROM products WHERE id = :id');
    $fetch->execute(['id' => $product['id']]);
    return productFromRow($fetch->fetch(PDO::FETCH_ASSOC));
}

function importInitialProducts(PDO $pdo, array $input): array
{
    if ($pdo->query('SELECT COUNT(*) FROM products')->fetchColumn() > 0) {
        respond(409, ['error' => 'Katalog sudah berisi produk. Impor awal hanya bisa dilakukan pada katalog kosong.']);
    }
    $products = $input['products'] ?? null;
    if (!is_array($products) || count($products) < 1 || count($products) > 200) {
        respond(422, ['error' => 'Data katalog awal tidak valid.']);
    }

    $pdo->beginTransaction();
    try {
        foreach ($products as $index => $seed) {
            if (!is_array($seed)) {
                respond(422, ['error' => 'Data katalog awal berisi produk yang tidak valid.']);
            }
            $product = normalizeProduct($seed);
            $statement = $pdo->prepare(
                'INSERT INTO products
                  (id, name, category, badge, badge_type, price_prefix, price, unit, image, short_desc, specs, storage_note, variants, is_favorite, discount_percent, sort_order)
                 VALUES
                  (:id, :name, :category, :badge, :badge_type, :price_prefix, :price, :unit, :image, :short_desc, :specs, :storage_note, :variants, :is_favorite, :discount_percent, :sort_order)'
            );
            $product['sort_order'] = $index;
            $statement->execute($product);
        }
        $pdo->commit();
    } catch (PDOException $error) {
        $pdo->rollBack();
        throw $error;
    }

    return ['imported' => count($products)];
}

$configPath = __DIR__ . '/config.php';
if (!is_file($configPath)) {
    respond(503, ['error' => 'API belum dikonfigurasi. Ikuti langkah konfigurasi Hostinger di HOSTINGER_SETUP.md.']);
}
$config = require $configPath;
foreach (['db_host', 'db_name', 'db_user', 'db_password'] as $requiredKey) {
    if (!is_array($config) || !isset($config[$requiredKey]) || $config[$requiredKey] === '') {
        respond(503, ['error' => 'Konfigurasi database belum lengkap.']);
    }
}

try {
    $pdo = new PDO(
        sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $config['db_host'], $config['db_name']),
        $config['db_user'],
        $config['db_password'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $_GET['action'] ?? '';

    if (!$isHttps && !($method === 'GET' && $action === 'products')) {
        respond(403, ['error' => 'Panel admin dan pengelolaan katalog harus menggunakan HTTPS.']);
    }

    if ($method === 'GET' && $action === 'products') {
        $rows = $pdo->query(
            'SELECT * FROM products ORDER BY is_favorite DESC, sort_order ASC, name ASC'
        )->fetchAll();
        respond(200, ['products' => array_map('productFromRow', $rows)]);
    }

    if ($method === 'GET' && $action === 'session') {
        if (empty($_SESSION['admin_id'])) {
            $adminExists = (int) $pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn() > 0;
            respond(200, ['authenticated' => false, 'needsSetup' => !$adminExists]);
        }
        respond(200, [
            'authenticated' => true,
            'username' => $_SESSION['admin_username'],
            'csrfToken' => $_SESSION['csrf_token'] ?? createCsrfToken(),
        ]);
    }

    if ($method === 'POST' && $action === 'setup') {
        $input = requestPayload();
        if (empty($config['setup_token']) || !hash_equals((string) $config['setup_token'], (string) ($input['setupToken'] ?? ''))) {
            respond(403, ['error' => 'Token setup tidak cocok. Periksa konfigurasi api/config.php.']);
        }
        if ((int) $pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn() > 0) {
            respond(409, ['error' => 'Admin pertama sudah dibuat. Silakan masuk menggunakan akun admin.']);
        }

        $username = trim((string) ($input['username'] ?? ''));
        $password = (string) ($input['password'] ?? '');
        if (!preg_match('/^[A-Za-z0-9._-]{3,80}$/', $username) || strlen($password) < 12) {
            respond(422, ['error' => 'Nama admin harus 3–80 karakter dan kata sandi minimal 12 karakter.']);
        }
        $statement = $pdo->prepare('INSERT INTO admins (id, username, password_hash) VALUES (1, :username, :password_hash)');
        $statement->execute(['username' => $username, 'password_hash' => password_hash($password, PASSWORD_DEFAULT)]);
        session_regenerate_id(true);
        $_SESSION['admin_id'] = 1;
        $_SESSION['admin_username'] = $username;
        respond(201, ['authenticated' => true, 'username' => $username, 'csrfToken' => createCsrfToken()]);
    }

    if ($method === 'POST' && $action === 'login') {
        $input = requestPayload();
        if (!empty($_SESSION['login_locked_until']) && $_SESSION['login_locked_until'] > time()) {
            respond(429, ['error' => 'Terlalu banyak percobaan masuk. Tunggu beberapa menit sebelum mencoba lagi.']);
        }

        $statement = $pdo->prepare('SELECT id, username, password_hash FROM admins WHERE username = :username LIMIT 1');
        $statement->execute(['username' => trim((string) ($input['username'] ?? ''))]);
        $admin = $statement->fetch();
        if (!$admin || !password_verify((string) ($input['password'] ?? ''), $admin['password_hash'])) {
            $_SESSION['login_attempts'] = ($_SESSION['login_attempts'] ?? 0) + 1;
            if ($_SESSION['login_attempts'] >= 5) {
                $_SESSION['login_locked_until'] = time() + 300;
                $_SESSION['login_attempts'] = 0;
            }
            respond(401, ['error' => 'Nama admin atau kata sandi salah.']);
        }

        session_regenerate_id(true);
        $_SESSION['admin_id'] = (int) $admin['id'];
        $_SESSION['admin_username'] = $admin['username'];
        $_SESSION['login_attempts'] = 0;
        unset($_SESSION['login_locked_until']);
        respond(200, ['authenticated' => true, 'username' => $admin['username'], 'csrfToken' => createCsrfToken()]);
    }

    if ($method === 'POST' && $action === 'logout') {
        requireAdmin();
        requireCsrf();
        $_SESSION = [];
        session_destroy();
        respond(200, ['success' => true]);
    }

    if ($method === 'POST' && $action === 'seed') {
        requireAdmin();
        requireCsrf();
        respond(201, importInitialProducts($pdo, requestPayload()));
    }

    if ($method === 'POST' && $action === 'products') {
        requireAdmin();
        requireCsrf();
        $input = requestPayload();
        $isNew = filter_var($input['isNew'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $image = saveUploadedImage();
        respond(200, ['product' => saveProduct($pdo, $input, $isNew, $image)]);
    }

    if ($method === 'DELETE' && $action === 'products') {
        requireAdmin();
        requireCsrf();
        $id = trim((string) ($_GET['id'] ?? ''));
        if ($id === '') {
            respond(422, ['error' => 'ID produk wajib diisi.']);
        }
        $statement = $pdo->prepare('DELETE FROM products WHERE id = :id');
        $statement->execute(['id' => $id]);
        if ($statement->rowCount() === 0) {
            respond(404, ['error' => 'Produk tidak ditemukan.']);
        }
        respond(200, ['success' => true]);
    }

    respond(404, ['error' => 'Endpoint tidak ditemukan.']);
} catch (PDOException $error) {
    error_log('Azlan product API database error: ' . $error->getMessage());
    respond(500, ['error' => 'Operasi database gagal. Periksa koneksi database dan struktur tabel.']);
}
