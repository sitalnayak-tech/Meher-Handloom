# Meher Handloom — Logo

## Current Status
✅ SVG logo is active: `meher-handloom-logo.svg`

The SVG replicates the official logo — red oval, dual white border rings,
white "Meher" cursive script, and white bold "Handloom" text — on a transparent
background (no black surround).

## To Use the Original PNG Instead

1. Save the original logo PNG (provided by client) as:
   **`meher-handloom-logo.png`**

2. Run this in PowerShell to switch all pages back to PNG:
   ```powershell
   Get-ChildItem "c:\xampp\htdocs\Meher Handloom\frontend" -Recurse -Filter "*.html" | ForEach-Object {
     (Get-Content $_.FullName -Raw) -replace 'meher-handloom-logo\.svg', 'meher-handloom-logo.png' |
     Set-Content $_.FullName -Encoding UTF8 -NoNewline
   }
   ```

3. The original PNG has a black background. To suppress it on the website,
   either export a transparent-background version, or the existing
   `mix-blend-mode: multiply` CSS rule will blend it out on white backgrounds.

## Logo Dimensions Used
| Location | Size |
|----------|------|
| Desktop header | height: 52px |
| Mobile header | height: 44px |
| Footer | height: 50px |
| Auth pages | height: 56px |
| Page loader | height: 60px |
| Mobile nav | height: 42px |
