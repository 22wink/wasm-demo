# Download Pyodide to local directory
# Pyodide version
$VERSION = "0.24.1"
$BASE_URL = "https://cdn.jsdelivr.net/pyodide/v$VERSION/full"
$OUTPUT_DIR = "$PSScriptRoot\pyodide"

# Create output directory
if (!(Test-Path $OUTPUT_DIR)) {
    New-Item -ItemType Directory -Path $OUTPUT_DIR -Force | Out-Null
}

# Core files to download (essential for Pyodide to work)
$FILES = @(
    "pyodide.js",
    "pyodide.asm.js",
    "pyodide.asm.wasm",
    "pyodide-lock.json",
    "python_stdlib.zip",
    # 运行时需要的 Python 核心包（缺少会报 encodings 丢失）
    "pyodide_py.tar"
)

# 部分文件在 jsDelivr 偶尔 404，这里提供备用源（GitHub Release）
$FALLBACK_MAP = @{
    "pyodide_py.tar" = "https://github.com/pyodide/pyodide/releases/download/$VERSION/pyodide_py.tar"
}

Write-Host "Downloading Pyodide v$VERSION to $OUTPUT_DIR ..." -ForegroundColor Cyan

foreach ($file in $FILES) {
    $url = "$BASE_URL/$file"
    $outPath = "$OUTPUT_DIR\$file"
    
    if (Test-Path $outPath) {
        Write-Host "  [SKIP] $file (already exists)" -ForegroundColor Yellow
    } else {
        Write-Host "  [DOWNLOADING] $file ..." -ForegroundColor Green
        try {
            Invoke-WebRequest -Uri $url -OutFile $outPath -UseBasicParsing
            Write-Host "  [DONE] $file" -ForegroundColor Green
        } catch {
            Write-Host "  [FAILED] $file (cdn) : $_" -ForegroundColor Red
            if ($FALLBACK_MAP.ContainsKey($file)) {
                $fallback = $FALLBACK_MAP[$file]
                Write-Host "  [RETRY] $file via fallback: $fallback" -ForegroundColor Yellow
                try {
                    Invoke-WebRequest -Uri $fallback -OutFile $outPath -UseBasicParsing
                    Write-Host "  [DONE] $file (fallback)" -ForegroundColor Green
                } catch {
                    Write-Host "  [FAILED] $file (fallback) : $_" -ForegroundColor Red
                }
            }
        }
    }
}

Write-Host ""
Write-Host "Pyodide download complete!" -ForegroundColor Cyan
Write-Host "Location: $OUTPUT_DIR" -ForegroundColor Gray
