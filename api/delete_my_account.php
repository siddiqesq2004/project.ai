<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit(0);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/middleware.php';

$session = authenticateRequest(false);
$input = json_decode(file_get_contents('php://input'), true);

$email = trim($session['email'] ?? ($input['email'] ?? ''));

if (empty($email)) {
    http_response_code(401);
    echo json_encode(["error" => "Authentication required to delete your account."]);
    exit;
}

if (strcasecmp($email, 'ranjith.mecs@gmail.com') === 0) {
    echo json_encode(["error" => "The master admin account cannot be self-deleted."]);
    exit;
}

$result = JsonDB::deleteStudentCompletely($email);
if ($result['success']) {
    echo json_encode([
        "success" => true,
        "message" => "Your account and all associated data have been permanently deleted.",
        "deleted" => $result['deleted']
    ]);
} else {
    echo json_encode(["error" => $result['error']]);
}
?>
