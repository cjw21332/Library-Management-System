<?php
require_once 'config.php';
method('POST');

// shortcut: rate limit is per browser session, which a determined attacker can reset; move to an IP-keyed table if abused.
$recent = array_filter($_SESSION['reset_requests'] ?? [], fn($t) => $t > time() - 3600);
if (count($recent) >= 5) fail('Too many requests. Please try again in an hour or visit the circulation desk.', 429);

$data = body();
$studentId = str($data, 'studentId', 7);
$email = strtolower(str($data, 'email', 100));
if (!preg_match('/^\d{2}-\d{4}$/', $studentId)) fail('Student ID must look like 23-0001');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email address');

$recent[] = time();
$_SESSION['reset_requests'] = array_values($recent);

// Unambiguous characters only, so it reads cleanly over the counter.
$alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
$reference = 'RST-' . implode('', array_map(fn() => $alphabet[random_int(0, strlen($alphabet) - 1)], range(1, 6)));

$user = query('SELECT id FROM users WHERE student_id = ? AND email = ?', [$studentId, $email])->fetch();
if ($user) {
    query("UPDATE password_reset_requests SET status = 'expired' WHERE user_id = ? AND status = 'pending'", [$user['id']]);
    query('INSERT INTO password_reset_requests (user_id, reference) VALUES (?, ?)', [$user['id'], $reference]);
}
// Same answer either way, so this form cannot be used to discover which student IDs are registered.
ok(['reference' => $reference], 'Request received');
