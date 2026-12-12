<?php
require_once 'config.php';
method('POST');

$_SESSION = [];
setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => '/']);
session_destroy();
ok(null, 'Logged out');
