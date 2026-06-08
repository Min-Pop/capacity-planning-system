param(
    [string]$WorkerName = 'Kimi',
    [switch]$PrintTest,
    [string]$Prompt = 'Reply with OK only'
)

function Get-KimiApiKey {
    if ($env:KIMI_CODE_API_KEY) {
        return $env:KIMI_CODE_API_KEY;
    }

    $keytarPath = Join-Path $env:APPDATA 'npm\node_modules\kimi-code\node_modules\keytar';
    if (Test-Path $keytarPath) {
        try {
            $storedKey = node -e "const keytar=require(process.argv[1]); keytar.getPassword('kimi-code','groq-api-key').then(k=>process.stdout.write(k||''));" "$keytarPath";
            if ($storedKey) {
                return $storedKey.Trim();
            }
        } catch {
        }
    }

    $secureKey = Read-Host 'Enter your Kimi Code API key' -AsSecureString;
    if (-not $secureKey) {
        return $null;
    }

    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey);
    try {
        return [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr);
    } finally {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr);
    }
}

$claudeCommand = Get-Command 'claude' -ErrorAction SilentlyContinue;
if (-not $claudeCommand) {
    $globalClaudePath = Join-Path $env:APPDATA 'npm\claude.cmd';
    if (Test-Path $globalClaudePath) {
        $claudeCommand = $globalClaudePath;
    }
}

if (-not $claudeCommand) {
    Write-Error 'Claude Code is not installed or is not available in PATH.';
    exit 1;
}

$apiKey = Get-KimiApiKey;
if (-not $apiKey) {
    Write-Error 'Kimi Code API key is required.';
    exit 1;
}

$env:ENABLE_TOOL_SEARCH = 'false';
$env:ANTHROPIC_BASE_URL = 'https://api.kimi.com/coding/';
$env:ANTHROPIC_API_KEY = $apiKey;

Write-Host ('[' + $WorkerName + '] Kimi Code environment is ready.');
Write-Host ('[' + $WorkerName + '] Provider: official Kimi Code subscription');
Write-Host ('[' + $WorkerName + '] Base URL: https://api.kimi.com/coding/');

# Force a fresh session ID each run to avoid stale turn state in IDE/plugin bridges.
$sessionId = [System.Guid]::NewGuid().ToString();

if ($PrintTest) {
    Write-Host ('[' + $WorkerName + '] Running test prompt...');
    & $claudeCommand --bare --dangerously-skip-permissions --permission-mode bypassPermissions --session-id $sessionId -n $WorkerName -p $Prompt;
    exit $LASTEXITCODE;
}

Write-Host ('[' + $WorkerName + '] Interactive session starting in bare mode...');
& $claudeCommand --bare --dangerously-skip-permissions --permission-mode bypassPermissions --session-id $sessionId -n $WorkerName;
exit $LASTEXITCODE;
