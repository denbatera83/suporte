#!/bin/bash
cd "$(dirname "$0")"
S=..
{ cat p.html; echo '<script>'; cat $S/libs/three.min.js; echo '</script><script>'; cat a1.js a2.js a2b.js a3.js a4.js a4b.js a5.js; echo '</script></body></html>'; } > $S/AbismoAzul.html
cat a1.js a2.js a2b.js a3.js a4.js a4b.js a5.js > /tmp/abismo-check.js && node --check /tmp/abismo-check.js && echo SINTAXE_OK
# nomes repetidos
grep -ohE "^(const|let|function) [A-Za-z0-9_\$]+" a1.js a2.js a2b.js a3.js a4.js a4b.js a5.js | awk '{print $2}' | sort | uniq -d
