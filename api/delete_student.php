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

$adminEmail = trim($input['admin_email'] ?? ($session ? $session['email'] : ''));
$studentEmail = trim($input['student_email'] ?? '');

// Only the master admin can delete students
if (strcasecmp($adminEmail, 'ranjith.mecs@gmail.com') !== 0) {
    http_response_code(403);
    echo json_encode(["error" => "Unauthorized. Admin privileges required."]);
    exit;
}

if (empty($studentEmail)) {
    echo json_encode(["error" => "Student email is required."]);
    exit;
}

$result = JsonDB::deleteStudentCompletely($studentEmail);
if ($result['success']) {
    JsonDB::logActivity('Ranjith Admin', $adminEmail, 'delete_student', "Deleted student {$studentEmail} and all related records");
    echo json_encode([
        "success" => true,
        "message" => "Deleted {$studentEmail} and all associated data from the database.",
        "deleted" => $result['deleted']
    ]);
} else {
    echo json_encode(["error" => $result['error']]);
}
?>
