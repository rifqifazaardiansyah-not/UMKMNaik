# Simplified test script for enriched tone and goal options

$baseUrl = "http://localhost:3001/api/content-generations"
$businessId = "910f130e-8284-45fb-beef-cce62ce0bd6d"
$productId = "0d5e78bc-7afc-49c5-a7f7-04413b3d530b"

Write-Host "`n========================================" -ForegroundColor Magenta
Write-Host "ENRICHED OPTIONS TEST" -ForegroundColor Magenta
Write-Host "========================================`n" -ForegroundColor Magenta

# Test 1: Test new tone - Inspirational
Write-Host "`nTEST 1: Inspirational Tone" -ForegroundColor Yellow
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = "inspirational"
    goal = "engagement"
    additional_instructions = ""
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
Write-Host "Success: $($response.success)" -ForegroundColor Green
Write-Host "Versions: $($response.versions.Count)" -ForegroundColor Green
Write-Host "Title: $($response.versions[0].title)" -ForegroundColor Cyan
Write-Host "Body: $($response.versions[0].body.Substring(0, [Math]::Min(100, $response.versions[0].body.Length)))..." -ForegroundColor White

Start-Sleep -Seconds 1

# Test 2: Test new tone - Luxury
Write-Host "`nTEST 2: Luxury Tone" -ForegroundColor Yellow
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = "luxury"
    goal = "sales"
    additional_instructions = ""
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
Write-Host "Success: $($response.success)" -ForegroundColor Green
Write-Host "Title: $($response.versions[0].title)" -ForegroundColor Cyan
Write-Host "CTA: $($response.versions[0].cta)" -ForegroundColor White

Start-Sleep -Seconds 1

# Test 3: Test new goal - Urgency
Write-Host "`nTEST 3: Urgency Goal" -ForegroundColor Yellow
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = "friendly"
    goal = "urgency"
    additional_instructions = ""
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
Write-Host "Success: $($response.success)" -ForegroundColor Green
Write-Host "Title: $($response.versions[0].title)" -ForegroundColor Cyan
Write-Host "CTA: $($response.versions[0].cta)" -ForegroundColor White

Start-Sleep -Seconds 1

# Test 4: Test new goal - Testimonial
Write-Host "`nTEST 4: Testimonial Goal" -ForegroundColor Yellow
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = "friendly"
    goal = "testimonial"
    additional_instructions = ""
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
Write-Host "Success: $($response.success)" -ForegroundColor Green
Write-Host "Title: $($response.versions[0].title)" -ForegroundColor Cyan
Write-Host "CTA: $($response.versions[0].cta)" -ForegroundColor White

Start-Sleep -Seconds 1

# Test 5: Custom Tone
Write-Host "`nTEST 5: Custom Tone (Gaul anak muda)" -ForegroundColor Yellow
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = "Gaul anak muda Jakarta"
    goal = "engagement"
    additional_instructions = ""
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
Write-Host "Success: $($response.success)" -ForegroundColor Green
Write-Host "Title: $($response.versions[0].title)" -ForegroundColor Cyan

Start-Sleep -Seconds 1

# Test 6: Custom Goal
Write-Host "`nTEST 6: Custom Goal (Grand Opening)" -ForegroundColor Yellow
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = "friendly"
    goal = "Mengundang pelanggan ke grand opening cabang baru"
    additional_instructions = ""
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
Write-Host "Success: $($response.success)" -ForegroundColor Green
Write-Host "Title: $($response.versions[0].title)" -ForegroundColor Cyan
Write-Host "CTA: $($response.versions[0].cta)" -ForegroundColor White

Start-Sleep -Seconds 1

# Test 7: Combined Custom
Write-Host "`nTEST 7: Custom Tone + Custom Goal" -ForegroundColor Yellow
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "linkedin"
    tone = "Profesional namun tetap hangat"
    goal = "Menarik perhatian investor untuk ekspansi"
    additional_instructions = "Fokus pada kualitas dan potensi pertumbuhan"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
Write-Host "Success: $($response.success)" -ForegroundColor Green
Write-Host "Title: $($response.versions[0].title)" -ForegroundColor Cyan
Write-Host "Body preview: $($response.versions[0].body.Substring(0, [Math]::Min(150, $response.versions[0].body.Length)))..." -ForegroundColor White

Write-Host "`n========================================" -ForegroundColor Magenta
Write-Host "ALL TESTS COMPLETED" -ForegroundColor Magenta
Write-Host "========================================`n" -ForegroundColor Magenta
