<?php
require_once 'config.php';
method('POST');

$data = body();
$studentId = str($data, 'studentId', 7);
$password = isset($data['password']) && is_string($data['password']) ? $data['password'] : '';
if (!preg_match('/^\d{2}-\d{4}$/', $studentId)) fail('Student ID must look like 23-0001');
if ($password === '') fail('Password is required');

$user = query('SELECT id, password, login_attempts, last_login_attempt FROM users WHERE student_id = ?', [$studentId])->fetch();

if ($user && $user['login_attempts'] >= MAX_LOGIN_ATTEMPTS) {
    $wait = strtotime($user['last_login_attempt']) + LOGIN_COOLDOWN - time();
    if ($wait > 0) fail('Too many failed attempts. Try again in ' . ceil($wait / 60) . ' minute(s).', 429);
    query('UPDATE users SET login_attempts = 0 WHERE id = ?', [$user['id']]);
    $user['login_attempts'] = 0;
}

if (!$user || !password_verify($password, $user['password'])) {
    if ($user) {
        query('UPDATE users SET login_attempts = login_attempts + 1, last_login_attempt = NOW() WHERE id = ?', [$user['id']]);
        $left = MAX_LOGIN_ATTEMPTS - $user['login_attempts'] - 1;
        if ($left > 0 && $left <= 2) fail("Invalid student ID or password. $left attempt(s) left before a 15-minute lock.", 401);
    }
    fail('Invalid student ID or password', 401);
}

query('UPDATE users SET login_attempts = 0, last_login_attempt = NULL WHERE id = ?', [$user['id']]);
startUserSession((int)$user['id']);
ok(['user' => publicUser((int)$user['id'])], 'Logged in');
