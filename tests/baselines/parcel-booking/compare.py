import json, re, sys
before_dir, after_dir, case = sys.argv[1], sys.argv[2], sys.argv[3]
IDS = {'senderId','receiverId','destinationId','pickupLocationId','chargeAgentUserId','parcelId','relatedStaffId'}
def strip(o):
    if isinstance(o, dict): return {k: ('<id>' if k in IDS and o[k] else strip(v)) for k, v in o.items()}
    if isinstance(o, list): return [strip(x) for x in o]
    return o
def load(d):
    calls = json.load(open(f'{d}/{case}-calls.json'))
    out = []
    for c in calls:
        if c['url'] == '/v1/customers': continue
        b = c['body']
        try: b = json.loads(b)
        except Exception: pass
        if c['url'].endswith('sticker-prints'): b = {k: v for k, v in b.items() if k == 'copies'}
        out.append((c['method'], c['url'], c['status'], strip(b)))
    pay = sorted([x for x in out if 'collect-sender' in x[1]], key=lambda x: json.dumps(x[3], sort_keys=True))
    rest = [x for x in out if 'collect-sender' not in x[1]]
    return rest + pay
b, a = load(before_dir), load(after_dir)
# payments sorted by amount since parcel ids differ
if b == a: print(case, 'REQUESTS IDENTICAL', len(a))
else:
    print(case, 'REQUESTS DIFFER')
    for x, y in zip(b, a):
        if x != y: print('  before:', x); print('  after: ', y)
    if len(b) != len(a): print('  counts', len(b), len(a))
import glob, os
def norm(html, codes):
    for c in codes: html = html.replace(c, '<code>')
    html = re.sub(r'QR-[A-Z0-9]+', 'QR-<code>', html)
    html = re.sub(r'\d{1,2}/\d{1,2}/\d{2,4},? ?\d{1,2}:\d{2}(:\d{2})?( ?[AP]M)?', '<datetime>', html)
    html = re.sub(r'\d{4}-\d{2}-\d{2}T[\d:.]+Z?', '<iso>', html)
    html = re.sub(r'\b\d{1,2} [A-Z][a-z]{2} \d{4}(,? \d{1,2}:\d{2}( ?[AP]M)?)?', '<date>', html)
    html = re.sub(r'<svg[^>]*>.*?</svg>', '<svg/>', html, flags=re.S)
    html = re.sub(r'(id|for|aria-[a-z]+)="[^"]*:r[0-9a-z]+:[^"]*"', r'\1="<rid>"', html)
    return html
def codes(d):
    out = []
    for c in json.load(open(f'{d}/{case}-calls.json')):
        if c['url'].endswith('sticker-prints'):
            j = json.loads(c['body']); out += [j['bookingCode'], j['trackingCode']]
    return out
bp = sorted(glob.glob(f'{before_dir}/{case}-print-*.html')); ap = sorted(glob.glob(f'{after_dir}/{case}-print-*.html'))
cb, ca = codes(before_dir), codes(after_dir)
for x, y in zip(bp, ap):
    nx, ny = norm(open(x).read(), cb), norm(open(y).read(), ca)
    if nx == ny: print(' ', os.path.basename(x), 'PRINT IDENTICAL after normalising')
    else:
        import difflib
        d = [l for l in difflib.unified_diff(re.split(r'(?=<)', nx), re.split(r'(?=<)', ny), lineterm='', n=0) if l[:1] in '+-' and not l.startswith(('+++','---'))]
        print(' ', os.path.basename(x), 'PRINT DIFFERS', len(d), 'lines'); [print('   ', l[:200]) for l in d[:12]]
if len(bp) != len(ap): print('  print counts', len(bp), len(ap))
