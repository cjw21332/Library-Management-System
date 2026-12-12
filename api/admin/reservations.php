<?php
require_once __DIR__ . '/../config.php';
$m = method('GET', 'DELETE');
requireAdmin();

if ($m === 'DELETE') {
    $id = intField($_GET, 'id');
    $n = query("UPDATE room_reservations SET status = 'cancelled' WHERE id = ? AND status = 'approved' AND end_time > NOW()", [$id])->rowCount();
    if (!$n) fail('Reservation not found or already over.', 404);
    ok(null, 'Reservation cancelled');
}

$past = ($_GET['scope'] ?? 'upcoming') === 'past';
$where = $past ? "(r.end_time <= NOW() OR r.status = 'cancelled')" : "r.status = 'approved' AND r.end_time > NOW()";
ok(query("SELECT r.id, r.start_time, r.end_time, r.purpose, r.status, r.created_at, m.name AS room, m.capacity,
        u.student_id, CONCAT(u.first_name, ' ', u.last_name) AS student
    FROM room_reservations r JOIN meeting_rooms m ON m.id = r.room_id JOIN users u ON u.id = r.user_id
    WHERE $where ORDER BY r.start_time " . ($past ? 'DESC' : 'ASC') . ' LIMIT 300')->fetchAll());
