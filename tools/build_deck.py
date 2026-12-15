#!/usr/bin/env python3
"""
Builds the Nepthread client presentation from a single slide description:
  - presentation/Nepthread-Website-Concept.pptx  (editable, native shapes & text)
  - presentation/source/deck.html                (identical layout, rendered to PDF by render_deck.js)
Standard library only (no python-pptx available offline).
"""
import os, struct, zipfile, html
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRES = os.path.join(ROOT, 'presentation')
ASSETS = os.path.join(PRES, 'assets')
EMU = 914400
SW, SH = 13.333, 7.5

INK, GRAPH, GRAPH2, BONE, BONE2, BONE3 = '0D0E10', '15171B', '1E2126', 'F3F0E9', 'E8E3D8', 'DCD5C7'
MUTED_D, MUTED_L, ACCENT, CRIMSON = 'ABA596', '57534B', 'FF9F1C', 'C8102E'
PPT_FONT = 'Arial'
HTML_BODY = "'NT Sans','Noto Sans',Arial,sans-serif"


# ---------------------------------------------------------------- image sizes
def img_size(path):
    with open(path, 'rb') as f:
        data = f.read()
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', data[16:24])
    i = 2
    while i < len(data):
        if data[i] != 0xFF:
            i += 1; continue
        m = data[i + 1]
        if m in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack('>HH', data[i + 5:i + 9]); return w, h
        seg = struct.unpack('>H', data[i + 2:i + 4])[0]
        i += 2 + seg
    raise ValueError(path)


# ---------------------------------------------------------------- slide model
class Slide:
    def __init__(self, bg):
        self.bg = bg; self.els = []

    def rect(self, x, y, w, h, fill=None, alpha=None, radius=0, line=None, lw=0.75, dash=False, shape='rect', name='Shape'):
        self.els.append(dict(k='rect', x=x, y=y, w=w, h=h, fill=fill, alpha=alpha, radius=radius, line=line, lw=lw, dash=dash, shape=shape, name=name))

    def oval(self, x, y, w, h, fill=None, alpha=None, line=None, lw=0.75, dash=False):
        self.rect(x, y, w, h, fill, alpha, 0, line, lw, dash, shape='ellipse', name='Oval')

    def line(self, x1, y1, x2, y2, color, lw=0.75, dash=False, alpha=None):
        self.els.append(dict(k='line', x=x1, y=y1, w=x2 - x1, h=y2 - y1, color=color, lw=lw, dash=dash, alpha=alpha))

    def text(self, x, y, w, h, paras, size=14, color=INK, bold=False, italic=False, align='l', anchor='t', ls=1.0, spc=0, pspace=0, display=False, name='Text'):
        if isinstance(paras, str):
            paras = paras.split('\n')
        self.els.append(dict(k='text', x=x, y=y, w=w, h=h, paras=paras, size=size, color=color, bold=bold or display, italic=italic or display,
                             align=align, anchor=anchor, ls=ls, spc=spc, pspace=pspace, display=display, name=name))

    def image(self, file, x, y, w, h, fit='cover', radius=0, focus=(0.5, 0.0), line=None, descr=''):
        path = os.path.join(ASSETS, file)
        iw, ih = img_size(path)
        l = t = r = b = 0.0
        if fit == 'cover':
            box, im = w / h, iw / ih
            if im > box:   # crop sides
                keep = box / im; extra = 1 - keep
                l = extra * focus[0]; r = extra - l
            else:          # crop top/bottom
                keep = im / box; extra = 1 - keep
                t = extra * focus[1]; b = extra - t
        elif fit == 'contain':
            box, im = w / h, iw / ih
            if im > box:
                nh = w / im; y += (h - nh) / 2; h = nh
            else:
                nw = h * im; x += (w - nw) / 2; w = nw
        self.els.append(dict(k='img', file=file, x=x, y=y, w=w, h=h, crop=(l, t, r, b), radius=radius, line=line, descr=descr or file))


# ---------------------------------------------------------------- PPTX writer
def emu(v):
    return int(round(v * EMU))


def fill_xml(color, alpha=None):
    if not color:
        return '<a:noFill/>'
    a = '<a:alpha val="%d"/>' % int(alpha * 100000) if alpha is not None else ''
    return '<a:solidFill><a:srgbClr val="%s">%s</a:srgbClr></a:solidFill>' % (color, a)


def ln_xml(color, lw, dash=False, alpha=None):
    if not color:
        return '<a:ln><a:noFill/></a:ln>'
    d = '<a:prstDash val="dash"/>' if dash else ''
    return '<a:ln w="%d">%s%s</a:ln>' % (int(lw * 12700), fill_xml(color, alpha), d)


def geom(shape, radius, w, h):
    if shape == 'ellipse':
        return '<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>'
    if radius:
        adj = min(50000, int(radius / min(w, h) * 100000))
        return '<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val %d"/></a:avLst></a:prstGeom>' % adj
    return '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'


def norm_runs(p, el):
    if isinstance(p, str):
        return [dict(t=p)]
    return [dict(t=r) if isinstance(r, str) else r for r in p]


def pptx_slide(slide, rels):
    sid = [1]
    out = []

    def nid():
        sid[0] += 1; return sid[0]

    for e in slide.els:
        x, y, w, h = emu(e['x']), emu(e['y']), emu(abs(e['w'])), emu(abs(e['h']))
        if e['k'] == 'rect':
            out.append('<p:sp><p:nvSpPr><p:cNvPr id="%d" name="%s %d"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm>%s%s%s</p:spPr></p:sp>' % (
                nid(), e['name'], sid[0], x, y, w, h, geom(e['shape'], e['radius'], e['w'], e['h']), fill_xml(e['fill'], e['alpha']), ln_xml(e['line'], e['lw'], e['dash'])))
        elif e['k'] == 'line':
            flip = ''
            if e['w'] < 0: flip += ' flipH="1"'; x = emu(e['x'] + e['w'])
            if e['h'] < 0: flip += ' flipV="1"'; y = emu(e['y'] + e['h'])
            out.append('<p:cxnSp><p:nvCxnSpPr><p:cNvPr id="%d" name="Line %d"/><p:cNvCxnSpPr/><p:nvPr/></p:nvCxnSpPr><p:spPr><a:xfrm%s><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom>%s</p:spPr></p:cxnSp>' % (
                nid(), sid[0], flip, x, y, w, h, ln_xml(e['color'], e['lw'], e['dash'], e['alpha'])))
        elif e['k'] == 'img':
            rid = rels.add_image(e['file'])
            l, t, r, b = [int(v * 100000) for v in e['crop']]
            g = geom('rect', e['radius'], e['w'], e['h'])
            out.append('<p:pic><p:nvPicPr><p:cNvPr id="%d" name="Picture %d" descr="%s"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="%s"/><a:srcRect l="%d" t="%d" r="%d" b="%d"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm>%s%s</p:spPr></p:pic>' % (
                nid(), sid[0], escape(e['descr'], {'"': '&quot;'}), rid, l, t, r, b, x, y, w, h, g, ln_xml(e['line'], 0.75) if e['line'] else ''))
        elif e['k'] == 'text':
            anchor = {'t': 't', 'm': 'ctr', 'b': 'b'}[e['anchor']]
            ps = []
            for i, p in enumerate(e['paras']):
                runs = norm_runs(p, e)
                spc_bef = '<a:spcBef><a:spcPts val="%d"/></a:spcBef>' % int(e['pspace'] * 100) if i and e['pspace'] else ''
                ppr = '<a:pPr algn="%s"><a:lnSpc><a:spcPct val="%d"/></a:lnSpc>%s<a:buNone/></a:pPr>' % ({'l': 'l', 'c': 'ctr', 'r': 'r'}[e['align']], int(e['ls'] * 100000), spc_bef)
                rs = []
                for r in runs:
                    if r['t'] == '':
                        continue
                    sz = r.get('size', e['size']); col = r.get('color', e['color'])
                    b_ = r.get('bold', e['bold']); i_ = r.get('italic', e['italic'])
                    link = ''
                    if r.get('link'):
                        link = '<a:hlinkClick r:id="%s"/>' % rels.add_link(r['link'])
                    rs.append('<a:r><a:rPr lang="en-US" sz="%d" b="%d" i="%d" spc="%d" dirty="0">%s<a:latin typeface="%s"/><a:cs typeface="%s"/>%s</a:rPr><a:t>%s</a:t></a:r>' % (
                        int(sz * 100), 1 if b_ else 0, 1 if i_ else 0, int(r.get('spc', e['spc']) * 100), fill_xml(col), PPT_FONT, PPT_FONT, link, escape(r['t'])))
                end = '<a:endParaRPr lang="en-US" sz="%d" dirty="0"/>' % int(e['size'] * 100)
                ps.append('<a:p>%s%s%s</a:p>' % (ppr, ''.join(rs), end))
            out.append('<p:sp><p:nvSpPr><p:cNvPr id="%d" name="%s %d"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="%d" y="%d"/><a:ext cx="%d" cy="%d"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="%s" rtlCol="0"><a:noAutofit/></a:bodyPr><a:lstStyle/>%s</p:txBody></p:sp>' % (
                nid(), e['name'], sid[0], x, y, w, h, anchor, ''.join(ps)))
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">'
            '<p:cSld><p:bg><p:bgPr>%s<a:effectLst/></p:bgPr></p:bg><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>'
            '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>%s</p:spTree></p:cSld>'
            '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>') % (fill_xml(slide.bg), ''.join(out))


class Rels:
    def __init__(self, media):
        self.items = [('rId1', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout', '../slideLayouts/slideLayout1.xml', False)]
        self.media = media; self.imgmap = {}; self.linkmap = {}

    def _next(self):
        return 'rId%d' % (len(self.items) + 1)

    def add_image(self, file):
        if file not in self.imgmap:
            if file not in self.media:
                self.media[file] = 'image%d%s' % (len(self.media) + 1, os.path.splitext(file)[1].lower().replace('.jpeg', '.jpg'))
            rid = self._next()
            self.items.append((rid, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image', '../media/' + self.media[file], False))
            self.imgmap[file] = rid
        return self.imgmap[file]

    def add_link(self, url):
        if url not in self.linkmap:
            rid = self._next()
            self.items.append((rid, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', url, True))
            self.linkmap[url] = rid
        return self.linkmap[url]

    def xml(self):
        rs = ''.join('<Relationship Id="%s" Type="%s" Target="%s"%s/>' % (i, t, escape(tg, {'"': '&quot;'}), ' TargetMode="External"' if ext else '') for i, t, tg, ext in self.items)
        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">%s</Relationships>' % rs


THEME = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Nepthread"><a:themeElements>
<a:clrScheme name="Nepthread"><a:dk1><a:srgbClr val="0D0E10"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="15171B"/></a:dk2><a:lt2><a:srgbClr val="F3F0E9"/></a:lt2>
<a:accent1><a:srgbClr val="FF9F1C"/></a:accent1><a:accent2><a:srgbClr val="C8102E"/></a:accent2><a:accent3><a:srgbClr val="2BB3A3"/></a:accent3><a:accent4><a:srgbClr val="1D4ED8"/></a:accent4><a:accent5><a:srgbClr val="1F4D3A"/></a:accent5><a:accent6><a:srgbClr val="E9C46A"/></a:accent6>
<a:hlink><a:srgbClr val="FF9F1C"/></a:hlink><a:folHlink><a:srgbClr val="E07A00"/></a:folHlink></a:clrScheme>
<a:fontScheme name="Nepthread"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
<a:fmtScheme name="Office"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>
</a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>'''

NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
EMPTY_TREE = '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree>'


def write_pptx(slides, path):
    media = {}
    slide_xml, slide_rels = [], []
    for s in slides:
        r = Rels(media)
        slide_xml.append(pptx_slide(s, r)); slide_rels.append(r.xml())
    n = len(slides)
    ct = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>',
          '<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>',
          '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>',
          '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>',
          '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>',
          '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>',
          '<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>',
          '<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>',
          '<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>',
          '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
          '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>']
    for i in range(n):
        ct.append('<Override PartName="/ppt/slides/slide%d.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>' % (i + 1))
    ct.append('</Types>')
    pres_rels = ['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>',
                 '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>',
                 '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/presProps" Target="presProps.xml"/>',
                 '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/viewProps" Target="viewProps.xml"/>',
                 '<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/tableStyles" Target="tableStyles.xml"/>']
    sld_ids = []
    for i in range(n):
        pres_rels.append('<Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide%d.xml"/>' % (10 + i, i + 1))
        sld_ids.append('<p:sldId id="%d" r:id="rId%d"/>' % (256 + i, 10 + i))
    presentation = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentation %s saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>'
                    '<p:sldIdLst>%s</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>') % (NS, ''.join(sld_ids))
    master = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldMaster %s><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>%s</p:cSld>'
              '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
              '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>'
              '<p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="4400"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle><a:lvl1pPr><a:defRPr sz="1800"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:bodyStyle><p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>') % (NS, EMPTY_TREE)
    layout = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:sldLayout %s type="blank" preserve="1"><p:cSld name="Blank">%s</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>') % (NS, EMPTY_TREE)
    rel = lambda items: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">%s</Relationships>' % ''.join(items)
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', ''.join(ct))
        z.writestr('_rels/.rels', rel(['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>',
                                        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>',
                                        '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>']))
        z.writestr('docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Nepthread Sportswear — Website Concept Proposal</dc:title><dc:creator>Nepthread website concept team</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">2026-12-15T00:00:00Z</dcterms:created></cp:coreProperties>')
        z.writestr('docProps/app.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Nepthread deck builder</Application><Slides>%d</Slides></Properties>' % n)
        z.writestr('ppt/presentation.xml', presentation)
        z.writestr('ppt/_rels/presentation.xml.rels', rel(pres_rels))
        z.writestr('ppt/presProps.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:presentationPr %s/>' % NS)
        z.writestr('ppt/viewProps.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><p:viewPr %s><p:normalViewPr><p:restoredLeft sz="15620"/><p:restoredTop sz="94660"/></p:normalViewPr><p:gridSpacing cx="76200" cy="76200"/></p:viewPr>' % NS)
        z.writestr('ppt/tableStyles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>')
        z.writestr('ppt/theme/theme1.xml', THEME)
        z.writestr('ppt/slideMasters/slideMaster1.xml', master)
        z.writestr('ppt/slideMasters/_rels/slideMaster1.xml.rels', rel(['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>',
                                                                         '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>']))
        z.writestr('ppt/slideLayouts/slideLayout1.xml', layout)
        z.writestr('ppt/slideLayouts/_rels/slideLayout1.xml.rels', rel(['<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>']))
        for i, (sx, rx) in enumerate(zip(slide_xml, slide_rels)):
            z.writestr('ppt/slides/slide%d.xml' % (i + 1), sx)
            z.writestr('ppt/slides/_rels/slide%d.xml.rels' % (i + 1), rx)
        for f, name in media.items():
            z.write(os.path.join(ASSETS, f), 'ppt/media/' + name)


# ---------------------------------------------------------------- HTML writer
def px(v):
    return '%.2fpx' % (v * 96)


def rgba(c, a=None):
    r, g, b = int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)
    return 'rgba(%d,%d,%d,%s)' % (r, g, b, 1 if a is None else a)


def html_slide(s, idx):
    parts = []
    for e in s.els:
        st = 'left:%s;top:%s;width:%s;height:%s;' % (px(e['x']), px(e['y']), px(abs(e['w'])), px(abs(e['h'])))
        if e['k'] == 'rect':
            br = '50%' if e['shape'] == 'ellipse' else px(e['radius'])
            bg = rgba(e['fill'], e['alpha']) if e['fill'] else 'transparent'
            bd = '%.2fpx %s %s' % (e['lw'] * 96 / 72, 'dashed' if e['dash'] else 'solid', rgba(e['line'])) if e['line'] else 'none'
            parts.append('<div class="el" style="%sbackground:%s;border-radius:%s;border:%s;box-sizing:border-box"></div>' % (st, bg, br, bd))
        elif e['k'] == 'line':
            x1, y1 = e['x'] * 96, e['y'] * 96; x2, y2 = (e['x'] + e['w']) * 96, (e['y'] + e['h']) * 96
            parts.append('<svg class="el" style="left:0;top:0;width:1280px;height:720px;overflow:visible"><line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="%s" stroke-width="%.2f"%s/></svg>' % (
                x1, y1, x2, y2, rgba(e['color'], e['alpha']), e['lw'] * 96 / 72, ' stroke-dasharray="4 3"' if e['dash'] else ''))
        elif e['k'] == 'img':
            l, t, r, b = e['crop']
            dw = abs(e['w']) / (1 - l - r); dh = abs(e['h']) / (1 - t - b)
            bd = 'border:1px solid %s;box-sizing:border-box;' % rgba(e['line']) if e['line'] else ''
            parts.append('<div class="el" style="%soverflow:hidden;border-radius:%s;%s"><img alt="%s" src="../assets/%s" style="position:absolute;left:%s;top:%s;width:%s;height:%s"></div>' % (
                st, px(e['radius']), bd, html.escape(e['descr']), e['file'], px(-l * dw), px(-t * dh), px(dw), px(dh)))
        elif e['k'] == 'text':
            jc = {'t': 'flex-start', 'm': 'center', 'b': 'flex-end'}[e['anchor']]
            ps = []
            for i, p in enumerate(e['paras']):
                rs = []
                for r in norm_runs(p, e):
                    css = 'font-size:%.2fpt;color:%s;font-weight:%s;font-style:%s;letter-spacing:%.2fpt;' % (
                        r.get('size', e['size']), rgba(r.get('color', e['color'])), 900 if (e['display'] and r.get('bold', True)) else (700 if r.get('bold', e['bold']) else 400),
                        'italic' if r.get('italic', e['italic']) else 'normal', r.get('spc', e['spc']))
                    t = html.escape(r['t'])
                    if r.get('link'):
                        rs.append('<a href="%s" style="%stext-decoration:none">%s</a>' % (html.escape(r['link']), css, t))
                    else:
                        rs.append('<span style="%s">%s</span>' % (css, t))
                mt = 'margin-top:%.2fpt;' % e['pspace'] if i and e['pspace'] else ''
                ps.append('<p style="margin:0;%sline-height:%.3f;text-align:%s;font-size:%.2fpt">%s</p>' % (mt, e['ls'] * 1.17, {'l': 'left', 'c': 'center', 'r': 'right'}[e['align']], e['size'], ''.join(rs) or '&nbsp;'))
            parts.append('<div class="el txt" style="%sdisplay:flex;flex-direction:column;justify-content:%s">%s</div>' % (st, jc, ''.join(ps)))
    return '<section class="slide" style="background:%s" aria-label="Slide %d">%s</section>' % (rgba(s.bg), idx, ''.join(parts))


def write_html(slides, path):
    css = ('@font-face{font-family:"NT Sans";src:url("../../website/assets/fonts/NotoSans-VF.ttf");font-weight:100 900;font-style:normal}'
           '@font-face{font-family:"NT Sans";src:url("../../website/assets/fonts/NotoSans-Italic-VF.ttf");font-weight:100 900;font-style:italic}'
           '@page{size:1280px 720px;margin:0}html,body{margin:0;padding:0;background:#555}'
           '.slide{position:relative;width:1280px;height:720px;overflow:hidden;page-break-after:always;break-after:page;font-family:%s;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
           '.el{position:absolute}.txt{word-wrap:break-word}' % HTML_BODY)
    body = ''.join(html_slide(s, i + 1) for i, s in enumerate(slides))
    with open(path, 'w', encoding='utf-8') as f:
        f.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Nepthread Sportswear — Website Concept Proposal</title><style>%s</style></head><body>%s</body></html>' % (css, body))


# ================================================================ CONTENT
TOTAL = 12


def chrome(s, n, label, dark=True):
    """eyebrow + footer + page number"""
    c_acc = ACCENT if dark else 'B35F00'
    s.line(0.6, 0.66, 0.92, 0.66, c_acc, 1.25)
    s.text(1.02, 0.56, 6, 0.22, label.upper(), size=9, color=c_acc, bold=True, spc=2.2, name='Eyebrow')
    muted = MUTED_D if dark else MUTED_L
    s.line(0.6, 6.98, 12.73, 6.98, BONE if dark else INK, 0.5, alpha=0.14)
    s.text(0.6, 7.07, 7, 0.2, 'NEPTHREAD SPORTSWEAR  ·  WEBSITE CONCEPT PROPOSAL', size=7.5, color=muted, bold=True, spc=1.6, name='Footer')
    s.text(10.73, 7.07, 2.0, 0.2, '%02d / %02d' % (n, TOTAL), size=7.5, color=muted, bold=True, spc=1.6, align='r', name='Page number')


def title(s, x, y, w, h, t, size=40, color=BONE, accent_last=None):
    lines = t.split('\n')
    paras = []
    for i, ln in enumerate(lines):
        paras.append([dict(t=ln, color=accent_last if (accent_last and i == len(lines) - 1) else color)])
    s.text(x, y, w, h, paras, size=size, color=color, display=True, ls=0.86, spc=-0.6, name='Title')


def browser(s, file, x, y, w, dark=True, focus=(0.5, 0.0), h=None):
    bar = 0.26
    iw, ih = img_size(os.path.join(ASSETS, file))
    ih_in = h if h else w * ih / iw
    s.rect(x, y, w, ih_in + bar, fill='2A2D33' if dark else 'D5CFC2', radius=0.12, name='Browser frame')
    for i, c in enumerate(['E4572E', 'E9C46A', '2BB3A3']):
        s.oval(x + 0.14 + i * 0.16, y + 0.085, 0.09, 0.09, fill=c)
    s.rect(x + w / 2 - 1.3, y + 0.06, 2.6, 0.14, fill=INK if dark else 'F3F0E9', alpha=0.55, radius=0.07)
    s.text(x + w / 2 - 1.3, y + 0.06, 2.6, 0.14, 'nepthread · concept prototype', size=6, color=MUTED_D if dark else MUTED_L, align='c', anchor='m')
    s.image(file, x + 0.04, y + bar, w - 0.08, ih_in - 0.04, focus=focus, radius=0.06)
    return y + ih_in + bar


def phone(s, file, x, y, w, label, dark=True):
    sw = w - 0.1
    sh = sw * 844 / 390
    s.rect(x, y, w, sh + 0.1, fill='2A2D33', radius=0.24, name='Phone frame')
    s.image(file, x + 0.05, y + 0.05, sw, sh, radius=0.2)
    s.text(x, y + sh + 0.22, w, 0.22, label.upper(), size=8, color=MUTED_D if dark else MUTED_L, bold=True, spc=1.6, align='c')


def check_list(s, x, y, w, items, color, size=11.5, row=0.42, mark=ACCENT, line=None):
    for i, it in enumerate(items):
        yy = y + i * row
        s.oval(x, yy + 0.07, 0.13, 0.13, fill=mark)
        s.text(x + 0.27, yy, w - 0.27, row, it, size=size, color=color)
        if line:
            s.line(x, yy + row - 0.07, x + w, yy + row - 0.07, line, 0.5, alpha=0.18)


def build():
    S = []

    # 1 — Cover ---------------------------------------------------------
    s = Slide(INK)
    s.image('bg-contour.png', 0, 0, SW, SH, descr='Contour line texture')
    s.oval(7.5, 5.8, 5.2, 0.95, fill=ACCENT, alpha=0.08)
    s.oval(7.75, 5.95, 4.7, 0.65, line=BONE, lw=0.5, dash=True)
    s.image('j-a2.png', 7.1, 1.35, 3.5, 4.2, fit='contain', descr='Concept jersey, back view')
    s.image('j-a1.png', 8.85, 1.05, 4.2, 5.0, fit='contain', descr='Concept jersey, front view')
    s.image('mark.png', 0.6, 0.6, 0.5, 0.5, fit='contain', descr='Nepthread concept monogram')
    s.text(1.25, 0.6, 3.5, 0.3, 'NEPTHREAD', size=15, color=BONE, display=True, spc=-0.2)
    s.text(1.25, 0.9, 3.5, 0.2, 'SPORTSWEAR', size=7, color=MUTED_D, bold=True, spc=4)
    s.text(0.6, 1.75, 6, 0.25, 'WEBSITE & E-COMMERCE CONCEPT PROPOSAL', size=9.5, color=ACCENT, bold=True, spc=2.4)
    title(s, 0.6, 2.15, 7.0, 2.4, 'BUILT FOR\nTHE TEAM.', size=70)
    s.text(0.6, 4.55, 6.5, 0.5, 'Designed to perform.', size=26, color=ACCENT, display=True, spc=-0.4)
    s.text(0.6, 5.3, 5.6, 0.75, 'A premium digital flagship concept for Nepthread Sportswear, custom sports jerseys from Kalanki Chowk, Kathmandu.', size=13, color=MUTED_D, ls=1.1)
    s.text(0.6, 6.85, 6, 0.25, 'CONCEPT PROPOSAL  ·  DECEMBER 2026', size=8, color=MUTED_D, bold=True, spc=1.8)
    s.text(8.3, 6.85, 4.43, 0.25, 'CONCEPT VISUALS · ILLUSTRATIVE, NOT PRODUCT PHOTOS', size=7, color=MUTED_D, bold=True, spc=1.2, align='r')
    S.append(s)

    # 2 — Opportunity ---------------------------------------------------
    s = Slide(BONE); chrome(s, 2, '01 — The opportunity', dark=False)
    title(s, 0.6, 0.95, 7.6, 1.7, 'TURN INTEREST\nINTO TEAM ORDERS.', size=42, color=INK)
    s.text(8.45, 1.05, 4.28, 1.5, 'Custom sportswear is bought through conversation. A premium storefront can make that conversation easier to start, and give Nepthread a home base beyond social media.', size=13, color=MUTED_L, ls=1.15)
    cols = [('01', 'Custom kit is a conversation', 'Buyers want to see options, share logos, names and quantities, and talk to someone before they commit.'),
            ('02', 'Teams buy together', 'Clubs, schools, colleges and event organisers need a clear, credible path for bulk enquiries.'),
            ('03', 'Social builds awareness', 'Instagram, TikTok, Pinterest and X show the work. A dedicated site gives one place to browse, customise and enquire.')]
    for i, (n, h, b) in enumerate(cols):
        x = 0.6 + i * 4.143
        s.line(x, 3.05, x + 3.85, 3.05, INK, 1)
        s.text(x, 3.25, 1.2, 0.55, n, size=26, color='B35F00', display=True)
        s.text(x, 3.95, 3.85, 0.35, h, size=15, color=INK, bold=True)
        s.text(x, 4.38, 3.6, 1.0, b, size=11.5, color=MUTED_L, ls=1.15)
    s.rect(0.6, 5.6, 12.13, 1.12, fill=INK, radius=0.16)
    s.text(0.95, 5.8, 2.6, 0.22, 'PROJECT OBJECTIVE', size=8.5, color=ACCENT, bold=True, spc=2)
    s.text(0.95, 6.08, 9.0, 0.45, 'Make starting a team order the obvious next step.', size=17, color=BONE, bold=True)
    s.text(9.9, 5.8, 2.55, 0.72, 'Stated as objectives, not guaranteed outcomes.', size=9, color=MUTED_D, align='r', anchor='m')
    S.append(s)

    # 3 — Brand & audience ----------------------------------------------
    s = Slide(INK); chrome(s, 3, '02 — Brand & audience')
    title(s, 0.6, 0.95, 5.0, 1.7, 'WHO NEPTHREAD\nSERVES.', size=40)
    s.text(0.6, 2.9, 4.6, 0.22, 'WHAT NEPTHREAD OFFERS', size=8.5, color=MUTED_D, bold=True, spc=2)
    check_list(s, 0.6, 3.3, 4.6, ['Custom sports jerseys', 'Football jerseys', 'Cricket jerseys', 'Basketball jerseys', 'Jerseys for other sports', 'Sublimation printing', 'Bulk orders for teams and organisations'],
               BONE, size=12, row=0.47, line=BONE)
    cards = [('01', 'Sports teams & clubs', 'Match kits with names and numbers for every player in the squad.'),
             ('02', 'Schools & colleges', 'House colours, inter-college tournaments and sports-day kits.'),
             ('03', 'Event organisers', 'Tournament and event jerseys that carry the event’s branding.'),
             ('04', 'Organisations & groups', 'Corporate sports days, community teams and other custom jersey needs.')]
    for i, (n, h, b) in enumerate(cards):
        cx = 5.75 + (i % 2) * 3.52; cy = 0.95 + (i // 2) * 2.62
        s.rect(cx, cy, 3.38, 2.45, fill=GRAPH, radius=0.16, line='2A2D33')
        s.text(cx + 0.3, cy + 0.28, 1, 0.3, n, size=10, color=ACCENT, bold=True, spc=1.5)
        s.text(cx + 0.3, cy + 1.05, 2.8, 0.4, h, size=16, color=BONE, bold=True)
        s.text(cx + 0.3, cy + 1.5, 2.8, 0.8, b, size=11, color=MUTED_D, ls=1.15)
    s.text(5.75, 6.3, 6.98, 0.3, 'Kalanki Chowk, Kathmandu  ·  +977 9702671264  ·  nepthreadsportswear@gmail.com', size=10, color=MUTED_D, align='r')
    S.append(s)

    # 4 — Creative direction --------------------------------------------
    s = Slide(BONE); chrome(s, 4, '03 — Creative direction', dark=False)
    title(s, 0.6, 0.95, 5.8, 0.75, 'THE TEAM THREAD.', size=40, color=INK)
    s.text(0.6, 1.8, 5.6, 1.2, 'A jersey is the thread that ties a team together. The system pairs editorial sportswear typography with Nepal-rooted patterns and dimensional jersey staging.', size=12.5, color=MUTED_L, ls=1.15)
    sw = [(INK, 'Ink', '#0D0E10'), (GRAPH, 'Graphite', '#15171B'), (BONE, 'Bone', '#F3F0E9'), (ACCENT, 'Marigold', '#FF9F1C'), (CRIMSON, 'Rhododendron', '#C8102E')]
    for i, (c, n, hx) in enumerate(sw):
        x = 0.6 + i * 1.13
        s.rect(x, 3.1, 1.0, 1.15, fill=c, radius=0.12, line='C9C2B3' if c == BONE else None)
        s.text(x, 4.35, 1.1, 0.22, n, size=9.5, color=INK, bold=True)
        s.text(x, 4.58, 1.1, 0.2, hx, size=8, color=MUTED_L)
    s.text(0.6, 4.95, 5.6, 0.2, 'Marigold is the single action colour. Rhododendron red appears only in jersey colourways.', size=9, color=MUTED_L)
    s.line(0.6, 5.35, 6.2, 5.35, INK, 0.5, alpha=0.2)
    s.text(0.6, 5.5, 5.6, 0.55, 'BUILT FOR THE TEAM.', size=28, color=INK, display=True, spc=-0.4)
    s.text(0.6, 6.12, 5.6, 0.6, 'Display: heavy italic, uppercase, tight tracking.  Body: clean humanist sans.  Prototype uses Noto Sans, bundled locally under the Open Font License.', size=9, color=MUTED_L, ls=1.15)
    s.rect(6.75, 0.6, 5.98, 6.15, fill=INK, radius=0.2)
    s.image('bg-contour.png', 6.75, 0.6, 5.98, 6.15, radius=0.2, focus=(0.6, 0.5))
    for i, (f, lbl, sub) in enumerate([('j-a1.png', 'Summit contour', 'Himalayan topo lines'), ('j-a2.png', 'Dhaka geometry', 'Traditional textile cue'), ('j-a4.png', 'Peaks skyline', 'Mountain hem print')]):
        x = 6.98 + i * 1.92
        s.image(f, x, 0.95, 1.75, 2.1, fit='contain', descr='Concept jersey — ' + lbl)
        s.text(x, 3.15, 1.8, 0.22, lbl, size=10, color=BONE, bold=True, align='c')
        s.text(x, 3.4, 1.8, 0.2, sub, size=8, color=MUTED_D, align='c')
    s.line(7.1, 3.9, 12.38, 3.9, BONE, 0.5, alpha=0.18)
    s.text(7.1, 4.08, 5, 0.22, '3D APPROACH', size=8.5, color=ACCENT, bold=True, spc=2)
    check_list(s, 7.1, 4.45, 5.3, ['Original SVG jerseys with modelled light, folds and mesh', 'Layered stage with depth and pointer-driven tilt', 'Front/back flip on product cards and kit builder', 'Labelled as concept visuals; no fake photography'], BONE, size=10.5, row=0.47)
    S.append(s)

    # 5 — Homepage concept ----------------------------------------------
    s = Slide(INK); chrome(s, 5, '04 — Homepage concept')
    title(s, 0.6, 0.95, 4.0, 1.6, 'A DIGITAL\nFLAGSHIP.', size=40)
    secs = ['Announcement & navigation', 'Cinematic hero', 'Shop by sport', 'Concept collection', 'Kit builder', 'Sublimation printing', 'Team & bulk orders', 'How it works', 'Contact', 'Footer']
    for i, t in enumerate(secs):
        yy = 2.75 + i * 0.4
        s.text(0.6, yy, 0.45, 0.3, '%02d' % (i + 1), size=10, color=ACCENT, bold=True)
        s.text(1.05, yy, 3.2, 0.3, t, size=11.5, color=BONE)
        s.line(0.6, yy + 0.33, 4.25, yy + 0.33, BONE, 0.5, alpha=0.12)
    end = browser(s, 'd-hero.jpg', 4.7, 0.62, 8.03)
    s.text(4.7, end + 0.12, 8.03, 0.22, 'Real screenshot of the prototype hero at 1440px. Jersey visuals are illustrative concepts.', size=8.5, color=MUTED_D)
    S.append(s)

    # 6 — Product discovery ---------------------------------------------
    s = Slide(BONE); chrome(s, 6, '05 — Product discovery', dark=False)
    title(s, 0.6, 0.95, 5.6, 1.6, 'SPORT FIRST.\nTHEN STYLE.', size=40, color=INK)
    s.text(6.83, 1.05, 5.9, 1.1, 'Visitors arrive with a sport in mind. The store mirrors that: choose a sport, browse example designs, then personalise or enquire.', size=13, color=MUTED_L, ls=1.15)
    browser(s, 'd-shop.jpg', 0.6, 2.35, 5.95, dark=False, h=3.35)
    browser(s, 'd-collection.jpg', 6.78, 2.35, 5.95, dark=False, h=3.35)
    s.text(0.6, 6.15, 5.95, 0.6, [[dict(t='Shop by sport  ', bold=True, color=INK), 'Four distinct entry points that jump to the collection pre-filtered.']], size=10, color=MUTED_L, ls=1.1)
    s.text(6.78, 6.15, 5.95, 0.6, [[dict(t='Concept collection  ', bold=True, color=INK), 'Working sport filter, back-view flip on hover, Customize and Enquire on every card. Price on enquiry.']], size=10, color=MUTED_L, ls=1.1)
    S.append(s)

    # 7 — Customization journey -----------------------------------------
    s = Slide(INK); chrome(s, 7, '06 — Customization journey')
    title(s, 0.6, 0.95, 5.0, 1.6, 'FROM IDEA\nTO ENQUIRY.', size=40)
    steps = [('01', 'Sport & style', 'Football, cricket, basketball or other sports, each with its own silhouette.'),
             ('02', 'Colours & print', '12 colours and 7 sublimation print directions, previewed live.'),
             ('03', 'Names & numbers', 'Team name, player name, number and crest placement, front and back.'),
             ('04', 'Review & enquire', 'A summary is pre-filled into WhatsApp or email for the Nepthread team.')]
    for i, (n, h, b) in enumerate(steps):
        yy = 2.72 + i * 0.98
        s.text(0.6, yy, 0.7, 0.45, n, size=20, color=ACCENT, display=True)
        s.text(1.35, yy + 0.02, 3.9, 0.3, h, size=13, color=BONE, bold=True)
        s.text(1.35, yy + 0.34, 3.9, 0.55, b, size=10, color=MUTED_D, ls=1.1)
    end = browser(s, 'd-custom.jpg', 5.75, 0.62, 6.98)
    flow = ['Visitor builds a kit', 'Pre-filled WhatsApp / email', 'Design discussed', 'Order confirmed']
    fw = 1.56; gap = (6.98 - 4 * fw) / 3
    for i, t in enumerate(flow):
        x = 5.75 + i * (fw + gap)
        s.rect(x, end + 0.25, fw, 0.5, fill=ACCENT if i == 0 else GRAPH, radius=0.25, line=None if i == 0 else '3A3D44')
        s.text(x + 0.08, end + 0.25, fw - 0.16, 0.5, t, size=8.5, color=INK if i == 0 else BONE, bold=True, align='c', anchor='m')
        if i < 3:
            s.line(x + fw + 0.03, end + 0.5, x + fw + gap - 0.03, end + 0.5, ACCENT, 1)
    s.text(5.75, end + 0.88, 6.98, 0.22, 'The preview is an illustrative concept, not a production proof. Final design, fabric and details are confirmed with the team.', size=8.5, color=MUTED_D)
    S.append(s)

    # 8 — Team & bulk orders --------------------------------------------
    s = Slide(BONE); chrome(s, 8, '07 — Team & bulk orders', dark=False)
    title(s, 0.6, 0.95, 5.4, 1.6, 'KIT OUT THE\nWHOLE SQUAD.', size=40, color=INK)
    segs = [('Sports teams & clubs', 'Matching kits with names and numbers for every player.'),
            ('Schools & colleges', 'House colours, tournaments and sports days.'),
            ('Events & organisations', 'Tournament and event kits with your branding.')]
    for i, (h, b) in enumerate(segs):
        yy = 2.75 + i * 0.78
        s.line(0.6, yy, 5.6, yy, INK, 0.5, alpha=0.25)
        s.text(0.6, yy + 0.13, 5, 0.3, h, size=13.5, color=INK, bold=True)
        s.text(0.6, yy + 0.43, 5, 0.3, b, size=10.5, color=MUTED_L)
    s.text(0.6, 5.25, 5, 0.22, 'THE ENQUIRY CAPTURES', size=8.5, color='B35F00', bold=True, spc=2)
    chips = ['Team / organisation', 'Type', 'Sport', 'Approx. quantity', 'Needed by', 'Contact']
    cx, cy = 0.6, 5.6
    for c in chips:
        w = 0.25 + len(c) * 0.075
        if cx + w > 5.7:
            cx, cy = 0.6, cy + 0.42
        s.rect(cx, cy, w, 0.32, fill=BONE2, radius=0.16)
        s.text(cx, cy, w, 0.32, c, size=8.5, color=INK, bold=True, align='c', anchor='m')
        cx += w + 0.1
    end = browser(s, 'd-team.jpg', 6.3, 0.62, 6.43, dark=False)
    check_list(s, 6.3, end + 0.25, 6.43, ['Validated form opens a pre-filled WhatsApp message or email',
                                         'Checklist helps buyers prepare sizes, names and logo files',
                                         'No data is stored; a backend or CRM is a future integration'], INK, size=10.5, row=0.4, mark=INK)
    S.append(s)

    # 9 — Mobile ---------------------------------------------------------
    s = Slide(INK); chrome(s, 9, '08 — Mobile experience')
    title(s, 0.6, 0.95, 4.2, 1.6, 'BUILT FOR\nTHE THUMB.', size=40)
    s.text(0.6, 2.7, 3.9, 1.3, 'Team captains and organisers often coordinate on their phones. Every section reflows for small screens, with full-width actions and WhatsApp one tap away.', size=11.5, color=MUTED_D, ls=1.15)
    check_list(s, 0.6, 4.2, 3.95, ['Slide-in menu and enquiry list', 'Full-width, touch-sized controls', 'Kit builder: preview first, then steps', 'Checked at 320 to 1920px with no sideways scroll'], BONE, size=10.5, row=0.47)
    for i, (f, l) in enumerate([('m-hero.jpg', 'Hero'), ('m-shop.jpg', 'Shop by sport'), ('m-custom.jpg', 'Kit builder'), ('m-menu.jpg', 'Menu')]):
        phone(s, f, 4.62 + i * 2.04, 0.62, 1.92, l)
    s.text(4.62, 5.45, 8.11, 0.3, 'Real screenshots of the prototype at a 390 × 844 px phone viewport.', size=9, color=MUTED_D, align='c')
    S.append(s)

    # 10 — Capabilities --------------------------------------------------
    s = Slide(BONE); chrome(s, 10, '09 — E-commerce capabilities', dark=False)
    title(s, 0.6, 0.95, 9, 1.4, 'WHAT WORKS TODAY.\nWHAT COMES NEXT.', size=36, color=INK)
    s.rect(0.6, 2.55, 5.95, 4.2, fill=INK, radius=0.18)
    s.text(0.95, 2.85, 5.3, 0.25, 'WORKING IN THE PROTOTYPE', size=9, color=ACCENT, bold=True, spc=2)
    check_list(s, 0.95, 3.3, 5.3, ['Sport filter on the concept collection', 'Search across demo products and sections', 'Enquiry list with quantities, saved in the browser',
                                   'Kit builder with live preview and front/back flip', 'Pre-filled WhatsApp and email enquiries', 'Bulk order form with validation',
                                   'Mobile menu, dialogs and keyboard navigation', 'Reduced-motion support; runs fully offline'], BONE, size=10.5, row=0.41)
    s.rect(6.78, 2.55, 5.95, 4.2, fill=BONE2, radius=0.18, line='CFC8B9')
    s.text(7.13, 2.85, 5.3, 0.25, 'CONCEPT / FUTURE INTEGRATION', size=9, color=INK, bold=True, spc=2)
    items = ['Online checkout and payment gateway', 'Real product catalogue, pricing and stock', 'Customer accounts and order history', 'Order tracking and production status',
             'Enquiry backend (CRM or email routing)', 'Content management for products and pages', 'Analytics and conversion tracking', 'Size guide, fabric details and policies']
    for i, it in enumerate(items):
        yy = 3.3 + i * 0.41
        s.oval(7.13, yy + 0.07, 0.13, 0.13, line=INK, lw=1)
        s.text(7.4, yy, 5.1, 0.41, it, size=10.5, color=INK)
    S.append(s)

    # 11 — Next steps ----------------------------------------------------
    s = Slide(INK); chrome(s, 11, '10 — Recommended next steps')
    title(s, 0.6, 0.95, 6, 1.6, 'WHAT WE NEED\nTO GO LIVE.', size=40)
    s.text(7.4, 1.05, 5.33, 1.2, 'The concept is ready for review. These inputs from Nepthread turn it into a real store. None of them are assumed in the prototype.', size=12, color=MUTED_D, ls=1.15)
    cards = [('Brand assets', 'Official logo files, brand colours and any existing guidelines.'),
             ('Real imagery', 'Product and team photography (with permission) to replace concept visuals.'),
             ('Product range', 'Confirmed product types, fabrics, sizes, fits and customisation options.'),
             ('Pricing & ordering', 'Pricing approach, minimum quantities and how quotes are shared.'),
             ('Policies', 'Delivery, payment, returns or exchanges, and privacy wording.'),
             ('Technical choices', 'Platform, domain, hosting, payment gateway and who updates content.')]
    for i, (h, b) in enumerate(cards):
        cx = 0.6 + (i % 3) * 4.115; cy = 2.6 + (i // 3) * 1.68
        s.rect(cx, cy, 3.9, 1.52, fill=GRAPH, radius=0.14, line='2A2D33')
        s.text(cx + 0.28, cy + 0.22, 0.6, 0.3, '%02d' % (i + 1), size=10, color=ACCENT, bold=True)
        s.text(cx + 0.28, cy + 0.5, 3.4, 0.3, h, size=13.5, color=BONE, bold=True)
        s.text(cx + 0.28, cy + 0.85, 3.4, 0.6, b, size=10, color=MUTED_D, ls=1.1)
    phases = ['1  Confirm content & assets', '2  Refine design with real content', '3  Build & integrate', '4  Test & launch']
    pw = 2.85; g = (12.13 - 4 * pw) / 3
    for i, p in enumerate(phases):
        x = 0.6 + i * (pw + g)
        s.rect(x, 6.05, pw, 0.5, fill=ACCENT if i == 0 else None, radius=0.25, line=None if i == 0 else '4A4D55')
        s.text(x, 6.05, pw, 0.5, p, size=10, color=INK if i == 0 else BONE, bold=True, align='c', anchor='m')
        if i < 3:
            s.line(x + pw + 0.04, 6.3, x + pw + g - 0.04, 6.3, ACCENT, 1)
    S.append(s)

    # 12 — Closing -------------------------------------------------------
    s = Slide(INK)
    s.image('bg-contour.png', 0, 0, SW, SH)
    s.oval(8.7, 4.45, 4.3, 0.6, fill=ACCENT, alpha=0.10)
    s.image('j-a3.png', 8.5, 1.15, 2.6, 3.4, fit='contain', descr='Concept cricket jersey')
    s.image('j-a5.png', 10.2, 1.55, 2.7, 3.9, fit='contain', descr='Concept basketball jersey')
    s.image('mark.png', 0.6, 0.6, 0.5, 0.5, fit='contain')
    s.text(1.25, 0.6, 3.5, 0.3, 'NEPTHREAD', size=15, color=BONE, display=True, spc=-0.2)
    s.text(1.25, 0.9, 3.5, 0.2, 'SPORTSWEAR', size=7, color=MUTED_D, bold=True, spc=4)
    title(s, 0.6, 1.65, 8, 2.1, "LET'S MAKE YOUR\nTEAM'S KIT.", size=54, accent_last=ACCENT)
    s.text(0.6, 3.85, 7, 0.45, 'Built for the team. Designed to perform.', size=18, color=BONE, display=True)
    cols = [('WHATSAPP / CALL', [[dict(t='+977 9702671264', link='https://wa.me/9779702671264')]]),
            ('EMAIL', [[dict(t='nepthreadsportswear@gmail.com', link='mailto:nepthreadsportswear@gmail.com')]]),
            ('VISIT', ['Kalanki Chowk', 'Kathmandu, Nepal']),
            ('FOLLOW', [[dict(t='Instagram  @nepthreadsportswear', link='https://www.instagram.com/nepthreadsportswear/')],
                        [dict(t='TikTok  @nepthreadsports', link='https://tiktok.com/@nepthreadsports')],
                        [dict(t='Pinterest  NepthreadSportsWear', link='https://pinterest.com/NepthreadSportsWear')],
                        [dict(t='X  @nepthreadsports', link='https://x.com/nepthreadsports')]])]
    xs = [0.6, 3.15, 6.25, 8.55]; ws = [2.4, 2.95, 2.1, 4.18]
    s.line(0.6, 4.85, 12.73, 4.85, BONE, 0.5, alpha=0.18)
    for (h, lines), x, w in zip(cols, xs, ws):
        s.text(x, 5.05, w, 0.22, h, size=8, color=ACCENT, bold=True, spc=2)
        s.text(x, 5.38, w, 1.3, lines, size=11, color=BONE, ls=1.25)
    s.text(0.6, 6.95, 12.13, 0.25, 'Prototype: website/index.html opens offline in any modern browser. All product visuals are illustrative concepts.', size=8, color=MUTED_D)
    S.append(s)
    return S


if __name__ == '__main__':
    slides = build()
    assert len(slides) == TOTAL
    os.makedirs(os.path.join(PRES, 'source'), exist_ok=True)
    write_pptx(slides, os.path.join(PRES, 'Nepthread-Website-Concept.pptx'))
    write_html(slides, os.path.join(PRES, 'source', 'deck.html'))
    print('ok', len(slides), 'slides')
