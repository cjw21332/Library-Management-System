<?php
require_once 'config.php';
method('POST');
$userId = requireAuth();

$data = body();
$current = is_string($data['current_password'] ?? null) ? $data['current_password'] : '';
$new = is_string($data['new_password'] ?? null) ? $data['new_password'] : '';

$hash = query('SELECT password FROM users WHERE id = ?', [$userId])->fetchColumn();
if (!password_verify($current, $hash)) fail('Your current password is incorrect.', 403);
if (strlen($new) < 8 || strlen($new) > 72 || !preg_match('/[A-Za-z]/', $new) || !preg_match('/\d/', $new)) {
    fail('New password must be 8–72 characters and include a letter and a number');
}
if ($new === $current) fail('New password must be different from the current one.');

query('UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $userId]);
session_regenerate_id(true);
ok(null, 'Password changed');
