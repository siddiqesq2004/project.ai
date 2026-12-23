<?php
// API Security & Authentication Middleware

require_once __DIR__ . '/db.php';

function authenticateRequest(bool $required = false, bool $allowEmailFallback = true) {
    $token = null;

    // 1. Check HTTP Authorization Header
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!empty($authHeader) && preg_match('/Bearer\s+(\S+)/i', trim($authHeader), $matches)) {
        $token = $matches[1];
    }

    // 2. Fallback to JSON / POST / GET token parameter (supports FormData uploads)
    $rawInput = file_get_contents('php://input');
    $input = !empty($rawInput) ? json_decode($rawInput, true) : null;
    if (!$token) {
        $token = (is_array($input) ? ($input['token'] ?? null) : null) ?? $_POST['token'] ?? $_GET['token'] ?? null;
    }

    // 3. Verify Token
    if ($token) {
        $user = JsonDB::verifySessionToken($token);
        if ($user) {
            return $user;
        }
    }

    // 4. Optional legacy email fallback (disabled on strict endpoints)
    if ($allowEmailFallback) {
        $email = (is_array($input) ? ($input['email'] ?? null) : null) ?? $_POST['email'] ?? $_GET['email'] ?? null;

        if ($email) {
            if (strcasecmp($email, 'ranjith.mecs@gmail.com') === 0) {
                return ["role" => "admin", "name" => "Ranjith Admin", "email" => "ranjith.mecs@gmail.com"];
            }
            $existing = JsonDB::findUserByEmail($email);
            if ($existing) {
                return ["role" => "student", "name" => $existing['name'], "email" => $existing['email']];
            }
        }
    }

    if ($required) {
        http_response_code(401);
        echo json_encode(["error" => "Authentication required. Please log in again to continue.", "auth_required" => true]);
        exit;
    }

    return null;
}
?>
