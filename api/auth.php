<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit(0);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/mailer.php';

$inputJSON = file_get_contents('php://input');
$input = json_decode($inputJSON, true);

$action = $input['action'] ?? '';
$clientIp = JsonDB::getClientIp();

function verifyTurnstileToken(string $token, string $ip): array {
    $secret = defined('TURNSTILE_SECRET_KEY') ? trim(TURNSTILE_SECRET_KEY) : '';
    if (empty($secret)) {
        // Not configured yet — skip enforcement so existing auth keeps working until secret is added
        return ['success' => true, 'skipped' => true];
    }
    if (empty($token)) {
        return ['success' => false, 'error' => 'Please complete the security verification check.'];
    }
    $ch = curl_init('https://challenges.cloudflare.com/turnstile/v0/siteverify');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 10);
    curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
        'secret' => $secret,
        'response' => $token,
        'remoteip' => $ip
    ]));
    $resp = curl_exec($ch);
    curl_close($ch);
    if (!$resp) {
        return ['success' => false, 'error' => 'Security verification service unreachable. Please try again.'];
    }
    $data = json_decode($resp, true);
    if (is_array($data) && !empty($data['success'])) {
        return ['success' => true];
    }
    return ['success' => false, 'error' => 'Security verification failed or expired. Please try again.'];
}

if ($action === 'signup') {
    $name = trim($input['name'] ?? '');
    $email = trim($input['email'] ?? '');
    $password = $input['password'] ?? '';
    $captchaAnswer = trim($input['captcha_answer'] ?? '');
    $captchaInput = trim($input['captcha_input'] ?? '');
    $turnstileToken = trim($input['turnstile_token'] ?? '');

    if (empty($name) || empty($email) || empty($password)) {
        echo json_encode(["error" => "All registration fields are mandatory."]);
        exit;
    }

    if (empty($input['consent_accepted'])) {
        echo json_encode(["error" => "Please accept the Terms, Privacy Policy, and data processing consent."]);
        exit;
    }

    if (strlen($password) < 6) {
        echo json_encode(["error" => "Password must be at least 6 characters long."]);
        exit;
    }

    $turnstileRes = verifyTurnstileToken($turnstileToken, $clientIp);
    if (!$turnstileRes['success']) {
        echo json_encode(["error" => $turnstileRes['error']]);
        exit;
    }

    // Fallback math CAPTCHA check only when Turnstile secret is not yet configured
    if (!empty($turnstileRes['skipped'])) {
        if ($captchaInput === '' || $captchaInput !== $captchaAnswer) {
            echo json_encode(["error" => "Incorrect security CAPTCHA answer. Please try again."]);
            exit;
        }
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        echo json_encode(["error" => "Invalid email address format."]);
        exit;
    }

    // Rate limit OTP sending before creating/sending
    $rateCheck = JsonDB::checkOtpRateLimit($email, $clientIp);
    if (!$rateCheck['allowed']) {
        http_response_code(429);
        JsonDB::logActivity($name, $email, 'otp_rate_limited', $rateCheck['error']);
        echo json_encode(["error" => $rateCheck['error']]);
        exit;
    }

    $newUser = JsonDB::createUser($name, $email, $password, 0);
    if ($newUser) {
        $otp = str_pad((string)mt_rand(100000, 999999), 6, '0', STR_PAD_LEFT);
        JsonDB::setVerificationCode($email, $otp, 15);
        JsonDB::recordOtpSend($email, $clientIp);

        $mailResult = Mailer::sendVerificationCode($email, $name, $otp);

        if (!$mailResult['success']) {
            JsonDB::logActivity($name, $email, 'signup_mail_failed', $mailResult['error']);
            echo json_encode([
                "error" => "Account created, but verification email could not be sent: " . $mailResult['error'],
                "requires_verification" => true,
                "email" => $email
            ]);
            exit;
        }

        JsonDB::logActivity($name, $email, 'signup', 'Verification code sent via email');
        echo json_encode([
            "success" => true,
            "requires_verification" => true,
            "email" => $email,
            "message" => "A 6-digit verification code has been sent to your email."
        ]);
    } else {
        echo json_encode(["error" => "An account with this email already exists. Please sign in."]);
    }
} elseif ($action === 'verify_code') {
    $email = trim($input['email'] ?? '');
    $code = trim($input['code'] ?? '');

    if (empty($email) || empty($code)) {
        echo json_encode(["error" => "Email and verification code are required."]);
        exit;
    }

    $verifyRes = JsonDB::verifyCode($email, $code);
    if ($verifyRes['success']) {
        $token = JsonDB::createSessionToken($email);
        $user = $verifyRes['user'];
        JsonDB::logActivity($user['name'] ?? '', $user['email'], 'email_verified', 'Account verified via 6-digit OTP');
        echo json_encode([
            "success" => true,
            "verified" => true,
            "user" => [
                "role" => "student",
                "name" => $user['name'],
                "email" => $user['email'],
                "token" => $token
            ]
        ]);
    } else {
        JsonDB::logActivity('Unknown', $email, 'verify_failed', $verifyRes['error']);
        echo json_encode(["error" => $verifyRes['error']]);
    }
} elseif ($action === 'resend_code') {
    $email = trim($input['email'] ?? '');
    if (empty($email)) {
        echo json_encode(["error" => "Email address is required."]);
        exit;
    }

    $user = JsonDB::findUserByEmail($email);
    if (!$user) {
        echo json_encode(["error" => "No account found with this email."]);
        exit;
    }

    if ((int)($user['is_verified'] ?? 0) === 1) {
        echo json_encode(["error" => "Your email is already verified. Please sign in."]);
        exit;
    }

    $rateCheck = JsonDB::checkOtpRateLimit($email, $clientIp);
    if (!$rateCheck['allowed']) {
        http_response_code(429);
        JsonDB::logActivity($user['name'] ?? '', $email, 'otp_rate_limited', $rateCheck['error']);
        echo json_encode(["error" => $rateCheck['error']]);
        exit;
    }

    $otp = str_pad((string)mt_rand(100000, 999999), 6, '0', STR_PAD_LEFT);
    JsonDB::setVerificationCode($email, $otp, 15);
    JsonDB::recordOtpSend($email, $clientIp);

    $mailResult = Mailer::sendVerificationCode($email, $user['name'], $otp);
    if ($mailResult['success']) {
        JsonDB::logActivity($user['name'] ?? '', $email, 'otp_resent', 'Verification code resent');
        echo json_encode([
            "success" => true,
            "message" => "A fresh verification code has been sent to your email."
        ]);
    } else {
        JsonDB::logActivity($user['name'] ?? '', $email, 'otp_resend_failed', $mailResult['error']);
        echo json_encode(["error" => "Could not send verification email: " . $mailResult['error']]);
    }
} elseif ($action === 'login') {
    $email = trim($input['email'] ?? '');
    $password = $input['password'] ?? '';
    $turnstileToken = trim($input['turnstile_token'] ?? '');

    if (empty($email) || empty($password)) {
        echo json_encode(["error" => "Email and password are required."]);
        exit;
    }

    $turnstileRes = verifyTurnstileToken($turnstileToken, $clientIp);
    if (!$turnstileRes['success']) {
        echo json_encode(["error" => $turnstileRes['error']]);
        exit;
    }

    $session = JsonDB::verifyUser($email, $password);
    if ($session) {
        if (!empty($session['unverified'])) {
            $rateCheck = JsonDB::checkOtpRateLimit($email, $clientIp);
            if ($rateCheck['allowed']) {
                $otp = str_pad((string)mt_rand(100000, 999999), 6, '0', STR_PAD_LEFT);
                JsonDB::setVerificationCode($email, $otp, 15);
                JsonDB::recordOtpSend($email, $clientIp);
                Mailer::sendVerificationCode($email, $session['name'], $otp);
            }

            JsonDB::logActivity($session['name'] ?? '', $email, 'login_unverified', 'Prompted for email OTP verification');
            echo json_encode([
                "error" => $rateCheck['allowed']
                    ? "Your email address is not verified yet. We have sent a 6-digit verification code to your email."
                    : "Your email address is not verified yet. Please enter the recent code sent to your inbox.",
                "requires_verification" => true,
                "email" => $email
            ]);
            exit;
        }

        JsonDB::logActivity($session['name'] ?? '', $session['email'], 'login', 'Role: ' . ($session['role'] ?? 'student'));
        echo json_encode([
            "success" => true,
            "user" => $session
        ]);
    } else {
        JsonDB::logActivity('Unknown', $email, 'login_failed', 'Invalid email or password');
        echo json_encode(["error" => "Invalid email or password."]);
    }
} else {
    echo json_encode(["error" => "Invalid action."]);
}
?>
