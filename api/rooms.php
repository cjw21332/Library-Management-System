<?php
require_once 'config.php';
$m = method('GET', 'POST', 'DELETE');
$userId = requireAuth();

const OPEN_HOUR = 8, CLOSE_HOUR = 18, MIN_MINUTES = 30, MAX_MINUTES = 180, MAX_UPCOMING = 3;

if ($m === 'GET') {
    $date = $_GET['date'] ?? date('Y-m-d');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) fail('Date must be YYYY-MM-DD');

    $rooms = query('SELECT id, name, capacity, features, status FROM meeting_rooms ORDER BY capacity, name')->fetchAll();
    $booked = query("SELECT room_id, start_time, end_time, user_id = ? AS mine FROM room_reservations
                     WHERE status = 'approved' AND DATE(start_time) = ? ORDER BY start_time", [$userId, $date])->fetchAll();
    foreach ($rooms as &$room) {
        $room['features'] = json_decode($room['features'], true) ?: []; // MariaDB returns JSON columns as text
        $room['bookings'] = array_values(array_filter($booked, fn($b) => $b['room_id'] == $room['id']));
    }
    $mine = query("SELECT r.id, r.start_time, r.end_time, r.purpose, r.status, m.name AS room_name
                   FROM room_reservations r JOIN meeting_rooms m ON m.id = r.room_id
                   WHERE r.user_id = ? AND r.status = 'approved' AND r.end_time > NOW() ORDER BY r.start_time", [$userId])->fetchAll();
    ok(['rooms' => $rooms, 'my_reservations' => $mine, 'hours' => ['open' => OPEN_HOUR, 'close' => CLOSE_HOUR]]);
}

if ($m === 'DELETE') {
    $id = intField($_GET, 'id');
    $n = query("UPDATE room_reservations SET status = 'cancelled' WHERE id = ? AND user_id = ? AND status = 'approved' AND start_time > NOW()",
        [$id, $userId])->rowCount();
    if (!$n) fail('Reservation not found, or it has already started.', 404);
    ok(null, 'Reservation cancelled');
}

// POST: create a reservation
$data = body();
$roomId = intField($data, 'room_id');
$purpose = str($data, 'purpose', 255);
$parse = function (string $key) use ($data): DateTimeImmutable {
    $raw = str($data, $key, 25);
    $dt = DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', substr($raw, 0, 16));
    if (!$dt || $dt->format('Y-m-d\TH:i') !== substr($raw, 0, 16)) fail("Field '$key' must be a valid date and time"); // rejects rollovers like Feb 30
    return $dt;
};
$start = $parse('start_time');
$end = $parse('end_time');

$minutes = ($end->getTimestamp() - $start->getTimestamp()) / 60;
if ($start <= new DateTimeImmutable()) fail('The start time must be in the future.');
if ($start->format('Y-m-d') !== $end->format('Y-m-d')) fail('A reservation must start and end on the same day.');
if ((int)$start->format('N') > 5) fail('Rooms can only be reserved Monday to Friday.');
if ((int)$start->format('G') < OPEN_HOUR || $end->format('H:i') > sprintf('%02d:00', CLOSE_HOUR)) {
    fail(sprintf('Rooms are available from %d:00 AM to %d:00 PM.', OPEN_HOUR, CLOSE_HOUR - 12));
}
if ($minutes < MIN_MINUTES || $minutes > MAX_MINUTES) fail('A reservation must be between 30 minutes and 3 hours long.');

$room = query('SELECT status FROM meeting_rooms WHERE id = ?', [$roomId])->fetch();
if (!$room) fail('Room not found', 404);
if ($room['status'] !== 'available') fail('This room is under maintenance.', 409);

$upcoming = query("SELECT COUNT(*) FROM room_reservations WHERE user_id = ? AND status = 'approved' AND end_time > NOW()", [$userId])->fetchColumn();
if ($upcoming >= MAX_UPCOMING) fail('You can hold at most ' . MAX_UPCOMING . ' upcoming reservations.', 409);

$s = $start->format('Y-m-d H:i:s');
$e = $end->format('Y-m-d H:i:s');
$db = db();
$db->beginTransaction();
try {
    query('SELECT id FROM meeting_rooms WHERE id = ? FOR UPDATE', [$roomId]); // serialize bookings per room
    $clash = query("SELECT 1 FROM room_reservations WHERE room_id = ? AND status = 'approved' AND start_time < ? AND end_time > ?",
        [$roomId, $e, $s])->fetch();
    if ($clash) fail('That time overlaps an existing booking. Please pick another slot.', 409);
    query('INSERT INTO room_reservations (room_id, user_id, start_time, end_time, purpose) VALUES (?, ?, ?, ?, ?)',
        [$roomId, $userId, $s, $e, $purpose]);
    $db->commit();
} catch (Throwable $ex) {
    if ($db->inTransaction()) $db->rollBack();
    throw $ex;
}
ok(null, 'Room reserved for ' . $start->format('D, M j g:i A') . '–' . $end->format('g:i A'));
