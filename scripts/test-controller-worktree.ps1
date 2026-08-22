$ErrorActionPreference = "Stop"
$pilot = "C:\Elumi360-Automation\pilot.ps1"
$root = Join-Path ([System.IO.Path]::GetTempPath()) ("elumi-controller-" + [Guid]::NewGuid().ToString("N"))
$control = Join-Path $root "control.json"
$repo = Join-Path $root "repo"

try {
  New-Item -ItemType Directory -Path $repo -Force | Out-Null
  git -C $repo init --quiet
  Set-Content -LiteralPath (Join-Path $repo "README.md") -Value "baseline" -NoNewline
  git -C $repo add README.md
  git -C $repo -c user.name="Elumi test" -c user.email="test@example.invalid" commit --quiet -m baseline
  @"
{
  "schema_version": 1,
  "pilot_start": 27,
  "pilot_end": 31,
  "current_task": 27,
  "last_closed_task": 26,
  "phase": "PLAN",
  "review_cycle": 0,
  "max_review_cycles": 3,
  "review_verdict": null,
  "halt_reason": null
}
"@ | Set-Content -LiteralPath $control -NoNewline

  Set-Content -LiteralPath (Join-Path $repo "preexisting.txt") -Value "unsafe" -NoNewline
  $preexistingRejected = $false
  try {
    & $pilot begin-development -Task 27 -ControlPath $control -RepositoryRoot $repo
  } catch {
    $preexistingRejected = $_.Exception.Message -match "Unexpected worktree changes"
  }
  if (-not $preexistingRejected) {
    throw "Controller accepted an unrelated pre-development worktree path."
  }
  Remove-Item -LiteralPath (Join-Path $repo "preexisting.txt") -Force
  & $pilot begin-development -Task 27 -ControlPath $control -RepositoryRoot $repo
  Set-Content -LiteralPath (Join-Path $repo "current-task.txt") -Value "current task" -NoNewline
  & $pilot register-current-task-paths -Task 27 -ControlPath $control -RepositoryRoot $repo
  & $pilot worktree-check -Task 27 -ControlPath $control -RepositoryRoot $repo
  Set-Content -LiteralPath (Join-Path $repo "unexpected.txt") -Value "unexpected" -NoNewline
  $unexpectedRejected = $false
  try {
    & $pilot worktree-check -Task 27 -ControlPath $control -RepositoryRoot $repo
  } catch {
    $unexpectedRejected = $_.Exception.Message -match "Unexpected worktree changes"
  }
  if (-not $unexpectedRejected) {
    throw "Controller accepted a genuinely unrelated new worktree path."
  }
  Write-Output "Controller worktree regression passed."
} finally {
  if (Test-Path -LiteralPath $root) {
    Remove-Item -LiteralPath $root -Recurse -Force
  }
}
