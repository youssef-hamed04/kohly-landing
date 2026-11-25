# Adds a dashboard user, or changes their password, using PowerShell's hidden
# password input. Run from this folder:
#   powershell -ExecutionPolicy Bypass -File add-user.ps1 you@example.com
param([Parameter(Mandatory = $true)][string]$Email)

function Read-Password([string]$Prompt) {
  $secure = Read-Host -AsSecureString $Prompt
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

# Result for the person helping you: never contains the password.
$statusFile = Join-Path $PSScriptRoot '.add-user-status.txt'
function Write-Status([string]$Text) { Set-Content -Path $statusFile -Value "$(Get-Date -Format s) $Text" -Encoding UTF8 }

Write-Host ''
Write-Host "Adding $Email to the Orbita dashboard." -ForegroundColor Cyan
Write-Host 'The password stays hidden while you type (you will see * or nothing).'
Write-Host ''

while ($true) {
  $first = Read-Password 'New password (12 characters or more)'
  if ($first.Length -lt 12) {
    Write-Host "Too short: $($first.Length) characters. Use at least 12. Try again." -ForegroundColor Yellow
    Write-Status "too short ($($first.Length) characters), asked again"
    continue
  }
  $second = Read-Password 'Type the same password again'
  if ($first -ne $second) {
    Write-Host 'The two passwords are different. Try again.' -ForegroundColor Yellow
    Write-Status 'passwords did not match, asked again'
    continue
  }
  break
}

Write-Host 'Saving to Cloudflare...'
$env:ORBITA_NEW_PASSWORD = $first
try { node "$PSScriptRoot\users.mjs" add $Email; $code = $LASTEXITCODE }
finally { Remove-Item Env:ORBITA_NEW_PASSWORD -ErrorAction SilentlyContinue }

if ($code -eq 0) {
  Write-Host ''
  Write-Host "Done. $Email can sign in now. You can close this window." -ForegroundColor Green
  Write-Status "done: $Email added"
} else {
  Write-Host ''
  Write-Host 'Saving failed. The lines above say why.' -ForegroundColor Red
  Write-Status "failed: users.mjs exit code $code"
}
