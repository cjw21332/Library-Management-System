<?php
require_once __DIR__ . '/../config.php';
$m = method('GET', 'POST');
requireAdmin();

if ($m === 'POST') {
    $d = body();
    $id = intField($d, 'request_id');
    $action = $d['action'] ?? '';
    $req = query("SELECT user_id FROM password_reset_requests WHERE id = ? AND status = 'pending'", [$id])->fetch();
    if (!$req) fail('Request not found or already handled.', 404);
    if ($action === 'dismiss') {
        query("UPDATE password_reset_requests SET status = 'expired' WHERE id = ?", [$id]);
        ok(null, 'Request dismissed');
    }
    if ($action !== 'complete') fail('Unknown action');
    // A temporary password shown once to staff, who give it to the student after checking their school ID.
    $alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
    $temp = implode('', array_map(fn() => $alphabet[random_int(0, strlen($alphabet) - 1)], range(1, 6))) . random_int(10, 99);
    $db = db();
    $db->beginTransaction();
    query('UPDATE users SET password = ?, login_attempts = 0, last_login_attempt = NULL, updated_at = NOW() WHERE id = ?',
        [password_hash($temp, PASSWORD_DEFAULT), $req['user_id']]);
    query("UPDATE password_reset_requests SET status = 'completed' WHERE id = ?", [$id]);
    $db->commit();
    ok(['temporary_password' => $temp], 'Password reset');
}

ok(query("SELECT r.id, r.reference, r.status, r.created_at, u.student_id, u.email, CONCAT(u.first_name, ' ', u.last_name) AS student
    FROM password_reset_requests r JOIN users u ON u.id = r.user_id
    ORDER BY r.status = 'pending' DESC, r.created_at DESC LIMIT 200")->fetchAll());
