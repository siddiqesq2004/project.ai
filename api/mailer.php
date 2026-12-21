<?php
// Pure PHP SMTP Mailer Client for Hostinger Mail Service
// Supports SSL (Port 465) and TLS (Port 587) with Zero External Dependencies.

require_once __DIR__ . '/config.php';

class Mailer {

    public static function sendVerificationCode(string $toEmail, string $toName, string $code): array {
        // 1. Verify credentials are configured
        if (!defined('SMTP_USER') || !defined('SMTP_PASS') || 
            SMTP_USER === 'PASTE_YOUR_HOSTINGER_EMAIL_HERE' || 
            SMTP_PASS === 'PASTE_YOUR_HOSTINGER_PASSWORD_HERE' ||
            empty(SMTP_USER) || empty(SMTP_PASS)) {
            return [
                'success' => false,
                'error' => 'Hostinger SMTP credentials are not configured yet. Please enter your email and password in api/config.php.'
            ];
        }

        $fromEmail = SMTP_USER;
        $fromName = defined('SMTP_FROM_NAME') ? SMTP_FROM_NAME : 'Rademics';
        $subject = "$code is your Rademics verification code";

        $htmlBody = self::buildEmailTemplate($toName, $code);

        return self::sendSmtpMail($toEmail, $fromEmail, $fromName, $subject, $htmlBody, $code, $toName);
    }

    public static function testConnection(): array {
        if (!defined('SMTP_USER') || !defined('SMTP_PASS') || 
            SMTP_USER === 'PASTE_YOUR_HOSTINGER_EMAIL_HERE' || 
            SMTP_PASS === 'PASTE_YOUR_HOSTINGER_PASSWORD_HERE') {
            return [
                'success' => false,
                'error' => 'Hostinger SMTP credentials have not been pasted into api/config.php yet.'
            ];
        }

        $host = defined('SMTP_HOST') ? SMTP_HOST : 'smtp.hostinger.com';
        $port = defined('SMTP_PORT') ? SMTP_PORT : 465;
        $secure = defined('SMTP_SECURE') ? strtolower(SMTP_SECURE) : 'ssl';

        $transport = ($secure === 'ssl') ? ("ssl://" . $host . ":" . $port) : ("tcp://" . $host . ":" . $port);
        $context = stream_context_create([
            'ssl' => [
                'verify_peer' => false,
                'verify_peer_name' => false,
                'allow_self_signed' => true
            ]
        ]);

        $errno = 0;
        $errstr = '';
        $socket = @stream_socket_client($transport, $errno, $errstr, 10, STREAM_CLIENT_CONNECT, $context);
        if (!$socket) {
            return ['success' => false, 'error' => "Cannot connect to Hostinger SMTP ($transport): $errstr ($errno)"];
        }

        $greeting = fgets($socket, 512);
        fclose($socket);

        return [
            'success' => true,
            'message' => "Connected successfully to Hostinger SMTP ($transport). Server greeting: " . trim($greeting)
        ];
    }

    private static function sendSmtpMail(string $toEmail, string $fromEmail, string $fromName, string $subject, string $htmlBody, string $code = '', string $toName = ''): array {
        $host = defined('SMTP_HOST') ? SMTP_HOST : 'smtp.hostinger.com';
        $port = defined('SMTP_PORT') ? SMTP_PORT : 465;
        $user = SMTP_USER;
        $pass = SMTP_PASS;
        $secure = defined('SMTP_SECURE') ? strtolower(SMTP_SECURE) : 'ssl';

        $transport = ($secure === 'ssl') ? ("ssl://" . $host . ":" . $port) : ("tcp://" . $host . ":" . $port);
        $context = stream_context_create([
            'ssl' => [
                'verify_peer' => false,
                'verify_peer_name' => false,
                'allow_self_signed' => true
            ]
        ]);

        $errno = 0;
        $errstr = '';
        $socket = @stream_socket_client($transport, $errno, $errstr, 12, STREAM_CLIENT_CONNECT, $context);
        if (!$socket) {
            return ['success' => false, 'error' => "Failed connecting to Hostinger SMTP server: $errstr ($errno)"];
        }

        stream_set_timeout($socket, 10);

        $readResponse = function() use ($socket) {
            $data = "";
            while ($line = fgets($socket, 512)) {
                $data .= $line;
                if (isset($line[3]) && $line[3] === ' ') {
                    break;
                }
            }
            return $data;
        };

        $sendCommand = function($cmd, $expectedCode) use ($socket, $readResponse) {
            fwrite($socket, $cmd . "\r\n");
            $response = $readResponse();
            $code = substr($response, 0, 3);
            if ($code != $expectedCode) {
                return ['success' => false, 'error' => "SMTP Error on [$cmd]: Expected $expectedCode, got $response"];
            }
            return ['success' => true, 'response' => $response];
        };

        // 1. Initial Greeting
        $initResp = $readResponse();
        if (substr($initResp, 0, 3) != '220') {
            fclose($socket);
            return ['success' => false, 'error' => "Invalid greeting from Hostinger SMTP: $initResp"];
        }

        // 2. EHLO
        $res = $sendCommand("EHLO localhost", '250');
        if (!$res['success']) {
            fclose($socket);
            return $res;
        }

        // 3. STARTTLS if port 587
        if ($secure === 'tls' || $port == 587) {
            $res = $sendCommand("STARTTLS", '220');
            if ($res['success']) {
                stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT);
                $sendCommand("EHLO localhost", '250');
            }
        }

        // 4. AUTH LOGIN
        $res = $sendCommand("AUTH LOGIN", '334');
        if (!$res['success']) {
            fclose($socket);
            return $res;
        }

        // Send base64 Username
        $res = $sendCommand(base64_encode($user), '334');
        if (!$res['success']) {
            fclose($socket);
            return ['success' => false, 'error' => 'SMTP Username rejected by Hostinger: ' . $res['error']];
        }

        // Send base64 Password
        $res = $sendCommand(base64_encode($pass), '235');
        if (!$res['success']) {
            fclose($socket);
            return ['success' => false, 'error' => 'SMTP Authentication failed. Check your Hostinger email password in api/config.php.'];
        }

        // 5. MAIL FROM
        $res = $sendCommand("MAIL FROM:<$fromEmail>", '250');
        if (!$res['success']) {
            fclose($socket);
            return $res;
        }

        // 6. RCPT TO
        $res = $sendCommand("RCPT TO:<$toEmail>", '250');
        if (!$res['success']) {
            fclose($socket);
            return ['success' => false, 'error' => "Hostinger rejected recipient email address ($toEmail): " . $res['error']];
        }

        // 7. DATA
        $res = $sendCommand("DATA", '354');
        if (!$res['success']) {
            fclose($socket);
            return $res;
        }

        // 8. Build RFC Anti-Spam Headers & Multipart/Alternative MIME Body
        $fromDomain = substr(strrchr($fromEmail, "@"), 1) ?: 'rademics.ai';
        $messageId = "<" . bin2hex(random_bytes(16)) . "@" . $fromDomain . ">";
        $date = date(DATE_RFC2822);
        $boundary = "----=_Part_" . bin2hex(random_bytes(8));

        // Plain text fallback (essential for high deliverability)
        $textBody = "Hello " . ($toName ?: 'Student') . ",\n\n"
                  . "Your verification code for Project AI (Rademics) is: " . $code . "\n\n"
                  . "Please enter this 6-digit code on the registration page to activate your account.\n"
                  . "This code will expire in 15 minutes.\n\n"
                  . "If you did not request this verification code, you can safely disregard this email.\n\n"
                  . "Thanks,\n"
                  . "Rademics Project AI Team\n"
                  . "https://project.rademics.ai\n";

        // Clean ASCII headers
        $fromHdr = preg_match('/[^\x20-\x7E]/', $fromName) 
            ? "From: =?UTF-8?B?" . base64_encode($fromName) . "?= <$fromEmail>" 
            : "From: \"$fromName\" <$fromEmail>";

        $subjHdr = preg_match('/[^\x20-\x7E]/', $subject) 
            ? "Subject: =?UTF-8?B?" . base64_encode($subject) . "?=" 
            : "Subject: $subject";

        $headers = [];
        $headers[] = $fromHdr;
        $headers[] = "Reply-To: <$fromEmail>";
        $headers[] = "Return-Path: <$fromEmail>";
        $headers[] = "To: <$toEmail>";
        $headers[] = $subjHdr;
        $headers[] = "Date: $date";
        $headers[] = "Message-ID: $messageId";
        $headers[] = "Auto-Submitted: auto-generated";
        $headers[] = "MIME-Version: 1.0";
        $headers[] = "Content-Type: multipart/alternative; boundary=\"$boundary\"";

        // Construct Multipart Body: Text/Plain part first, then Text/HTML
        $bodyParts = [];
        
        // 1. Text/Plain part
        $bodyParts[] = "--$boundary";
        $bodyParts[] = "Content-Type: text/plain; charset=UTF-8";
        $bodyParts[] = "Content-Transfer-Encoding: 8bit";
        $bodyParts[] = "";
        $bodyParts[] = $textBody;
        
        // 2. Text/HTML part
        $bodyParts[] = "--$boundary";
        $bodyParts[] = "Content-Type: text/html; charset=UTF-8";
        $bodyParts[] = "Content-Transfer-Encoding: 8bit";
        $bodyParts[] = "";
        $bodyParts[] = $htmlBody;
        
        $bodyParts[] = "--$boundary--";

        $fullData = implode("\r\n", $headers) . "\r\n\r\n" . implode("\r\n", $bodyParts) . "\r\n.\r\n";
        fwrite($socket, $fullData);

        $dataResp = $readResponse();
        if (substr($dataResp, 0, 3) != '250') {
            fclose($socket);
            return ['success' => false, 'error' => "Message data rejected by Hostinger: $dataResp"];
        }

        // 9. QUIT
        fwrite($socket, "QUIT\r\n");
        fclose($socket);

        return ['success' => true];
    }

    private static function buildEmailTemplate(string $name, string $code): string {
        $safeName = htmlspecialchars($name ?: 'Researcher');
        $logoUrl = 'https://project.rademics.ai/logo.png';
        $year = date('Y');

        return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Project AI Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#f7f4ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f1b16;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f7f4ee;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:540px;background-color:#fdfbf7;border:1px solid #e5dfd3;border-radius:12px;overflow:hidden;">
          <!-- Branded Header with Project AI Logo -->
          <tr>
            <td style="background-color:#0d0f15;padding:22px 28px;border-bottom:3px solid #d99b43;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px;">
                    <img src="{$logoUrl}" alt="Project AI" width="38" height="38" style="display:block;width:38px;height:38px;border-radius:8px;border:0;outline:none;text-decoration:none;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:18px;font-weight:600;color:#eef0f5;letter-spacing:-0.02em;line-height:1.2;">Project AI</div>
                    <div style="font-size:12px;color:#d99b43;line-height:1.3;margin-top:2px;">Rademics Research Workbench</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:28px 28px 24px;">
              <div style="font-size:16px;font-weight:600;color:#1f1b16;margin-bottom:10px;">Hello {$safeName},</div>
              <p style="font-size:14px;line-height:1.6;color:#5e554a;margin:0 0 22px;">
                Use the verification code below to verify your email address and activate your Project AI account.
              </p>

              <!-- OTP Code Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
                <tr>
                  <td align="center" style="background-color:#f3eee5;border:1px solid #dfd5c5;border-radius:10px;padding:18px 16px;">
                    <div style="font-size:11px;font-weight:600;color:#9a5d0f;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:6px;">
                      Verification Code
                    </div>
                    <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,Courier,monospace;font-size:32px;font-weight:600;letter-spacing:8px;color:#1f1b16;line-height:1.2;">
                      {$code}
                    </div>
                  </td>
                </tr>
              </table>

              <p style="font-size:13px;line-height:1.55;color:#7b7266;margin:0;">
                This code expires in <strong style="color:#1f1b16;">15 minutes</strong>. If you did not request this email, you can safely ignore it.
              </p>
            </td>
          </tr>

          <!-- Professional Footer -->
          <tr>
            <td style="padding:16px 28px;background-color:#f0ebe1;border-top:1px solid #e5dfd3;font-size:12px;color:#7b7266;line-height:1.55;">
              <strong style="color:#1f1b16;">Rademics Project AI</strong> &middot; <a href="https://project.rademics.ai" style="color:#9a5d0f;text-decoration:none;font-weight:500;">project.rademics.ai</a><br>
              Sent from info@rademics.ai &middot; &copy; {$year} Rademics Research AI
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
    }
}
?>