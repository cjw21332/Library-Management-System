<?php
require_once 'config.php';
method('GET');

// A probe, not a guard: answers 200 either way so the landing page can ask without a 401.
$valid = !empty($_SESSION['user_id']) && time() - ($_SESSION['last_activity'] ?? 0) <= SESSION_TIMEOUT;
if (!$valid) {
    session_unset();
    ok(['user' => null]);
}
$_SESSION['last_activity'] = time();
ok(['user' => publicUser((int)$_SESSION['user_id'])]);
