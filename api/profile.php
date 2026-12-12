<?php
require_once 'config.php';
$m = method('GET', 'PUT');
$userId = requireAuth();

if ($m === 'GET') {
    $stats = query("SELECT COUNT(*) AS total_borrowed,
            SUM(status = 'active') AS active_loans,
            SUM(status = 'returned') AS returned
        FROM borrowings WHERE user_id = ?", [$userId])->fetch();
    ok(['user' => publicUser($userId), 'stats' => array_map('intval', $stats)]);
}

$data = body();
$first = str($data, 'first_name', 50);
$middle = str($data, 'middle_name', 50, false);
$last = str($data, 'last_name', 50);
$course = str($data, 'course', 100, false);
$contact = str($data, 'contact_number', 20, false);
$year = ($data['year_level'] ?? '') === '' || $data['year_level'] === null ? null : intField($data, 'year_level', 1, 5);

foreach ([$first, $middle, $last] as $name) {
    if ($name !== null && !preg_match("/^[\p{L} .'-]+$/u", $name)) fail('Names may only contain letters, spaces, dots, apostrophes and hyphens');
}
if ($contact !== null && !preg_match('/^(09\d{9}|\+639\d{9})$/', preg_replace('/[\s-]/', '', $contact))) {
    fail('Contact number must be a PH mobile number, e.g. 09171234567');
}
$contact = $contact === null ? null : preg_replace('/[\s-]/', '', $contact);

query('UPDATE users SET first_name = ?, middle_name = ?, last_name = ?, course = ?, year_level = ?, contact_number = ?, updated_at = NOW() WHERE id = ?',
    [$first, $middle, $last, $course, $year, $contact, $userId]);
ok(['user' => publicUser($userId)], 'Profile saved');
