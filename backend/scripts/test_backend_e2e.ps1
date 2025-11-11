$ErrorActionPreference = 'Stop'

$baseUrl = 'http://localhost:5002'
$ts = Get-Date -Format 'yyyyMMddHHmmss'
$name = "chatbot_tester_$ts"
$email = "$name@example.com"
$password = 'Test1234!'

Write-Host "Registering test user $name..."
try {
    $regBody = @{ name = $name; email = $email; password = $password } | ConvertTo-Json
    $reg = Invoke-RestMethod -Method Post -Uri ($baseUrl + '/api/auth/register') -Body $regBody -ContentType 'application/json'
    Write-Host ("Register success. User: " + $reg.user.name)
} catch {
    Write-Host ("Register failed or user exists: " + $_.Exception.Message)
}

Write-Host "Logging in..."
$loginBody = @{ name = $name; password = $password } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri ($baseUrl + '/api/auth/login') -Body $loginBody -ContentType 'application/json'
$token = $login.token
Write-Host ("Login success. Token acquired.")

$headers = @{ 'x-auth-token' = $token }

Write-Host "Fetching available AI models..."
$models = Invoke-RestMethod -Method Get -Uri ($baseUrl + '/api/chatbot/models') -Headers $headers
Write-Host ("Models response: " + ($models | ConvertTo-Json -Depth 5))

Write-Host "Calling TTS synthesize..."
$ttsBody = @{ 
    text = 'Hello from FitBot. This is a test of Text to Speech.'; 
    voice = @{ languageCode = 'en-US'; name = 'en-US-Neural2-F'; ssmlGender = 'FEMALE' }; 
    audioConfig = @{ audioEncoding = 'MP3' } 
} | ConvertTo-Json -Depth 5

$tts = Invoke-RestMethod -Method Post -Uri ($baseUrl + '/api/tts/synthesize') -Headers $headers -Body $ttsBody -ContentType 'application/json'

if ($tts.audioContent) {
    $bytes = [Convert]::FromBase64String($tts.audioContent)
$outPath = Join-Path $PSScriptRoot 'tts_test.mp3'
    [IO.File]::WriteAllBytes($outPath, $bytes)
    Write-Host ("TTS success. Saved to " + $outPath)
} else {
    Write-Host ("TTS response without audioContent: " + ($tts | ConvertTo-Json -Depth 6))
}

Write-Host "Done."