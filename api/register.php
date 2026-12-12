<?php
require_once 'config.php';
method('POST');

$data = body();
$studentId = str($data, 'studentId', 7);
$email = strtolower(str($data, 'email', 100));
$firstName = str($data, 'firstName', 50);
$middleName = str($data, 'middleName', 50, false);
$lastName = str($data, 'lastName', 50);
$password = isset($data['password']) && is_string($data['password']) ? $data['password'] : '';

if (!preg_match('/^\d{2}-\d{4}$/', $studentId)) fail('Student ID must look like 23-0001');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email address');
foreach ([$firstName, $middleName, $lastName] as $name) {
    if ($name !== null && !preg_match("/^[\p{L} .'-]+$/u", $name)) fail('Names may only contain letters, spaces, dots, apostrophes and hyphens');
}
if (strlen($password) < 8 || strlen($password) > 72 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
    fail('Password must be 8–72 characters and include a letter and a number');
}

if (query('SELECT 1 FROM users WHERE student_id = ?', [$studentId])->fetch()) fail('That student ID is already registered', 409);
if (query('SELECT 1 FROM users WHERE email = ?', [$email])->fetch()) fail('That email is already registered', 409);

query('INSERT INTO users (student_id, first_name, middle_name, last_name, email, password) VALUES (?, ?, ?, ?, ?, ?)',
    [$studentId, $firstName, $middleName, $lastName, $email, password_hash($password, PASSWORD_DEFAULT)]);
$id = (int)db()->lastInsertId();
startUserSession($id);
ok(['user' => publicUser($id)], 'Account created');
