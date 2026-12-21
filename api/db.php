<?php
// Relational Database Engine Wrapper
// Fully backward-compatible with legacy JsonDB calls while powered by robust PDO SQLite/SQL.

require_once __DIR__ . '/db_pdo.php';

class JsonDB {
    private static function getPdo(): PDO {
        return Database::getConnection();
    }

    // --- User Actions ---
    public static function findUserByEmail($email) {
        $pdo = self::getPdo();
        $stmt = $pdo->prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(:email) LIMIT 1");
        $stmt->execute([':email' => $email]);
        $user = $stmt->fetch();
        return $user ?: null;
    }

    public static function createUser($name, $email, $password, $isVerified = 0) {
        $existing = self::findUserByEmail($email);
        $pdo = self::getPdo();

        if ($existing) {
            // If user is already verified, prevent duplicate signup
            if ((int)($existing['is_verified'] ?? 0) === 1) {
                return false;
            }
            // If user exists but is unverified, update password and name so they can complete verification
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare("UPDATE users SET name = :name, password = :password WHERE LOWER(email) = LOWER(:email)");
            $stmt->execute([':name' => $name, ':password' => $hash, ':email' => $email]);
            return [
                "id" => $existing['id'],
                "name" => $name,
                "email" => $email,
                "credit_limit" => 3.00,
                "is_verified" => 0,
                "created_at" => $existing['created_at']
            ];
        }

        $id = uniqid();
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $now = date('Y-m-d H:i:s');

        $stmt = $pdo->prepare("
            INSERT INTO users (id, name, email, password, credit_limit, is_verified, created_at)
            VALUES (:id, :name, :email, :password, 3.00, :is_verified, :created_at)
        ");
        $stmt->execute([
            ':id' => $id,
            ':name' => $name,
            ':email' => $email,
            ':password' => $hash,
            ':is_verified' => $isVerified,
            ':created_at' => $now
        ]);

        return [
            "id" => $id,
            "name" => $name,
            "email" => $email,
            "credit_limit" => 3.00,
            "is_verified" => $isVerified,
            "created_at" => $now
        ];
    }

    public static function setVerificationCode($email, $code, $expiryMinutes = 15): bool {
        $pdo = self::getPdo();
        $expiry = date('Y-m-d H:i:s', strtotime("+$expiryMinutes minutes"));
        $stmt = $pdo->prepare("UPDATE users SET verification_code = :code, code_expiry = :expiry WHERE LOWER(email) = LOWER(:email)");
        return $stmt->execute([
            ':code' => (string)$code,
            ':expiry' => $expiry,
            ':email' => $email
        ]);
    }

    public static function verifyCode($email, $code): array {
        $user = self::findUserByEmail($email);
        if (!$user) {
            return ['success' => false, 'error' => 'Account not found.'];
        }

        if ((int)($user['is_verified'] ?? 0) === 1) {
            return ['success' => true, 'already_verified' => true, 'user' => $user];
        }

        $storedCode = trim((string)($user['verification_code'] ?? ''));
        $inputCode = trim((string)$code);
        $expiry = $user['code_expiry'] ?? null;

        if (empty($storedCode) || $storedCode !== $inputCode) {
            return ['success' => false, 'error' => 'Incorrect verification code. Please check your email.'];
        }

        if ($expiry && strtotime($expiry) < time()) {
            return ['success' => false, 'error' => 'Verification code has expired. Please request a new code.'];
        }

        // Mark user verified and clear code
        $pdo = self::getPdo();
        $stmt = $pdo->prepare("UPDATE users SET is_verified = 1, verification_code = NULL, code_expiry = NULL WHERE LOWER(email) = LOWER(:email)");
        $stmt->execute([':email' => $email]);

        $user['is_verified'] = 1;
        return ['success' => true, 'user' => $user];
    }

    public static function verifyUser($email, $password) {
        // Hardcoded Master Admin
        if (strcasecmp($email, 'ranjith.mecs@gmail.com') === 0 && $password === 'mecs@gmail.com') {
            $token = self::createSessionToken('ranjith.mecs@gmail.com');
            return [
                "role" => "admin",
                "name" => "Ranjith Admin",
                "email" => "ranjith.mecs@gmail.com",
                "token" => $token
            ];
        }

        $user = self::findUserByEmail($email);
        if ($user && password_verify($password, $user['password'])) {
            // If email is not verified, require verification
            if ((int)($user['is_verified'] ?? 0) === 0) {
                return [
                    "unverified" => true,
                    "name" => $user['name'],
                    "email" => $user['email']
                ];
            }

            $token = self::createSessionToken($user['email']);
            return [
                "role" => "student",
                "name" => $user['name'],
                "email" => $user['email'],
                "token" => $token
            ];
        }
        return null;
    }

    // --- Session Token Security ---
    public static function createSessionToken($email): string {
        $pdo = self::getPdo();
        $token = bin2hex(random_bytes(32));
        $expiry = date('Y-m-d H:i:s', strtotime('+30 days'));

        $stmt = $pdo->prepare("UPDATE users SET auth_token = :token, token_expiry = :expiry WHERE LOWER(email) = LOWER(:email)");
        $stmt->execute([
            ':token' => $token,
            ':expiry' => $expiry,
            ':email' => $email
        ]);

        return $token;
    }

    public static function verifySessionToken(string $token) {
        if (empty($token)) return null;

        $pdo = self::getPdo();
        $stmt = $pdo->prepare("SELECT * FROM users WHERE auth_token = :token AND token_expiry > :now LIMIT 1");
        $stmt->execute([
            ':token' => $token,
            ':now' => date('Y-m-d H:i:s')
        ]);
        $user = $stmt->fetch();
        if ($user) {
            return [
                "role" => strcasecmp($user['email'], 'ranjith.mecs@gmail.com') === 0 ? "admin" : "student",
                "name" => $user['name'],
                "email" => $user['email']
            ];
        }
        return null;
    }

    // --- Project Actions ---
    public static function getProjectsByUser($email) {
        $pdo = self::getPdo();
        $stmt = $pdo->prepare("SELECT * FROM projects WHERE LOWER(email) = LOWER(:email) ORDER BY created_at DESC");
        $stmt->execute([':email' => $email]);
        $rows = $stmt->fetchAll();

        foreach ($rows as &$r) {
            $r['payload'] = json_decode($r['payload'], true);
        }
        return $rows;
    }

    public static function getAllProjects() {
        $pdo = self::getPdo();
        $stmt = $pdo->query("SELECT * FROM projects ORDER BY created_at DESC");
        $rows = $stmt->fetchAll();

        foreach ($rows as &$r) {
            $r['payload'] = json_decode($r['payload'], true);
        }
        return $rows;
    }

    public static function saveProject($email, $title, $domain, $payload) {
        $pdo = self::getPdo();
        $payloadStr = is_string($payload) ? $payload : json_encode($payload);
        $now = date('Y-m-d H:i:s');

        // Check if project already exists for this title and email
        $check = $pdo->prepare("SELECT id, created_at FROM projects WHERE LOWER(email) = LOWER(:email) AND LOWER(title) = LOWER(:title) LIMIT 1");
        $check->execute([':email' => $email, ':title' => $title]);
        $existing = $check->fetch();

        if ($existing) {
            $id = $existing['id'];
            $createdAt = $existing['created_at'];
            $update = $pdo->prepare("
                UPDATE projects 
                SET domain = :domain, payload = :payload, updated_at = :updated_at 
                WHERE id = :id
            ");
            $update->execute([
                ':domain' => $domain,
                ':payload' => $payloadStr,
                ':updated_at' => $now,
                ':id' => $id
            ]);
        } else {
            $id = uniqid();
            $createdAt = $now;
            $insert = $pdo->prepare("
                INSERT INTO projects (id, email, title, domain, payload, created_at, updated_at)
                VALUES (:id, :email, :title, :domain, :payload, :created_at, :updated_at)
            ");
            $insert->execute([
                ':id' => $id,
                ':email' => $email,
                ':title' => $title,
                ':domain' => $domain,
                ':payload' => $payloadStr,
                ':created_at' => $now,
                ':updated_at' => $now
            ]);
        }

        return [
            "id" => $id,
            "email" => $email,
            "title" => $title,
            "domain" => $domain,
            "payload" => is_string($payload) ? json_decode($payload, true) : $payload,
            "created_at" => $createdAt,
            "updated_at" => $now
        ];
    }

    public static function deleteProject($id, $email) {
        $pdo = self::getPdo();
        $stmt = $pdo->prepare("DELETE FROM projects WHERE id = :id AND LOWER(email) = LOWER(:email)");
        $stmt->execute([':id' => $id, ':email' => $email]);
        return $stmt->rowCount() > 0;
    }

    // --- Claude API Token Usage Logs ---
    public static function logUsage($email, $action, $inputTokens, $outputTokens) {
        $pdo = self::getPdo();

        // Claude Haiku 4.5 pricing (claude-haiku-4-5-20251001): $0.80/M input, $4.00/M output
        $inputCost = ($inputTokens / 1000000) * 0.80;
        $outputCost = ($outputTokens / 1000000) * 4.00;
        $totalCost = $inputCost + $outputCost;
        $now = date('Y-m-d H:i:s');
        $id = uniqid();

        $stmt = $pdo->prepare("
            INSERT INTO usage_logs (id, email, action, input_tokens, output_tokens, cost, created_at)
            VALUES (:id, :email, :action, :input_tokens, :output_tokens, :cost, :created_at)
        ");
        $stmt->execute([
            ':id' => $id,
            ':email' => $email ?: 'Anonymous Student',
            ':action' => $action,
            ':input_tokens' => (int)$inputTokens,
            ':output_tokens' => (int)$outputTokens,
            ':cost' => round($totalCost, 6),
            ':created_at' => $now
        ]);

        return [
            "id" => $id,
            "email" => $email ?: 'Anonymous Student',
            "action" => $action,
            "input_tokens" => (int)$inputTokens,
            "output_tokens" => (int)$outputTokens,
            "cost" => round($totalCost, 6),
            "created_at" => $now
        ];
    }

    public static function getUsageStats() {
        $pdo = self::getPdo();

        // 1. Total tokens and spent
        $totals = $pdo->query("SELECT SUM(input_tokens) as total_in, SUM(output_tokens) as total_out, SUM(cost) as total_spent FROM usage_logs")->fetch();
        $totalInput = (int)($totals['total_in'] ?? 0);
        $totalOutput = (int)($totals['total_out'] ?? 0);
        $totalCost = (float)($totals['total_spent'] ?? 0.0);

        // 2. Settings for funded credits
        $settingStmt = $pdo->query("SELECT value FROM settings WHERE key = 'anthropic_funded_credits'");
        $settingRow = $settingStmt->fetch();
        $funded = $settingRow ? (float)$settingRow['value'] : 50.00;
        $remaining = max(0, $funded - $totalCost);

        // 3. User limits and student list
        $userRows = $pdo->query("SELECT * FROM users ORDER BY created_at DESC")->fetchAll();
        $studentLimits = [];
        $studentsList = [];

        foreach ($userRows as $u) {
            $email = $u['email'];
            $limit = (float)($u['credit_limit'] ?? 3.00);
            $studentLimits[strtolower($email)] = $limit;

            // Spend for this student
            $spendStmt = $pdo->prepare("SELECT SUM(cost) as user_spend FROM usage_logs WHERE LOWER(email) = LOWER(:email)");
            $spendStmt->execute([':email' => $email]);
            $userSpend = (float)($spendStmt->fetch()['user_spend'] ?? 0.0);

            // Latest project for this student
            $projStmt = $pdo->prepare("SELECT title, payload FROM projects WHERE LOWER(email) = LOWER(:email) ORDER BY updated_at DESC LIMIT 1");
            $projStmt->execute([':email' => $email]);
            $latestProj = $projStmt->fetch();

            $activePhase = 'Not Started';
            $projectTitle = 'No project started yet';

            if ($latestProj) {
                $projectTitle = $latestProj['title'];
                $payload = json_decode($latestProj['payload'], true);
                $savedStep = $payload['currentStep'] ?? null;
                if ($savedStep === 0 || $savedStep === 1) $activePhase = 'Phase 1: Formulations';
                elseif ($savedStep === 2) $activePhase = 'Phase 2: Methodology';
                elseif ($savedStep === 3) $activePhase = 'Phase 3: Results';
                elseif ($savedStep === 4) $activePhase = 'Phase 4: Completed';
                else $activePhase = 'Phase 1: Setup';
            }

            $studentsList[] = [
                "name" => $u['name'],
                "email" => $u['email'],
                "created_at" => $u['created_at'],
                "credit_limit" => $limit,
                "active_phase" => $activePhase,
                "latest_project_title" => $projectTitle,
                "total_spend" => round($userSpend, 4)
            ];
        }

        // 4. Recent usage logs
        $logs = $pdo->query("SELECT * FROM usage_logs ORDER BY created_at DESC LIMIT 150")->fetchAll();

        // 5. Recent activity logs (admin dashboard)
        $activityLogs = [];
        try {
            $activityLogs = $pdo->query("SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 200")->fetchAll();
        } catch (Exception $e) {}

        return [
            "total_input_tokens" => $totalInput,
            "total_output_tokens" => $totalOutput,
            "total_cost_usd" => round($totalCost, 4),
            "anthropic_funded_credits" => round($funded, 4),
            "anthropic_remaining_credits" => round($remaining, 4),
            "student_limits" => $studentLimits,
            "students" => $studentsList,
            "logs" => $logs,
            "activity_logs" => $activityLogs
        ];
    }

    // --- Student Credit Cap Controls ---
    public static function hasCredits($email) {
        if (strcasecmp($email, 'ranjith.mecs@gmail.com') === 0) {
            return true;
        }

        $pdo = self::getPdo();
        $user = self::findUserByEmail($email);
        $limit = $user ? (float)($user['credit_limit'] ?? 3.00) : 3.00;

        $stmt = $pdo->prepare("SELECT SUM(cost) as spent FROM usage_logs WHERE LOWER(email) = LOWER(:email)");
        $stmt->execute([':email' => $email]);
        $spent = (float)($stmt->fetch()['spent'] ?? 0.0);

        return $spent < $limit;
    }

    public static function extendCredits($email, $amount) {
        $pdo = self::getPdo();

        if (strcasecmp($email, 'anthropic_billing') === 0) {
            $settingStmt = $pdo->query("SELECT value FROM settings WHERE key = 'anthropic_funded_credits'");
            $currentFunded = (float)($settingStmt->fetch()['value'] ?? 50.00);
            $newFunded = $currentFunded + (float)$amount;

            $update = $pdo->prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('anthropic_funded_credits', :val)");
            return $update->execute([':val' => (string)$newFunded]);
        }

        $stmt = $pdo->prepare("UPDATE users SET credit_limit = credit_limit + :amount WHERE LOWER(email) = LOWER(:email)");
        $stmt->execute([':amount' => (float)$amount, ':email' => $email]);
        return $stmt->rowCount() > 0;
    }

    // --- Client IP, Geo Location, Activity Log & OTP Rate Limiting ---
    public static function getClientIp(): string {
        $candidates = [
            $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '',
            $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '',
            $_SERVER['HTTP_X_REAL_IP'] ?? '',
            $_SERVER['REMOTE_ADDR'] ?? ''
        ];
        foreach ($candidates as $raw) {
            if (empty($raw)) continue;
            $parts = explode(',', $raw);
            $ip = trim($parts[0]);
            if (filter_var($ip, FILTER_VALIDATE_IP)) {
                return $ip;
            }
        }
        return 'Unknown';
    }

    public static function getIpLocation(string $ip): string {
        if ($ip === 'Unknown' || $ip === '127.0.0.1' || $ip === '::1') {
            return 'Local / Internal';
        }
        try {
            $ctx = stream_context_create(['http' => ['timeout' => 2]]);
            $resp = @file_get_contents("http://ip-api.com/json/{$ip}?fields=status,city,regionName,country", false, $ctx);
            if ($resp) {
                $data = json_decode($resp, true);
                if (is_array($data) && ($data['status'] ?? '') === 'success') {
                    $parts = array_filter([$data['city'] ?? '', $data['regionName'] ?? '', $data['country'] ?? '']);
                    if (!empty($parts)) return implode(', ', $parts);
                }
            }
        } catch (Exception $e) {}
        return 'Unknown location';
    }

    public static function logActivity(string $userName, string $email, string $action, string $details = ''): void {
        try {
            $pdo = self::getPdo();
            $ip = self::getClientIp();
            $location = self::getIpLocation($ip);
            $stmt = $pdo->prepare("
                INSERT INTO activity_logs (id, user_name, email, action, details, ip_address, location, created_at)
                VALUES (:id, :user_name, :email, :action, :details, :ip_address, :location, :created_at)
            ");
            $stmt->execute([
                ':id' => uniqid('act_', true),
                ':user_name' => $userName ?: 'Unknown',
                ':email' => $email,
                ':action' => $action,
                ':details' => $details,
                ':ip_address' => $ip,
                ':location' => $location,
                ':created_at' => date('Y-m-d H:i:s')
            ]);
        } catch (Exception $e) {
            error_log("Activity log warning: " . $e->getMessage());
        }
    }

    public static function checkOtpRateLimit(string $email, string $ip): array {
        $pdo = self::getPdo();
        $now = time();
        $oneHourAgo = $now - 3600;
        $cooldownAgo = $now - 60;

        // Clean up old rows older than 2 hours
        try {
            $cleanup = $pdo->prepare("DELETE FROM otp_rate_limits WHERE created_at < :cutoff");
            $cleanup->execute([':cutoff' => $now - 7200]);
        } catch (Exception $e) {}

        // 1. 60-second cooldown per email
        $stmt = $pdo->prepare("SELECT MAX(created_at) as last_sent FROM otp_rate_limits WHERE LOWER(email) = LOWER(:email)");
        $stmt->execute([':email' => $email]);
        $lastSent = (int)($stmt->fetch()['last_sent'] ?? 0);
        if ($lastSent > $cooldownAgo) {
            $wait = 60 - ($now - $lastSent);
            return ['allowed' => false, 'error' => "Please wait {$wait} seconds before requesting another verification code."];
        }

        // 2. Max 5 codes per hour per email
        $stmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM otp_rate_limits WHERE LOWER(email) = LOWER(:email) AND created_at >= :since");
        $stmt->execute([':email' => $email, ':since' => $oneHourAgo]);
        if ((int)($stmt->fetch()['cnt'] ?? 0) >= 5) {
            return ['allowed' => false, 'error' => 'Too many verification code requests for this email. Please try again in an hour.'];
        }

        // 3. Max 15 codes per hour per IP
        $stmt = $pdo->prepare("SELECT COUNT(*) as cnt FROM otp_rate_limits WHERE ip_address = :ip AND created_at >= :since");
        $stmt->execute([':ip' => $ip, ':since' => $oneHourAgo]);
        if ((int)($stmt->fetch()['cnt'] ?? 0) >= 15) {
            return ['allowed' => false, 'error' => 'Too many verification code requests from your network. Please try again later.'];
        }

        return ['allowed' => true];
    }

    public static function recordOtpSend(string $email, string $ip): void {
        try {
            $pdo = self::getPdo();
            $stmt = $pdo->prepare("INSERT INTO otp_rate_limits (id, email, ip_address, created_at) VALUES (:id, :email, :ip, :ts)");
            $stmt->execute([
                ':id' => uniqid('otp_', true),
                ':email' => strtolower($email),
                ':ip' => $ip,
                ':ts' => time()
            ]);
        } catch (Exception $e) {}
    }

    // --- Admin: Delete Student & ALL Related Records ---
    public static function deleteStudentCompletely(string $studentEmail): array {
        $target = trim($studentEmail);
        if (empty($target)) {
            return ['success' => false, 'error' => 'Student email is required.'];
        }
        if (strcasecmp($target, 'ranjith.mecs@gmail.com') === 0) {
            return ['success' => false, 'error' => 'Cannot delete the master admin account.'];
        }

        $pdo = self::getPdo();
        $deleted = ['projects' => 0, 'usage_logs' => 0, 'activity_logs' => 0, 'otp_rate_limits' => 0, 'users' => 0];

        try {
            $pdo->beginTransaction();

            $tables = ['projects', 'usage_logs', 'activity_logs', 'otp_rate_limits', 'users'];
            foreach ($tables as $tbl) {
                try {
                    $stmt = $pdo->prepare("DELETE FROM {$tbl} WHERE LOWER(email) = LOWER(:email)");
                    $stmt->execute([':email' => $target]);
                    $deleted[$tbl] = $stmt->rowCount();
                } catch (Exception $e) {
                    // Table might not exist in older DBs
                }
            }

            $pdo->commit();
            return ['success' => true, 'deleted' => $deleted];
        } catch (Exception $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            return ['success' => false, 'error' => 'Database deletion failed: ' . $e->getMessage()];
        }
    }
}
?>
