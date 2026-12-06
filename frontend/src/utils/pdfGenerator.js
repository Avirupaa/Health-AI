const WINANSI_MAP = {
  '\u2018': 0x91, // ‘
  '\u2019': 0x92, // ’
  '\u201c': 0x93, // “
  '\u201d': 0x94, // ”
  '\u2022': 0x95, // •
  '\u2013': 0x96, // –
  '\u2014': 0x97, // —
  '\u2026': 0x85, // …
  '\u2264': 0x3c, // ≤ -> <
  '\u2265': 0x3e, // ≥ -> >
  '\u00b0': 0xb0, // °
  '\u00b5': 0xb5, // µ
  '\u03bc': 0xb5, // μ -> µ
};

function encodeWinAnsi(text) {
  const bytes = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = ch.charCodeAt(0);
    if (code === 0x0d || code === 0x0a) continue;
    if (WINANSI_MAP[ch] !== undefined) {
      bytes.push(WINANSI_MAP[ch]);
    } else if (code >= 0x20 && code <= 0x7e) {
      bytes.push(code);
    } else if (code >= 0xa0 && code <= 0xff) {
      bytes.push(code);
    } else {
      bytes.push(0x20);
    }
  }
  return bytes;
}

function pdfLiteralBytes(text) {
  const raw = encodeWinAnsi(text);
  const out = [0x28]; // '('
  for (const b of raw) {
    if (b === 0x28 || b === 0x29 || b === 0x5c) {
      out.push(0x5c); // '\'
    }
    out.push(b);
  }
  out.push(0x29); // ')'
  return out;
}

function estimateCharWidth(ch, bold) {
  const scale = bold ? 1.06 : 1.0;
  if ('ijlI.,!|:\'; '.includes(ch)) return 0.28 * scale;
  if ('ftkr()-[]/\\'.includes(ch)) return 0.36 * scale;
  if ('mwMW@#%&QOGCD'.includes(ch)) return 0.80 * scale;
  if (ch >= 'A' && ch <= 'Z') return 0.67 * scale;
  if (ch >= '0' && ch <= '9') return 0.56 * scale;
  return 0.52 * scale;
}

function estimateWidth(text, fontSize, bold = false) {
  let sum = 0;
  for (let i = 0; i < text.length; i++) {
    sum += estimateCharWidth(text[i], bold);
  }
  return sum * fontSize;
}

function wrapText(text, maxWidth, fontSize, bold = false) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (estimateWidth(word, fontSize, bold) <= maxWidth) {
        current = word;
      } else {
        // Hard-break very long tokens (e.g. URLs)
        let chunk = '';
        for (const ch of word) {
          if (estimateWidth(chunk + ch, fontSize, bold) > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function stripInlineMarkdown(line) {
  return line
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
}

function buildTextCommand(fontAlias, fontSize, rgb, x, y, text) {
  const encoder = new TextEncoder();
  const prefix = encoder.encode(
    `BT /${fontAlias} ${fontSize} Tf ${rgb} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm `
  );
  const literal = pdfLiteralBytes(text);
  const suffix = encoder.encode(' Tj ET\n');
  const combined = new Uint8Array(prefix.length + literal.length + suffix.length);
  combined.set(prefix, 0);
  combined.set(literal, prefix.length);
  combined.set(suffix, prefix.length + literal.length);
  return combined;
}

function concatUint8(chunks) {
  const total = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export function generateSummaryPdfBlob(report) {
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN_X = 50;
  const MARGIN_TOP = 54;
  const MARGIN_BOTTOM = 54;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;

  const isPending =
    !report?.aiSummary ||
    report.aiSummary.startsWith('Summary pending') ||
    report.aiSummary.startsWith('AI summary is pending');
  const rawContent =
    (isPending ? report?.extractedText : report?.aiSummary) ||
    'No report content available.';
  const title = report?.title?.trim() || 'Medical Report';
  const dateStr = report?.createdAt
    ? new Date(report.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  const encoder = new TextEncoder();
  const pages = [[]];
  let y = PAGE_H - MARGIN_TOP;

  const currentPage = () => pages[pages.length - 1];
  const ensureSpace = (needed) => {
    if (y - needed < MARGIN_BOTTOM) {
      pages.push([]);
      y = PAGE_H - MARGIN_TOP;
    }
  };

  // Document header
  currentPage().push(
    buildTextCommand('F2', 9, '0.420 0.459 0.337', MARGIN_X, y, 'HEALTH AI  •  MEDICAL REPORT SUMMARY')
  );
  y -= 20;

  const titleLines = wrapText(title, CONTENT_W, 18, true);
  for (const tLine of titleLines) {
    ensureSpace(22);
    currentPage().push(buildTextCommand('F2', 18, '0.231 0.259 0.180', MARGIN_X, y, tLine));
    y -= 22;
  }

  currentPage().push(
    buildTextCommand('F1', 10, '0.420 0.459 0.337', MARGIN_X, y, `Report Date: ${dateStr}`)
  );
  y -= 14;

  // Divider line
  currentPage().push(
    encoder.encode(
      `q 0.9 w 0.420 0.459 0.337 RG ${MARGIN_X} ${y.toFixed(2)} m ${(PAGE_W - MARGIN_X).toFixed(2)} ${y.toFixed(2)} l S Q\n`
    )
  );
  y -= 18;

  // Body lines from AI summary / extracted text
  const rawLines = String(rawContent).split(/\r?\n/);
  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y -= 6;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      ensureSpace(14);
      currentPage().push(
        encoder.encode(
          `q 0.5 w 0.784 0.722 0.604 RG ${MARGIN_X} ${y.toFixed(2)} m ${(PAGE_W - MARGIN_X).toFixed(2)} ${y.toFixed(2)} l S Q\n`
        )
      );
      y -= 12;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const fontSize = level <= 2 ? 12.5 : 11;
      const lineHeight = level <= 2 ? 17 : 15;
      const clean = stripInlineMarkdown(headingMatch[2]);
      y -= 6;
      for (const hLine of wrapText(clean, CONTENT_W, fontSize, true)) {
        ensureSpace(lineHeight);
        currentPage().push(buildTextCommand('F2', fontSize, '0.231 0.259 0.180', MARGIN_X, y, hLine));
        y -= lineHeight;
      }
      y -= 2;
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      const clean = stripInlineMarkdown(bulletMatch[1]);
      const wrapped = wrapText(clean, CONTENT_W - 14, 10.5, false);
      wrapped.forEach((bLine, idx) => {
        ensureSpace(15);
        const textOut = idx === 0 ? `\u2022  ${bLine}` : bLine;
        const xPos = idx === 0 ? MARGIN_X + 4 : MARGIN_X + 14;
        currentPage().push(buildTextCommand('F1', 10.5, '0.180 0.200 0.160', xPos, y, textOut));
        y -= 15;
      });
      continue;
    }

    const clean = stripInlineMarkdown(trimmed);
    for (const pLine of wrapText(clean, CONTENT_W, 10.5, false)) {
      ensureSpace(15);
      currentPage().push(buildTextCommand('F1', 10.5, '0.180 0.200 0.160', MARGIN_X, y, pLine));
      y -= 15;
    }
  }

  // Add subtle footer to every page
  const totalPages = pages.length;
  pages.forEach((pageChunks, idx) => {
    pageChunks.push(
      buildTextCommand(
        'F1',
        8.5,
        '0.420 0.459 0.337',
        MARGIN_X,
        28,
        `Health AI  •  Page ${idx + 1} of ${totalPages}`
      )
    );
  });

  // Assemble PDF objects
  const objects = [];
  const pageObjNums = [];
  // Obj 1: Catalog, Obj 2: Pages, Obj 3: Helvetica, Obj 4: Helvetica-Bold
  objects.push(null); // 1 placeholder
  objects.push(null); // 2 placeholder
  objects.push(
    encoder.encode(
      '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'
    )
  );
  objects.push(
    encoder.encode(
      '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n'
    )
  );

  let nextObjNum = 5;
  for (const pageChunks of pages) {
    const contentBytes = concatUint8(pageChunks);
    const contentObjNum = nextObjNum++;
    const pageObjNum = nextObjNum++;
    pageObjNums.push(pageObjNum);

    const contentHeader = encoder.encode(
      `${contentObjNum} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`
    );
    const contentFooter = encoder.encode('endstream\nendobj\n');
    objects.push(concatUint8([contentHeader, contentBytes, contentFooter]));

    const pageObj = encoder.encode(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );
    objects.push(pageObj);
  }

  objects[0] = encoder.encode('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects[1] = encoder.encode(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map(n => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>\nendobj\n`
  );

  const header = encoder.encode('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const fileChunks = [header];
  const offsets = [0];
  let cursor = header.length;

  for (const objBytes of objects) {
    offsets.push(cursor);
    fileChunks.push(objBytes);
    cursor += objBytes.length;
  }

  const xrefOffset = cursor;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i <= objects.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  xrefLines.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  fileChunks.push(encoder.encode(xrefLines.join('')));
  return new Blob([concatUint8(fileChunks)], { type: 'application/pdf' });
}
