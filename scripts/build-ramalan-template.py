"""Bina templat bersih 'Excel semakan (convert)' daripada fail contoh pengguna (sebaik-baiknya fail yang
telah disimpan semula oleh Microsoft Excel, supaya tiada bahagian Google yang Excel perlu "repair").

Buang: nilai cache formula, data pasang surut (grid raw, perbani, mypsgsurut, portal),
nama individu (pencipta, pengulas) dan metadata komen Google.
Guna: unzip "N.KODYYYY ramalan mypsgsurut.xlsx" -d /tmp/tpl
      python3 -I scripts/build-ramalan-template.py /tmp/tpl public/templates/ramalan-convert-template.xlsx
"""
import os, re, shutil, sys, zipfile, glob

src, out = sys.argv[1], sys.argv[2]
work = '/tmp/tpl_clean'
shutil.rmtree(work, ignore_errors=True)
shutil.copytree(src, work)
os.chdir(work)

ROW_RE = re.compile(r'<row\b[^>]*?(?:/>|>.*?</row>)', re.S)
CELL_RE = re.compile(r'<c\b[^>]*?(?:/>|>.*?</c>)', re.S)


def col_idx(letters):
    n = 0
    for ch in letters:
        n = n * 26 + ord(ch) - 64
    return n


def col_name(i):
    s = ''
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s


def split_sheet(xml):
    a = xml.index('<sheetData')
    if xml.startswith('<sheetData/>', a):
        return xml[:a], [], xml[a + len('<sheetData/>'):]
    b = xml.index('>', a) + 1
    e = xml.index('</sheetData>')
    return xml[:a], ROW_RE.findall(xml[b:e]), xml[e + len('</sheetData>'):]


def join_sheet(head, rows, tail):
    return head + '<sheetData>' + ''.join(rows) + '</sheetData>' + tail


def row_num(rx):
    return int(re.match(r'<row\b[^>]*?\br="(\d+)"', rx).group(1))


def row_parts(rx):
    """-> (open tag tanpa '/>' , senarai sel)"""
    m = re.match(r'(<row\b[^>]*?)(/>|>)', rx)
    open_tag = m.group(1)
    if m.group(2) == '/>':
        return open_tag, []
    return open_tag, CELL_RE.findall(rx[m.end():-len('</row>')])


def cell_ref(cx):
    m = re.match(r'<c\b[^>]*?\br="([A-Z]+)(\d+)"', cx)
    return m.group(1), int(m.group(2))


def cell_style(cx):
    m = re.match(r'<c\b[^>]*?\bs="(\d+)"', cx)
    return m.group(1) if m else None


def build_row(open_tag, cells):
    cells = sorted(cells, key=lambda c: col_idx(cell_ref(c)[0]))
    return open_tag + ('>' + ''.join(cells) + '</row>' if cells else '/>')


def strip_cached(cx):
    if '<f' not in cx:
        return cx
    # Fungsi baharu Excel mesti berawalan _xlfn. dalam fail (Google Sheets tidak menulisnya)
    cx = re.sub(r'(?<![\w.])CONCAT\(', '_xlfn.CONCAT(', cx)
    cx = re.sub(r'<v\b[^>]*>.*?</v>|<v\b[^>]*/>', '', cx, flags=re.S)
    cx = re.sub(r'^(<c\b[^>]*?)\s+t="[^"]*"', r'\1', cx)
    return cx


def empty_cell(ref, style):
    return f'<c r="{ref}"' + (f' s="{style}"' if style else '') + '/>'


def clear_grid(xml, c0, c1, r0, r1):
    """Kosongkan julat (lajur c0..c1, baris r0..r1) dan pastikan setiap sel wujud (kekal gaya)."""
    head, rows, tail = split_sheet(xml)
    rowmap = {row_num(r): r for r in rows}
    styles = {}
    for rn, rx in rowmap.items():
        for cx in row_parts(rx)[1]:
            col, _ = cell_ref(cx)
            styles[(col_idx(col), rn)] = cell_style(cx)
    default_style = next((s for (c, r), s in styles.items() if c0 <= c <= c1 and r0 <= r <= r1 and s), None)
    for rn in range(r0, r1 + 1):
        open_tag, cells = row_parts(rowmap.get(rn, f'<row r="{rn}"/>'))
        keep = [cx for cx in cells if not (c0 <= col_idx(cell_ref(cx)[0]) <= c1)]
        for c in range(c0, c1 + 1):
            st = styles.get((c, rn))
            if st is None:
                # gaya baris setara dalam blok hari lain (langkah 6 baris)
                for k in range(1, 9):
                    st = styles.get((c, rn - 6 * k)) or styles.get((c, rn + 6 * k))
                    if st:
                        break
            keep.append(empty_cell(f'{col_name(c)}{rn}', st or default_style))
        rowmap[rn] = build_row(open_tag, keep)
    return join_sheet(head, [rowmap[k] for k in sorted(rowmap)], tail)


def keep_rows(xml, upto):
    head, rows, tail = split_sheet(xml)
    return join_sheet(head, [r for r in rows if row_num(r) <= upto], tail)


# 1. Buang nilai cache formula di semua sheet
for f in glob.glob('xl/worksheets/sheet*.xml'):
    s = open(f, encoding='utf-8').read()
    s = CELL_RE.sub(lambda m: strip_cached(m.group(0)), s)
    open(f, 'w', encoding='utf-8').write(s)

# Pemetaan nama sheet -> fail
wb = open('xl/workbook.xml', encoding='utf-8').read()
rels = open('xl/_rels/workbook.xml.rels', encoding='utf-8').read()
rid2file = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="worksheets/(sheet\d+\.xml)"', rels))
rid2file.update({a: b for b, a in re.findall(r'Target="worksheets/(sheet\d+\.xml)"[^>]*Id="(rId\d+)"', rels)})
name2file = {n: 'xl/worksheets/' + rid2file[r] for n, r in re.findall(r'<sheet [^>]*name="([^"]+)"[^>]*r:id="(rId\d+)"', wb)}
print(name2file)

def edit(name, fn):
    p = name2file[name]
    s = open(p, encoding='utf-8').read()
    open(p, 'w', encoding='utf-8').write(fn(s))

# 2. Grid raw (B3:AG50) dalam sheet "ki" dan "Data"
for n in name2file:
    if n.endswith(' ki') or n.endswith(' Data'):
        edit(n, lambda s: clear_grid(s, 2, 33, 3, 50))

# 3. Output akhir
edit('perbani', lambda s: keep_rows(s, 0))
edit('mypsgsurut', lambda s: keep_rows(s, 2))
edit('portal', lambda s: keep_rows(s, 2))

# 4. Kira semula bila dibuka; buang tanda repair, laluan fail tempatan dan calcChain
wb = re.sub(r'<calcPr[^>]*/>', '<calcPr fullCalcOnLoad="1"/>', wb)
wb = re.sub(r'<fileRecoveryPr[^>]*/>', '', wb)
wb = re.sub(r'<mc:AlternateContent\b.*?</mc:AlternateContent>', '', wb, flags=re.S)
open('xl/workbook.xml', 'w', encoding='utf-8').write(wb)
if os.path.exists('xl/calcChain.xml'):
    os.remove('xl/calcChain.xml')
    r = open('xl/_rels/workbook.xml.rels', encoding='utf-8').read()
    r = re.sub(r'<Relationship [^>]*calcChain[^>]*/>', '', r)
    open('xl/_rels/workbook.xml.rels', 'w', encoding='utf-8').write(r)

# Buang <dimension> (pilihan; julat berubah ikut stesen)
for f in glob.glob('xl/worksheets/sheet*.xml'):
    s = open(f, encoding='utf-8').read()
    open(f, 'w', encoding='utf-8').write(re.sub(r'<dimension [^>]*/>', '', s))

# Komen/lukisan Google (Excel membuangnya semasa repair): buang sepenuhnya
for f in glob.glob('xl/worksheets/_rels/*.rels'):
    r = open(f, encoding='utf-8').read()
    ids = re.findall(r'<Relationship [^>]*Id="([^"]+)"[^>]*(?:comments|drawing|vmlDrawing)"[^>]*/>', r)
    ids += re.findall(r'<Relationship [^>]*Type="[^"]*(?:comments|drawing|vmlDrawing)"[^>]*Id="([^"]+)"[^>]*/>', r)
    r = re.sub(r'<Relationship [^>]*Type="[^"]*/(?:comments|drawing|vmlDrawing)"[^>]*/>', '', r)
    sheet = f.replace('_rels/', '').replace('.rels', '')
    s = open(sheet, encoding='utf-8').read()
    s = re.sub(r'<(?:drawing|legacyDrawing) r:id="[^"]+"/>', '', s)
    open(sheet, 'w', encoding='utf-8').write(s)
    if '<Relationship ' in r:
        open(f, 'w', encoding='utf-8').write(r)
    else:
        os.remove(f)
shutil.rmtree('xl/drawings', ignore_errors=True)

# 5. Buang nama individu & metadata komen Google
core = open('docProps/core.xml', encoding='utf-8').read()
core = re.sub(r'<dc:creator>.*?</dc:creator>|<cp:lastModifiedBy>.*?</cp:lastModifiedBy>', '', core)
open('docProps/core.xml', 'w', encoding='utf-8').write(core)
for f in glob.glob('xl/comments*') + glob.glob('xl/_rels/comments*.xml.rels'):
    os.remove(f)
ct = open('[Content_Types].xml', encoding='utf-8').read()
ct = re.sub(r'<Override [^>]*PartName="/xl/(?:comments|drawings/|calcChain)[^"]*"[^>]*/>', '', ct)
ct = re.sub(r'<Override [^>]*ContentType="[^"]*"[^>]*PartName="/xl/(?:comments|drawings/|calcChain)[^"]*"[^>]*/>', '', ct)
open('[Content_Types].xml', 'w', encoding='utf-8').write(ct)

# Zip (fail [Content_Types].xml dahulu)
files = ['[Content_Types].xml'] + sorted(
    os.path.relpath(os.path.join(d, f), '.') for d, _, fs in os.walk('.') for f in fs if f != '[Content_Types].xml')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in files:
        z.write(f, f)
print('ok', out, os.path.getsize(out))
