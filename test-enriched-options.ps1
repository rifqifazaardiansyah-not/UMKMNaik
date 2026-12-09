# Test script for enriched tone and goal options
# Tests all 10 predefined tones, 12 predefined goals, and custom inputs

$baseUrl = "http://localhost:3001/api/content-generations"
$businessId = "910f130e-8284-45fb-beef-cce62ce0bd6d"
$productId = "0d5e78bc-7afc-49c5-a7f7-04413b3d530b"

# Color output functions
function Write-Success($message) { Write-Host "✅ $message" -ForegroundColor Green }
function Write-Error($message) { Write-Host "❌ $message" -ForegroundColor Red }
function Write-Info($message) { Write-Host "ℹ️  $message" -ForegroundColor Cyan }
function Write-Test($message) { Write-Host "`n🧪 TEST: $message" -ForegroundColor Yellow }

Write-Host "`n========================================" -ForegroundColor Magenta
Write-Host "ENRICHED TONE AND GOAL OPTIONS TEST" -ForegroundColor Magenta
Write-Host "========================================`n" -ForegroundColor Magenta

# Test 1: Predefined Tone Options
Write-Test "Testing 10 Predefined Tone Options"
$tones = @('friendly', 'formal', 'humorous', 'inspirational', 'storytelling', 'educational', 'emotional', 'trendy', 'luxury', 'minimalist')

foreach ($tone in $tones) {
    Write-Info "Testing tone: $tone"
    
    $body = @{
        business_id = $businessId
        product_id = $productId
        content_type = "caption"
        platform = "instagram"
        tone = $tone
        goal = "engagement"
        additional_instructions = ""
    } | ConvertTo-Json

    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
        
        if ($response.success -and $response.versions.Count -eq 3) {
            Write-Success "Tone $tone - Generated 3 versions"
            
            # Check if tone-specific modifiers appear
            $version1Body = $response.versions[0].body
            if ($tone -eq 'inspirational' -and $version1Body -match "Quotes") {
                Write-Success "  > Inspirational modifier found (Quotes)"
            } elseif ($tone -eq 'storytelling' -and $version1Body -match "Story") {
                Write-Success "  > Storytelling modifier found"
            } elseif ($tone -eq 'educational' -and $version1Body -match "Did you know") {
                Write-Success "  > Educational modifier found"
            } elseif ($tone -eq 'emotional' -and $version1Body -match "memories") {
                Write-Success "  > Emotional modifier found"
            } elseif ($tone -eq 'trendy' -and $version1Body -match "Viral") {
                Write-Success "  > Trendy modifier found"
            } elseif ($tone -eq 'luxury' -and $version1Body -match "Premium") {
                Write-Success "  > Luxury modifier found"
            } elseif ($tone -eq 'minimalist' -and $version1Body -match "Less is more") {
                Write-Success "  > Minimalist modifier found"
            }
        } else {
            Write-Error "Tone $tone - Failed or incomplete"
        }
    } catch {
        Write-Error "Tone $tone - Error: $($_.Exception.Message)"
    }
    
    Start-Sleep -Milliseconds 500
}

# Test 2: Predefined Goal Options
Write-Test "Testing 12 Predefined Goal Options"
$goals = @('awareness', 'engagement', 'sales', 'weekend_promo', 'product_intro', 'growth', 'brand_building', 'customer_retention', 'urgency', 'education', 'testimonial', 'behind_scenes')

foreach ($goal in $goals) {
    Write-Info "Testing goal: $goal"
    
    $body = @{
        business_id = $businessId
        product_id = $productId
        content_type = "caption"
        platform = "instagram"
        tone = "friendly"
        goal = $goal
        additional_instructions = ""
    } | ConvertTo-Json

    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
        
        if ($response.success -and $response.versions.Count -eq 3) {
            Write-Success "Goal $goal - Generated 3 versions"
            
            # Check if goal-specific CTAs appear
            $version1CTA = $response.versions[0].cta
            if ($goal -eq 'awareness' -and $version1CTA -match "Tag teman") {
                Write-Success "  > Awareness CTA found (Tag teman)"
            } elseif ($goal -eq 'engagement' -and $version1CTA -match "Comment") {
                Write-Success "  > Engagement CTA found (Comment)"
            } elseif ($goal -eq 'sales' -and $version1CTA -match "Order sekarang") {
                Write-Success "  > Sales CTA found (Order sekarang)"
            } elseif ($goal -eq 'urgency' -and $version1CTA -match "Hanya hari ini") {
                Write-Success "  > Urgency CTA found (Hanya hari ini)"
            } elseif ($goal -eq 'education' -and $version1CTA -match "Save post") {
                Write-Success "  > Education CTA found (Save post)"
            } elseif ($goal -eq 'testimonial' -and $version1CTA -match "Share pengalamanmu") {
                Write-Success "  > Testimonial CTA found (Share pengalaman)"
            }
        } else {
            Write-Error "Goal $goal - Failed or incomplete"
        }
    } catch {
        Write-Error "Goal $goal - Error: $($_.Exception.Message)"
    }
    
    Start-Sleep -Milliseconds 500
}

# Test 3: Custom Tone Input
Write-Test "Testing Custom Tone Input"
$customTone = "Gaul anak muda Jakarta"

$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = $customTone
    goal = "engagement"
    additional_instructions = ""
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
    
    if ($response.success -and $response.versions.Count -eq 3) {
        Write-Success "Custom tone $customTone - Generated 3 versions"
        Write-Info "  Content preview: $($response.versions[0].title.Substring(0, [Math]::Min(60, $response.versions[0].title.Length)))..."
    } else {
        Write-Error "Custom tone failed"
    }
} catch {
    Write-Error "Custom tone error: $($_.Exception.Message)"
}

# Test 4: Custom Goal Input
Write-Test "Testing Custom Goal Input"
$customGoal = "Mengundang pelanggan ke grand opening cabang baru"

$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = "friendly"
    goal = $customGoal
    additional_instructions = ""
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
    
    if ($response.success -and $response.versions.Count -eq 3) {
        Write-Success "Custom goal works - Generated 3 versions"
        Write-Info "  Content preview: $($response.versions[0].title.Substring(0, [Math]::Min(60, $response.versions[0].title.Length)))..."
    } else {
        Write-Error "Custom goal failed"
    }
} catch {
    Write-Error "Custom goal error: $($_.Exception.Message)"
}

# Test 5: Combined Custom Tone + Custom Goal
Write-Test "Testing Combined Custom Tone + Custom Goal"
$customTone2 = "Profesional namun tetap hangat"
$customGoal2 = "Menarik perhatian investor untuk ekspansi"

$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "linkedin"
    tone = $customTone2
    goal = $customGoal2
    additional_instructions = "Fokus pada kualitas dan potensi pertumbuhan"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
    
    if ($response.success -and $response.versions.Count -eq 3) {
        Write-Success "Custom tone + goal - Generated 3 versions"
        Write-Info "  Title: $($response.versions[0].title)"
        Write-Info "  CTA: $($response.versions[0].cta)"
    } else {
        Write-Error "Custom combination failed"
    }
} catch {
    Write-Error "Custom combination error: $($_.Exception.Message)"
}

# Test 6: Edge Cases
Write-Test "Testing Edge Cases"

# Empty tone (should use default)
Write-Info "Testing empty tone value"
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = ""
    goal = "engagement"
    additional_instructions = ""
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
    if ($response.success) {
        Write-Success "Empty tone - Handled correctly (used default)"
    }
} catch {
    Write-Info "Empty tone - Validation error (expected): $($_.Exception.Message)"
}

# Very long custom input
Write-Info "Testing very long custom input"
$longTone = "Sangat formal dengan gaya bahasa yang sangat profesional dan detail namun tetap mudah dipahami oleh pembaca umum"
$body = @{
    business_id = $businessId
    product_id = $productId
    content_type = "caption"
    platform = "instagram"
    tone = $longTone
    goal = "engagement"
    additional_instructions = ""
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/generate" -Method POST -Body $body -ContentType "application/json"
    if ($response.success) {
        Write-Success "Long custom tone - Generated successfully"
    }
} catch {
    Write-Error "Long custom tone error: $($_.Exception.Message)"
}

Write-Host "`n========================================" -ForegroundColor Magenta
Write-Host "TEST COMPLETED" -ForegroundColor Magenta
Write-Host "========================================`n" -ForegroundColor Magenta

Write-Info "Summary:"
Write-Host "- Tested 10 predefined tone options" -ForegroundColor White
Write-Host "- Tested 12 predefined goal options" -ForegroundColor White
Write-Host "- Tested custom tone input" -ForegroundColor White
Write-Host "- Tested custom goal input" -ForegroundColor White
Write-Host "- Tested combined custom inputs" -ForegroundColor White
Write-Host "- Tested edge cases" -ForegroundColor White
