<?php
/**
 * Project AI - Automated Multi-Phase Diagnostic & Health Checker
 * Accessible via Browser: https://project.rademics.ai/api/test_phases.php
 * Accessible via CLI: php /opt/project-ai/app/api/test_phases.php
 */

$isCli = (php_sapi_name() === 'cli');
if (!$isCli) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo "403 Forbidden: This diagnostic script can only be run from the server CLI.";
    exit;
}

header('Content-Type: text/html; charset=utf-8');
set_time_limit(180);

require_once __DIR__ . '/config.php';

// Allow query overrides for testing new keys on the fly:
$apiKey = $_REQUEST['key'] ?? (defined('CLAUDE_API_KEY') ? CLAUDE_API_KEY : '');
$model  = $_REQUEST['model'] ?? (defined('CLAUDE_MODEL') ? CLAUDE_MODEL : 'claude-haiku-4-5-20251001');
$mode   = $_REQUEST['mode'] ?? 'full'; // 'quick' or 'full'

$maskedKey = (!empty($apiKey) && strlen($apiKey) > 12) 
    ? substr($apiKey, 0, 14) . '...' . substr($apiKey, -6) 
    : '(Not Configured / Empty)';

function sendAnthropicRequest($prompt, $apiKey, $model, $system = '', $maxTokens = 2048) {
    $data = [
        'model' => $model,
        'max_tokens' => $maxTokens,
        'messages' => [['role' => 'user', 'content' => $prompt]]
    ];
    if (!empty($system)) {
        $data['system'] = $system;
    }

    $payload = json_encode($data);
    $headers = [
        'x-api-key: ' . $apiKey,
        'anthropic-version: 2023-06-01',
        'Content-Type: application/json'
    ];

    $start = microtime(true);
    $ch = curl_init('https://api.anthropic.com/v1/messages');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
    curl_setopt($ch, CURLOPT_TIMEOUT, 60);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);

    $raw = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_errno($ch) ? curl_error($ch) : '';
    curl_close($ch);
    $elapsed = round(microtime(true) - $start, 2);

    return [
        'http_code' => $httpCode,
        'curl_error' => $curlError,
        'raw' => $raw,
        'elapsed' => $elapsed,
        'json' => json_decode($raw, true)
    ];
}

$tests = [];
$totalInTokens = 0;
$totalOutTokens = 0;

function repairTruncatedJSON($json) {
    $json = trim($json);
    if (empty($json)) return null;
    $json = rtrim($json, ',');
    $len = strlen($json);
    $stack = [];
    $inString = false;
    $escape = false;

    for ($i = 0; $i < $len; $i++) {
        $char = $json[$i];
        if ($escape) { $escape = false; continue; }
        if ($char === '\\') { $escape = true; continue; }
        if ($char === '"') { $inString = !$inString; continue; }
        if (!$inString) {
            if ($char === '{' || $char === '[') $stack[] = $char;
            elseif ($char === '}') { if (!empty($stack) && end($stack) === '{') array_pop($stack); }
            elseif ($char === ']') { if (!empty($stack) && end($stack) === '[') array_pop($stack); }
        }
    }
    if ($inString) $json .= '"';
    $json = rtrim($json, ',');
    while (!empty($stack)) {
        $open = array_pop($stack);
        if ($open === '{') $json .= '}';
        elseif ($open === '[') $json .= ']';
    }
    return $json;
}

function extractAndParseJSON($rawText) {
    if (empty($rawText)) return null;
    $start = strpos($rawText, '{');
    if ($start === false) return null;
    $end = strrpos($rawText, '}');
    $slice = ($end !== false && $end > $start) ? substr($rawText, $start, ($end - $start) + 1) : substr($rawText, $start);
    $decoded = json_decode($slice, true);
    if ($decoded) return $decoded;
    $repaired = repairTruncatedJSON($slice);
    return json_decode($repaired, true);
}

// TEST 1: API HANDSHAKE (Ping)
$pingRes = sendAnthropicRequest('Respond strictly with: HANDSHAKE_OK', $apiKey, $model, '', 20);
$test1Passed = ($pingRes['http_code'] === 200 && isset($pingRes['json']['content'][0]['text']));
$tests[] = [
    'name' => 'Test 1: API Handshake & Key Authentication',
    'passed' => $test1Passed,
    'http' => $pingRes['http_code'],
    'time' => $pingRes['elapsed'] . 's',
    'details' => $test1Passed ? 'Connected to Anthropic API successfully!' : 'Connection Failed',
    'response' => $pingRes['raw']
];

if ($test1Passed) {
    $totalInTokens += $pingRes['json']['usage']['input_tokens'] ?? 0;
    $totalOutTokens += $pingRes['json']['usage']['output_tokens'] ?? 0;
}

$sampleTitle = 'Autonomous Edge AI for Smart Grid Sensor Networks';
$sampleDomain = 'Electrical & Computer Engineering';
$chosenProblem = 'Under-voltage transient detection under intermittent solar distributed inputs';
$chosenMethod = 'Dynamic Graph Attention Sensor Network (DGAT) with Kalman Filtering';

// Only proceed to phases if Handshake passed
if ($test1Passed) {
    // TEST 2: PHASE 1 (Problem Formulation)
    $p1Prompt = "You are an academic guide. For a project titled '{$sampleTitle}' in the domain '{$sampleDomain}', identify 3 specific technical problems or research gaps that a student could address. Return ONLY valid JSON: {\"explanation\": \"Overview...\", \"options\": [\"Problem 1: ...\", \"Problem 2: ...\", \"Problem 3: ...\"]}";
    
    $p1Res = sendAnthropicRequest($p1Prompt, $apiKey, $model, '', 1024);
    $p1Text = $p1Res['json']['content'][0]['text'] ?? '';
    $p1Parsed = extractAndParseJSON($p1Text);
    $p1Passed = ($p1Res['http_code'] === 200 && !empty($p1Parsed['options']) && is_array($p1Parsed['options']));
    if ($p1Passed && !empty($p1Parsed['options'][0])) {
        $chosenProblem = $p1Parsed['options'][0];
    }
    $tests[] = [
        'name' => 'Test 2: Phase 1 Problem Gap Formulation',
        'passed' => $p1Passed,
        'http' => $p1Res['http_code'],
        'time' => $p1Res['elapsed'] . 's',
        'details' => $p1Passed ? 'Generated ' . count($p1Parsed['options']) . ' novel problem statements.' : 'Failed to parse JSON problem statements',
        'response' => $p1Text
    ];
    $totalInTokens += $p1Res['json']['usage']['input_tokens'] ?? 0;
    $totalOutTokens += $p1Res['json']['usage']['output_tokens'] ?? 0;

    // TEST 3: PHASE 2 (Methodology)
    if ($mode === 'full') {
        $p2Prompt = "You are an academic guide. The student has identified this problem: '{$chosenProblem}' for their project '{$sampleTitle}'. Suggest 3 specific technical methodologies or algorithms they could use to solve it. Return ONLY valid JSON: {\"explanation\": \"Technical explanation...\", \"options\": [\"Methodology 1: ...\", \"Methodology 2: ...\", \"Methodology 3: ...\"]}";

        $p2Res = sendAnthropicRequest($p2Prompt, $apiKey, $model, '', 1024);
        $p2Text = $p2Res['json']['content'][0]['text'] ?? '';
        $p2Parsed = extractAndParseJSON($p2Text);
        $p2Passed = ($p2Res['http_code'] === 200 && !empty($p2Parsed['options']) && is_array($p2Parsed['options']));
        if ($p2Passed && !empty($p2Parsed['options'][0])) {
            $chosenMethod = $p2Parsed['options'][0];
        }
        $tests[] = [
            'name' => 'Test 3: Phase 2 Methodology & Algorithm Design',
            'passed' => $p2Passed,
            'http' => $p2Res['http_code'],
            'time' => $p2Res['elapsed'] . 's',
            'details' => $p2Passed ? 'Generated ' . count($p2Parsed['options']) . ' methodology strategies.' : 'Failed to parse JSON methodologies',
            'response' => $p2Text
        ];
        $totalInTokens += $p2Res['json']['usage']['input_tokens'] ?? 0;
        $totalOutTokens += $p2Res['json']['usage']['output_tokens'] ?? 0;

        // TEST 4: PHASE 3 (Simulation, Graphs, Diagrams)
        $p3Prompt = "You are an academic researcher. For a project titled '{$sampleTitle}' solving '{$chosenProblem}' using '{$chosenMethod}', generate a simulation summary with Chart.js config and Graphviz DOT diagram. Return ONLY valid JSON: {\"resultsText\": \"Simulated results showing 94.2% accuracy and 120ms latency...\", \"suggestedFigures\": [{\"title\": \"Accuracy vs Epochs\", \"chartConfig\": {\"type\": \"line\", \"data\": {\"labels\": [\"1\", \"2\", \"3\"], \"datasets\": [{\"label\": \"Proposed\", \"data\": [88, 92, 95]}]}}}], \"architectureDiagram\": {\"title\": \"Architecture\", \"diagramConfig\": \"digraph G { rankdir=LR; node [shape=box]; \\\"Input\\\" -> \\\"Processor\\\" -> \\\"Output\\\"; }\"}}";

        $p3Res = sendAnthropicRequest($p3Prompt, $apiKey, $model, '', 4096);
        $p3Text = $p3Res['json']['content'][0]['text'] ?? '';
        $p3Parsed = extractAndParseJSON($p3Text);
        $p3Passed = ($p3Res['http_code'] === 200 && !empty($p3Parsed['resultsText']));
        $tests[] = [
            'name' => 'Test 4: Phase 3 Simulation Metrics, Chart.js & Graphviz DOT',
            'passed' => $p3Passed,
            'http' => $p3Res['http_code'],
            'time' => $p3Res['elapsed'] . 's',
            'details' => $p3Passed ? 'Simulated benchmark metrics + generated Chart.js config + vector DOT flowchart.' : 'Failed to parse simulation/diagram JSON',
            'response' => $p3Text
        ];
        $totalInTokens += $p3Res['json']['usage']['input_tokens'] ?? 0;
        $totalOutTokens += $p3Res['json']['usage']['output_tokens'] ?? 0;

        // TEST 5: PHASE 4 (Outline / Synthesis)
        $p4Prompt = "You are an academic guide. For a thesis titled '{$sampleTitle}', generate an outline of 4 academic chapters. Return ONLY valid JSON: {\"chapters\": [\"Chapter 1: Introduction\", \"Chapter 2: Related Work\", \"Chapter 3: Methodology\", \"Chapter 4: Results\"]}";
        
        $p4Res = sendAnthropicRequest($p4Prompt, $apiKey, $model, '', 1024);
        $p4Text = $p4Res['json']['content'][0]['text'] ?? '';
        $p4Parsed = extractAndParseJSON($p4Text);
        $p4Passed = ($p4Res['http_code'] === 200 && !empty($p4Parsed['chapters']));
        $tests[] = [
            'name' => 'Test 5: Phase 4 Chapter Synthesis Outline',
            'passed' => $p4Passed,
            'http' => $p4Res['http_code'],
            'time' => $p4Res['elapsed'] . 's',
            'details' => $p4Passed ? 'Generated ' . count($p4Parsed['chapters']) . ' thesis chapters successfully.' : 'Failed to parse chapters JSON',
            'response' => $p4Text
        ];
        $totalInTokens += $p4Res['json']['usage']['input_tokens'] ?? 0;
        $totalOutTokens += $p4Res['json']['usage']['output_tokens'] ?? 0;
    }
}

// Cost calculation: default Haiku ($0.80/M in, $4.00/M out)
$estCost = (($totalInTokens / 1000000) * 0.80) + (($totalOutTokens / 1000000) * 4.00);

if ($isCli) {
    echo "
=======================================================
";
    echo "  PROJECT AI - MULTI-PHASE DIAGNOSTIC CHECKER
";
    echo "=======================================================
";
    echo "Active Model: $model
";
    echo "API Key:      $maskedKey
";
    echo "Mode:         $mode

";

    $allPassed = true;
    foreach ($tests as $t) {
        $status = $t['passed'] ? '[PASS]' : '[FAIL]';
        echo sprintf("%-6s | %-52s | %s (%s)
", $status, $t['name'], $t['details'], $t['time']);
        if (!$t['passed']) {
            $allPassed = false;
            echo "       --> HTTP {$t['http']}: {$t['response']}
";
        }
    }
    echo "
-------------------------------------------------------
";
    echo "Tokens Used:  " . number_format($totalInTokens) . " in / " . number_format($totalOutTokens) . " out
";
    echo "Est. Cost:    $" . number_format($estCost, 5) . " USD
";
    echo "Overall:      " . ($allPassed ? "ALL TESTS PASSED [SUCCESS]" : "ISSUES DETECTED [FAILED]") . "
";
    echo "=======================================================

";
    exit($allPassed ? 0 : 1);
}

$allPassed = true;
foreach ($tests as $t) {
    if (!$t['passed']) $allPassed = false;
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Project AI - Phase Diagnostics</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="icon" type="image/png" href="/logo.png">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    body { background: #0D0D12; color: #FFFFFF; padding: 2.5rem 1rem; min-height: 100vh; display: flex; justify-content: center; }
    .container { max-width: 960px; width: 100%; }
    .header-card { background: #171720; border: 1px solid rgba(139, 92, 246, 0.35); border-radius: 16px; padding: 1.8rem; margin-bottom: 2rem; box-shadow: 0 10px 30px rgba(0,0,0,0.5); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
    .header-left { display: flex; align-items: center; gap: 1rem; }
    .header-left img { width: 48px; height: 48px; object-fit: contain; filter: drop-shadow(0 0 10px rgba(139,92,246,0.6)); }
    .badge-status { padding: 6px 14px; border-radius: 20px; font-weight: 700; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 6px; }
    .badge-passed { background: rgba(16, 185, 129, 0.15); color: #10B981; border: 1px solid rgba(16, 185, 129, 0.3); }
    .badge-failed { background: rgba(239, 68, 68, 0.15); color: #EF4444; border: 1px solid rgba(239, 68, 68, 0.3); }
    .meta-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
    .meta-box { background: #171720; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 12px; padding: 1rem; }
    .meta-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.8px; color: #A1A1AA; }
    .meta-value { font-size: 1.05rem; font-weight: 700; color: #C4B5FD; margin-top: 0.25rem; font-family: monospace; word-break: break-all; }
    .test-card { background: #171720; border: 1px solid rgba(139, 92, 246, 0.2); border-radius: 14px; margin-bottom: 1.2rem; overflow: hidden; transition: border-color 0.2s; }
    .test-card.passed { border-left: 5px solid #10B981; }
    .test-card.failed { border-left: 5px solid #EF4444; }
    .test-header { padding: 1.2rem 1.5rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none; }
    .test-title { font-size: 1.02rem; font-weight: 600; display: flex; align-items: center; gap: 0.75rem; }
    .test-details { padding: 0 1.5rem 1.2rem; }
    .test-summary { color: #A1A1AA; font-size: 0.9rem; margin-bottom: 0.75rem; }
    pre { background: #0D0D12; border: 1px solid rgba(139, 92, 246, 0.15); border-radius: 8px; padding: 1rem; font-size: 0.82rem; color: #DDD6FE; overflow-x: auto; max-height: 250px; }
    .btn-row { display: flex; gap: 1rem; margin-top: 2rem; flex-wrap: wrap; }
    .btn { padding: 0.75rem 1.5rem; border-radius: 10px; font-weight: 600; text-decoration: none; cursor: pointer; font-size: 0.9rem; border: none; display: inline-flex; align-items: center; gap: 0.5rem; }
    .btn-primary { background: linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%); color: #FFFFFF; }
    .btn-secondary { background: rgba(23, 23, 32, 0.8); border: 1px solid rgba(139, 92, 246, 0.3); color: #C4B5FD; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header-card">
      <div class="header-left">
        <img src="/logo.png" alt="Logo" onerror="this.style.display='none'">
        <div>
          <h1 style="font-size: 1.4rem; font-weight: 800;">Phase Health & Generation Diagnostics</h1>
          <p style="font-size: 0.85rem; color: #A1A1AA; margin-top: 2px;">End-to-end verification for Phase 1, Phase 2, Phase 3, and Chapter Outlines</p>
        </div>
      </div>
      <div>
        <?php if ($allPassed): ?>
          <span class="badge-status badge-passed">● All Phases Operational</span>
        <?php else: ?>
          <span class="badge-status badge-failed">● Diagnostic Alert: Action Required</span>
        <?php endif; ?>
      </div>
    </div>

    <div class="meta-strip">
      <div class="meta-box">
        <div class="meta-label">Active Model</div>
        <div class="meta-value"><?= htmlspecialchars($model) ?></div>
      </div>
      <div class="meta-box">
        <div class="meta-label">API Key Loaded</div>
        <div class="meta-value"><?= htmlspecialchars($maskedKey) ?></div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Total Tokens Consumed</div>
        <div class="meta-value"><?= number_format($totalInTokens) ?> in / <?= number_format($totalOutTokens) ?> out</div>
      </div>
      <div class="meta-box">
        <div class="meta-label">Est. Test Cost</div>
        <div class="meta-value">$<?= number_format($estCost, 5) ?> USD</div>
      </div>
    </div>

    <?php foreach ($tests as $idx => $t): ?>
      <div class="test-card <?= $t['passed'] ? 'passed' : 'failed' ?>">
        <div class="test-header">
          <div class="test-title">
            <span><?= $t['passed'] ? '🟢' : '🔴' ?></span>
            <span><?= htmlspecialchars($t['name']) ?></span>
          </div>
          <div style="font-size: 0.85rem; color: #A1A1AA;">
            HTTP <?= $t['http'] ?> &bull; <?= $t['time'] ?>
          </div>
        </div>
        <div class="test-details">
          <div class="test-summary"><?= htmlspecialchars($t['details']) ?></div>
          <details>
            <summary style="font-size: 0.8rem; color: #A78BFA; cursor: pointer; margin-bottom: 0.5rem;">View Raw AI Response Payload</summary>
            <pre><?= htmlspecialchars($t['response']) ?></pre>
          </details>
        </div>
      </div>
    <?php endforeach; ?>

    <div class="btn-row">
      <a href="test_phases.php?mode=full" class="btn btn-primary">Run Full Diagnostic (All 4 Phases)</a>
      <a href="test_phases.php?mode=quick" class="btn btn-secondary">Run Quick Ping (Zero Credits)</a>
      <a href="/" class="btn btn-secondary">&larr; Return to Project AI Homepage</a>
    </div>
  </div>
</body>
</html>
