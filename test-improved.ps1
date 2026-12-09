$body = @{
    business_id = "910f130e-8284-45fb-beef-cce62ce0bd6d"
    content_type = "caption"
    platform = "instagram"
    product_id = "0d5e78bc-7afc-49c5-a7f7-04413b3d530b"
    tone = "humorous"
    goal = "weekend_promo"
} | ConvertTo-Json

Write-Host "Testing IMPROVED Content Generation..." -ForegroundColor Cyan
Write-Host "Platform: Instagram | Tone: Humorous | Goal: Weekend Promo" -ForegroundColor Yellow
Write-Host ""

$response = Invoke-WebRequest -Uri "http://localhost:3001/api/content-generations/generate" `
    -Method POST `
    -Body $body `
    -ContentType "application/json" `
    -UseBasicParsing

$result = $response.Content | ConvertFrom-Json

Write-Host "=== VERSION 1 ===" -ForegroundColor Green
Write-Host "Title: $($result.versions[0].title)"
Write-Host "Body:`n$($result.versions[0].body)"
Write-Host "CTA: $($result.versions[0].cta)"
Write-Host "Hashtags: $($result.versions[0].hashtags -join ' ')"
Write-Host ""

Write-Host "=== VERSION 2 ===" -ForegroundColor Green
Write-Host "Title: $($result.versions[1].title)"
Write-Host "Body:`n$($result.versions[1].body)"
Write-Host "CTA: $($result.versions[1].cta)"
Write-Host ""

Write-Host "=== VERSION 3 ===" -ForegroundColor Green
Write-Host "Title: $($result.versions[2].title)"
Write-Host "Body:`n$($result.versions[2].body)"
Write-Host "CTA: $($result.versions[2].cta)"
