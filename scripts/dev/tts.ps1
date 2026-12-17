# Speaks each line of a JSON list ([{ "text": "...", "out": "C:/.../x.wav" }]) into a WAV file with a
# Windows voice (no internet needed). Used by demo-video.mjs for the narration.
#   powershell -NoProfile -File scripts/dev/tts.ps1 -Lines lines.json [-Voice Hazel] [-Rate 1.0]
param([Parameter(Mandatory)] [string] $Lines, [string] $Voice = "Hazel", [double] $Rate = 1.0)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Op($op, [type] $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$pick = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -like "*$Voice*" } | Select-Object -First 1
if (-not $pick) { throw "No Windows voice named $Voice. Installed: $(([Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices).DisplayName -join ', ')" }
$synth.Voice = $pick
$synth.Options.SpeakingRate = $Rate
$items = @(Get-Content -Raw -Encoding UTF8 $Lines | ConvertFrom-Json | ForEach-Object { $_ })
foreach ($line in $items) {
  $stream = Wait-Op ($synth.SynthesizeTextToStreamAsync($line.text)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $null = Wait-Op ($reader.LoadAsync([uint32] $stream.Size)) ([uint32])
  $bytes = New-Object byte[] $stream.Size
  $reader.ReadBytes($bytes)
  [System.IO.File]::WriteAllBytes($line.out, $bytes)
}
"Spoke $($items.Count) lines with $($pick.DisplayName)"
