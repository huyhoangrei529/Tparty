param(
  [ValidateSet('options','concurrency','human-policy')][string]$Mode='concurrency',
  [ValidateSet('chess','go','xiangqi')][string]$Game='chess',
  [ValidateSet('lite','full','b10','b15','b10bin','b15bin','wasm','native')][string]$Option='lite',
  [string]$OutputPath=(Join-Path $env:TEMP 'board-ai-resource-measurement')
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$script=switch($Mode){'concurrency'{'scripts/evaluate-board-concurrency.mjs'} 'human-policy'{'scripts/evaluate-board-go-human-policy.mjs'} default{'scripts/evaluate-board-engine-options.mjs'}}
$arguments=if($Mode -eq 'options'){@($script,$Game,$Option)}else{@($script)}
$stdout="$OutputPath.stdout.log"; $stderr="$OutputPath.stderr.log"
$child=Start-Process -FilePath 'node' -ArgumentList $arguments -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
$maximum=0L; $maxChildren=0; $samples=0; $cpuByProcess=@{}; $watch=[Diagnostics.Stopwatch]::StartNew()
try{
  while(!$child.HasExited -and $watch.Elapsed.TotalSeconds -lt 180){
    # Include every live descendant of the benchmark process. Native engines
    # live in child processes, while WebAssembly workers are counted in Node.
    $processes=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name
    $ids=[Collections.Generic.HashSet[int]]::new(); [void]$ids.Add([int]$child.Id)
    do{
      $count=$ids.Count
      foreach($p in $processes){if($ids.Contains([int]$p.ParentProcessId)){[void]$ids.Add([int]$p.ProcessId)}}
    }while($ids.Count -gt $count)
    $running=@(Get-Process -Id @($ids) -ErrorAction SilentlyContinue)
    $sum=($running|Measure-Object WorkingSet64 -Sum).Sum
    $maximum=[math]::Max($maximum,[long]$sum);$maxChildren=[math]::Max($maxChildren,$running.Count-1);$samples++
    foreach($p in $running){try{$key="$($p.Id):$($p.StartTime.Ticks)";$cpuByProcess[$key]=[math]::Max([double]$cpuByProcess[$key],[double]$p.CPU)}catch{}}
    Start-Sleep -Milliseconds 300
  }
  $child.Refresh()
  if(!$child.HasExited){Stop-Process -Id $child.Id -ErrorAction SilentlyContinue;throw 'Resource measurement exceeded 180 seconds'}
$result=[pscustomobject]@{mode=$Mode;game=if($Mode -eq 'human-policy'){'go'}elseif($Mode -eq 'options'){$Game}else{$null};option=if($Mode -eq 'human-policy'){'human-policy'}elseif($Mode -eq 'options'){$Option}else{$null};exitCode=$child.ExitCode;samples=$samples;peakWorkingSetMiB=[math]::Round($maximum/1MB,1);sampledCpuSeconds=[math]::Round(($cpuByProcess.Values|Measure-Object -Sum).Sum,2);maxChildProcesses=$maxChildren;elapsedMs=[math]::Round($watch.Elapsed.TotalMilliseconds);stdout=$stdout;stderr=$stderr}
  $result|ConvertTo-Json -Compress
  Get-Content -LiteralPath $stdout
  if($child.ExitCode -ne 0){throw 'Engine benchmark failed'}
}finally{$watch.Stop()}
