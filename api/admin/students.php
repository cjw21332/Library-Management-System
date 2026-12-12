<?php
require_once __DIR__ . '/../config.php';
$m = method('GET', 'POST');
requireAdmin();

if ($m === 'POST') {
    $d = body();
    $id = intField($d, 'user_id');
    if (!query("SELECT 1 FROM users WHERE id = ? AND role = 'student'", [$id])->fetch()) fail('Student not found', 404);
    if (($d['action'] ?? '') !== 'unlock') fail('Unknown action');
    query('UPDATE users SET login_attempts = 0, last_login_attempt = NULL WHERE id = ?', [$id]);
    ok(null, 'Account unlocked');
}

$params = [MAX_LOGIN_ATTEMPTS, LOGIN_COOLDOWN];
$where = "u.role = 'student'";
$q = trim((string)($_GET['q'] ?? ''));
if ($q !== '') {
    $where .= ' AND (u.student_id LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)';
    $like = '%' . addcslashes(mb_substr($q, 0, 100), '%_\\') . '%';
    array_push($params, $like, $like, $like, $like);
}
ok(query("SELECT u.id, u.student_id, u.first_name, u.middle_name, u.last_name, u.email, u.course, u.year_level, u.contact_number, u.created_at,
        (u.login_attempts >= ? AND u.last_login_attempt > DATE_SUB(NOW(), INTERVAL ? SECOND)) AS locked,
        (SELECT COUNT(*) FROM borrowings b WHERE b.user_id = u.id AND b.status = 'active') AS active_loans,
        (SELECT COUNT(*) FROM borrowings b WHERE b.user_id = u.id AND b.status = 'active' AND b.due_date < NOW()) AS overdue,
        (SELECT COUNT(*) FROM borrowings b WHERE b.user_id = u.id) AS total_loans
    FROM users u WHERE $where ORDER BY u.last_name, u.first_name LIMIT 500", $params)->fetchAll());
