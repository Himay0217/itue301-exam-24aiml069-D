$BASE = "http://localhost:5000/api/v1"
$pass = 0; $fail = 0

function Req($method, $url, $body, $token) {
  try {
    $h = @{ "Content-Type" = "application/json" }
    if ($token) { $h["Authorization"] = "Bearer $token" }
    $p = @{ Uri=$url; Method=$method; Headers=$h; UseBasicParsing=$true; ErrorAction="Stop" }
    if ($body) { $p["Body"] = ($body | ConvertTo-Json -Compress) }
    $resp = Invoke-WebRequest @p
    return @{ code=[int]$resp.StatusCode; json=($resp.Content|ConvertFrom-Json) }
  } catch {
    $c=0; try{$c=[int]$_.Exception.Response.StatusCode.value__}catch{}
    $m=""
    try{ $m=($_.ErrorDetails.Message|ConvertFrom-Json).message }catch{}
    return @{ code=$c; json=$null; err=$m }
  }
}

function T($num, $lbl, $exp, $got) {
  if ($got -eq $exp) {
    Write-Host ("  {0,2}  PASS  {1}" -f $num, $lbl)
    $script:pass++
  } else {
    Write-Host ("  {0,2}  FAIL  {1}  expected={2}  got={3}" -f $num, $lbl, $exp, $got)
    $script:fail++
  }
}

Write-Host "=== Setup ==="
$pR = Req POST "$BASE/auth/login" @{email="patient@medislot.com";password="patient123"} $null
$dR = Req POST "$BASE/auth/login" @{email="doctor@medislot.com";password="doctor123"} $null
$PT = $pR.json.token
$DT = $dR.json.token
Write-Host "Patient token: $(if($PT){'OK'}else{'MISSING'})"
Write-Host "Doctor  token: $(if($DT){'OK'}else{'MISSING'})"

$dResp = Req GET "$BASE/doctors" $null $null
$allDoc = $dResp.json.doctors
$avDoc  = $allDoc | Where-Object { $_.isAvailable -eq $true  } | Select-Object -First 1
$unDoc  = $allDoc | Where-Object { $_.isAvailable -eq $false } | Select-Object -First 1
$tm = (Get-Date).AddDays(1).ToString("yyyy-MM-dd")
$yd = (Get-Date).AddDays(-1).ToString("yyyy-MM-dd")
Write-Host "Avail doctor : $($avDoc.name)  id=$($avDoc._id)"
Write-Host "Unavail doc  : $($unDoc.name)  id=$($unDoc._id)"
Write-Host ""

Write-Host "--- AUTH ---"
T  1 "register new user 201"           201 (Req POST "$BASE/auth/register" @{name="TestNew";email="testnew77@x.com";password="pass1234";phone="9000000077"} $null).code
T  2 "register duplicate 409"          409 (Req POST "$BASE/auth/register" @{name="TestNew";email="testnew77@x.com";password="pass1234"} $null).code
T  3 "register missing name 400"       400 (Req POST "$BASE/auth/register" @{email="xyz77@x.com";password="pass1234"} $null).code
T  4 "login patient 200"               200 $pR.code
T  5 "login doctor 200"                200 $dR.code
T  6 "login wrong password 401"        401 (Req POST "$BASE/auth/login" @{email="patient@medislot.com";password="wrong"} $null).code
Write-Host ""

Write-Host "--- DOCTORS ---"
T  7 "GET doctors public 200"          200 $dResp.code
T  8 "GET doctors cached HIT 200"      200 (Req GET "$BASE/doctors" $null $null).code
Write-Host ""

Write-Host "--- APPOINTMENTS: AUTH GUARDS ---"
T  9 "GET my no token 401"             401 (Req GET  "$BASE/appointments/my" $null $null).code
T 10 "GET my doctor role 403"          403 (Req GET  "$BASE/appointments/my" $null $DT).code
T 11 "POST appt doctor role 403"       403 (Req POST "$BASE/appointments" @{doctorId=$avDoc._id;date=$tm;timeSlot="10:00"} $DT).code
Write-Host ""

Write-Host "--- APPOINTMENTS: BOOKING ---"
$b1 = Req POST "$BASE/appointments" @{doctorId=$avDoc._id;date=$tm;timeSlot="09:00";visitType="in-person"} $PT
$id1 = $b1.json.appointment._id
Write-Host "  Book1  code=$($b1.code)  apptId=$id1  err=$($b1.err)"
T 12 "book valid 201"                  201 $b1.code
T 13 "book same slot clash 409"        409 (Req POST "$BASE/appointments" @{doctorId=$avDoc._id;date=$tm;timeSlot="09:00"} $PT).code
T 14 "book unavail doctor 400"         400 (Req POST "$BASE/appointments" @{doctorId=$unDoc._id;date=$tm;timeSlot="09:00"} $PT).code
T 15 "book past date 400"              400 (Req POST "$BASE/appointments" @{doctorId=$avDoc._id;date=$yd;timeSlot="09:00"} $PT).code
T 16 "book bad timeSlot 400"           400 (Req POST "$BASE/appointments" @{doctorId=$avDoc._id;date=$tm;timeSlot="08:00"} $PT).code
Write-Host ""

Write-Host "--- APPOINTMENTS: MY ---"
T 17 "GET my patient 200"              200 (Req GET "$BASE/appointments/my" $null $PT).code
Write-Host ""

Write-Host "--- APPOINTMENTS: CANCEL ---"
T 18 "cancel own booked 200"           200 (Req PATCH "$BASE/appointments/$id1/cancel" $null $PT).code
T 19 "cancel again not-booked 400"     400 (Req PATCH "$BASE/appointments/$id1/cancel" $null $PT).code
$b2 = Req POST "$BASE/appointments" @{doctorId=$avDoc._id;date=$tm;timeSlot="12:00"} $PT
$id2 = $b2.json.appointment._id
T 20 "cancel wrong owner 403"          403 (Req PATCH "$BASE/appointments/$id2/cancel" $null $DT).code
Write-Host ""

Write-Host "--- APPOINTMENTS: STATUS LADDER ---"
$b3 = Req POST "$BASE/appointments" @{doctorId=$avDoc._id;date=$tm;timeSlot="11:00";visitType="in-person"} $PT
$id3 = $b3.json.appointment._id
Write-Host "  Book3  code=$($b3.code)  id=$id3"
T 21 "status booked to checked-in 200" 200 (Req PATCH "$BASE/appointments/$id3/status" $null $DT).code
T 22 "status to in-consultation 200"   200 (Req PATCH "$BASE/appointments/$id3/status" $null $DT).code
T 23 "cancel in-consultation 400"      400 (Req PATCH "$BASE/appointments/$id3/cancel" $null $PT).code
T 24 "status patient role 403"         403 (Req PATCH "$BASE/appointments/$id3/status" $null $PT).code
T 25 "status to completed 200"         200 (Req PATCH "$BASE/appointments/$id3/status" $null $DT).code
T 26 "status already completed 400"    400 (Req PATCH "$BASE/appointments/$id3/status" $null $DT).code
Write-Host ""

Write-Host "--- DOCTORS: TOGGLE (after booking tests) ---"
T 27 "PATCH doctor toggle doctor 200"  200 (Req PATCH "$BASE/doctors/$($avDoc._id)" $null $DT).code
T 28 "PATCH doctor no token 401"       401 (Req PATCH "$BASE/doctors/$($avDoc._id)" $null $null).code
Write-Host ""

Write-Host "--- MISC ---"
T 29 "unknown route 404"               404 (Req GET "$BASE/unknown" $null $null).code
Write-Host ""

Write-Host "==========================================="
Write-Host ("  PASSED: {0}   FAILED: {1}   TOTAL: {2}" -f $pass, $fail, ($pass+$fail))
Write-Host "==========================================="
