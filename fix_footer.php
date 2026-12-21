<?php
/**
 * One-time fix: add Suggestion Box link to footer of every inner page missing it.
 * Run: http://localhost/Meher%20Handloom/fix_footer.php
 * Delete after running.
 */

$pagesDir = __DIR__ . '/frontend/pages/';
$files    = glob($pagesDir . '*.html');

// Pages that already have it or don't have a standard footer info column
$skipPages = ['suggestion-box.html', 'contact-us.html', 'login.html', 'register.html',
              'forgot-password.html', 'checkout.html'];

// The existing link that the Suggestion Box should appear AFTER
$anchor = '<a href="faq.html" class="footer-link">FAQs</a></li>';
$insert = '<a href="faq.html" class="footer-link">FAQs</a></li>' . "\n" .
          '            <li><a href="suggestion-box.html" class="footer-link">Suggestion Box</a></li>';

$updated = 0; $skipped = 0; $results = [];

foreach ($files as $file) {
    $name = basename($file);

    if (in_array($name, $skipPages)) {
        $results[] = "SKIP (excluded): $name";
        $skipped++;
        continue;
    }

    $content = file_get_contents($file);

    if (strpos($content, 'suggestion-box.html') !== false) {
        $results[] = "SKIP (already present): $name";
        $skipped++;
        continue;
    }

    if (strpos($content, $anchor) === false) {
        // Try alternate footer pattern used on some pages
        $anchor2 = '<a href="faq.html" class="footer-link">FAQs</a>';
        if (strpos($content, $anchor2) !== false) {
            $newContent = str_replace(
                $anchor2,
                $anchor2 . '</li>' . "\n" . '            <li><a href="suggestion-box.html" class="footer-link">Suggestion Box</a>',
                $content
            );
            file_put_contents($file, $newContent);
            $results[] = "UPDATED (alt pattern): $name";
            $updated++;
            continue;
        }

        $results[] = "SKIP (FAQ link not found): $name";
        $skipped++;
        continue;
    }

    $newContent = str_replace($anchor, $insert, $content);
    file_put_contents($file, $newContent);
    $results[] = "UPDATED: $name";
    $updated++;
}

// Also fix index.html (it uses pages/suggestion-box.html path, should already have it)
$indexFile = __DIR__ . '/frontend/index.html';
$indexContent = file_get_contents($indexFile);
if (strpos($indexContent, 'suggestion-box') !== false) {
    $results[] = "SKIP (already present): index.html";
} else {
    $results[] = "index.html: suggestion-box link NOT found — check manually";
}

echo "<pre style='font-family:monospace;padding:20px;font-size:13px;'>";
echo "Meher Handloom — Footer Suggestion Box Fix\n";
echo "Updated: $updated  |  Skipped: $skipped\n\n";
foreach ($results as $r) echo $r . "\n";
echo "</pre>";
echo "<p><strong>Done. Delete this file.</strong></p>";
