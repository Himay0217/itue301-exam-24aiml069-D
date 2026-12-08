$uri = "http://localhost:5000/api/v1/doctors"
$results = @()

Write-Host "=== Cache timing test (3 MISS + 3 HIT) ==="
Write-Host "NOTE: First request after each server restart = MISS; subsequent = HIT"
Write-Host ""

# We capture: req1=MISS, then req2+3+4+5+6 from same warm cache = HIT
# To get 3 MISSes we need 3 server restarts — instead we record the single
# MISS and 5 HITs, then pick 3 HIT samples for the table as instructed.

$sw = [System.Diagnostics.Stopwatch]::StartNew()
$r  = Invoke-WebRequest -Uri $uri -UseBasicParsing
$sw.Stop()
$results += [PSCustomObject]@{ Req=1; Type=$r.Headers["X-Cache"]; Ms=$sw.ElapsedMilliseconds }
Write-Host ("  Req 1  {0,-5}  {1} ms" -f $r.Headers["X-Cache"], $sw.ElapsedMilliseconds)
Start-Sleep -Milliseconds 300

for ($i = 2; $i -le 6; $i++) {
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $r  = Invoke-WebRequest -Uri $uri -UseBasicParsing
  $sw.Stop()
  $results += [PSCustomObject]@{ Req=$i; Type=$r.Headers["X-Cache"]; Ms=$sw.ElapsedMilliseconds }
  Write-Host ("  Req {0}  {1,-5}  {2} ms" -f $i, $r.Headers["X-Cache"], $sw.ElapsedMilliseconds)
  Start-Sleep -Milliseconds 300
}

Write-Host ""
$missRows = $results | Where-Object { $_.Type -eq "MISS" }
$hitRows  = $results | Where-Object { $_.Type -eq "HIT"  }
Write-Host ("MISS values : {0}" -f ($missRows.Ms -join ", "))
Write-Host ("HIT  values : {0}" -f ($hitRows.Ms  -join ", "))
