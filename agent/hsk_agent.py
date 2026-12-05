#!/usr/bin/env python3
"""HSK Buddy — Agent hỗ trợ xây dựng dữ liệu (chạy cục bộ, miễn phí).

Không cần API trả phí. Chỉ dùng Python 3 (thư viện chuẩn). Công cụ tuỳ chọn:
  - tesseract (OCR, miễn phí)            → lệnh `extract`
  - Ollama + mô hình mở chạy trên máy    → lệnh `generate --llm`

Quy trình:  extract → (người dùng biên tập) → generate → validate → review (duyệt) → bump → commit/push
Agent KHÔNG BAO GIỜ tự ghi câu chưa duyệt vào ngân hàng chính thức (data/hskN/exercises.json).

Ví dụ:
  python agent/hsk_agent.py validate --level 1
  python agent/hsk_agent.py generate --level 1 --kind fill --count 20
  python agent/hsk_agent.py generate --level 1 --llm --model qwen2.5:7b --lesson 5 --count 10
  python agent/hsk_agent.py review --level 1
  python agent/hsk_agent.py bump
  python agent/hsk_agent.py extract --pdf giao_trinh.pdf --pages 17-20
"""
import argparse, json, os, random, re, shutil, subprocess, sys, unicodedata, urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
OUT = Path(__file__).resolve().parent / 'output'
HAN = re.compile(r'[一-鿿]')
NAME_CHARS = set('李文王一飞小语刘明白佳月杨同乐雪安妮')  # tên nhân vật trong giáo trình


def load(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))


def save(p, obj):
    Path(p).parent.mkdir(parents=True, exist_ok=True)
    Path(p).write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding='utf-8')


def norm(s):
    return re.sub(r'[\s。，？！、：；“”—.,?!]', '', unicodedata.normalize('NFKC', str(s))).lower()


def level_dir(level):
    d = DATA / f'hsk{level}'
    if not d.exists():
        sys.exit(f'Không có thư mục {d}')
    return d


def allowed_chars(level):
    chars = set(NAME_CHARS)
    for lv in range(1, level + 1):
        p = DATA / f'hsk{lv}' / 'vocabulary.json'
        if p.exists():
            for it in load(p)['items']:
                chars |= set(it['hanzi'])
    return chars


# ------------------------------------------------------------------ validate
def cmd_validate(a):
    d = level_dir(a.level)
    problems, warnings = [], []
    ok_chars = allowed_chars(a.level)

    vocab = load(d / 'vocabulary.json')['items']
    seen = {}
    for it in vocab:
        for f in ('id', 'hanzi', 'pinyin', 'lessons', 'meaning_vi'):
            if not it.get(f):
                problems.append(f'vocabulary {it.get("id")}: thiếu trường {f}')
        key = (it['hanzi'], it['pinyin'])
        if key in seen:
            problems.append(f'vocabulary: trùng {it["hanzi"]} ({it["id"]} và {seen[key]})')
        seen[key] = it['id']
        if not it.get('verified', {}).get('meaning_vi'):
            warnings.append(f'vocabulary {it["id"]} {it["hanzi"]}: nghĩa tiếng Việt chưa duyệt')

    def scope(text, where):
        bad = sorted({c for c in text if HAN.match(c) and c not in ok_chars})
        if bad:
            problems.append(f'{where}: chữ ngoài phạm vi HSK {a.level}: {"".join(bad)}')

    ex = load(d / 'exercises.json')
    texts = {}
    for q in ex.get('items', []):
        where = f'exercises {q.get("id")}'
        for f in ('id', 'skill', 'type', 'prompt', 'options', 'answer'):
            if q.get(f) in (None, '', []):
                problems.append(f'{where}: thiếu {f}')
        if q.get('options') and q.get('answer') not in q['options']:
            problems.append(f'{where}: đáp án không nằm trong lựa chọn')
        if q.get('options') and len(set(map(norm, q['options']))) != len(q['options']):
            problems.append(f'{where}: có lựa chọn trùng nhau')
        if not q.get('explanation'):
            warnings.append(f'{where}: thiếu giải thích')
        scope(q.get('prompt', '') + ''.join(q.get('options', [])), where)
        k = norm(q.get('prompt', '')) + '|' + norm(q.get('answer', ''))
        if k in texts and q.get('skill') != 'grammar':
            problems.append(f'{where}: trùng với {texts[k]}')
        texts[k] = q.get('id')
    for s in ex.get('sentences', []):
        scope(s['zh'], f'sentence {s["id"]}')
    for r in ex.get('reading', []):
        scope(r['text'], f'reading {r["id"]}')
    for g in load(d / 'grammar.json')['items']:
        for e in g.get('examples', []):
            scope(e['zh'], f'grammar {g["id"]}')

    # trùng gần giống giữa các câu (khác nhau ≤ 1 ký tự)
    sents = [(s['id'], norm(s['zh'])) for s in ex.get('sentences', [])]
    for i in range(len(sents)):
        for j in range(i + 1, len(sents)):
            a1, b1 = sents[i][1], sents[j][1]
            if a1 == b1 or (abs(len(a1) - len(b1)) <= 1 and sum(x != y for x, y in zip(a1, b1)) + abs(len(a1) - len(b1)) <= 1):
                warnings.append(f'câu gần trùng: {sents[i][0]} ~ {sents[j][0]}')

    draft = sum(1 for q in ex.get('items', []) if (q.get('review') or {}).get('status') != 'approved')
    report = [f'# Báo cáo kiểm tra dữ liệu HSK {a.level} — {datetime.now():%Y-%m-%d %H:%M}', '',
              f'- Mục từ: {len(vocab)}', f'- Câu hỏi biên soạn: {len(ex.get("items", []))} (chưa duyệt: {draft})',
              f'- Lỗi: **{len(problems)}**', f'- Cảnh báo: {len(warnings)}', '', '## Lỗi'] + [f'- {p}' for p in problems] + \
             ['', '## Cảnh báo (tối đa 200)'] + [f'- {w}' for w in warnings[:200]]
    OUT.mkdir(exist_ok=True)
    (OUT / f'report_hsk{a.level}.md').write_text('\n'.join(report), encoding='utf-8')
    print(f'Lỗi: {len(problems)} · Cảnh báo: {len(warnings)} → {OUT / f"report_hsk{a.level}.md"}')
    for p in problems[:20]:
        print('  ✗', p)
    return 1 if problems else 0


# ------------------------------------------------------------------ generate
def cmd_generate(a):
    d = level_dir(a.level)
    vocab = [v for v in load(d / 'vocabulary.json')['items'] if not v.get('proper_noun')]
    ex = load(d / 'exercises.json')
    existing = {norm(q['prompt']) for q in ex.get('items', [])}
    drafts_path = OUT / f'exercises_hsk{a.level}.draft.json'
    drafts = load(drafts_path) if drafts_path.exists() else []
    existing |= {norm(q['prompt']) for q in drafts}
    new = []

    if a.llm:
        new = llm_sentences(a, vocab)
    else:
        sents = [s for s in ex.get('sentences', []) if not a.lesson or s['lesson'] == a.lesson]
        random.shuffle(sents)
        by_hz = {v['hanzi']: v for v in vocab}
        for s in sents:
            if len(new) >= a.count:
                break
            cands = [t for t in s['tokens'] if t in by_hz]
            if not cands:
                continue
            w = random.choice(cands)
            pos = by_hz[w]['pos']
            dist = [v['hanzi'] for v in vocab if v['hanzi'] != w and set(v['pos']) & set(pos) and v['hanzi'] not in s['zh']]
            if len(dist) < 2:
                continue
            prompt = s['zh'].replace(w, '＿＿', 1)
            if norm(prompt) in existing:
                continue
            existing.add(norm(prompt))
            opts = random.sample(dist, 2) + [w]
            random.shuffle(opts)
            new.append({'id': f'hsk{a.level}-auto-{datetime.now():%y%m%d%H%M%S}-{len(new):03d}', 'skill': 'sentence', 'type': 'fill',
                        'lesson': s['lesson'], 'difficulty': 2, 'prompt': prompt, 'options': opts, 'answer': w,
                        'explanation': f'{s["zh"]} ({s["pinyin"]}) — {s["vi"]}', 'origin': 'generated-agent',
                        'review': {'status': 'draft', 'author': 'agent (template)'}})
    drafts += new
    save(drafts_path, drafts)
    print(f'Đã thêm {len(new)} câu nháp → {drafts_path}  (tổng nháp: {len(drafts)})')
    print('Tiếp theo: python agent/hsk_agent.py review --level', a.level)


def llm_sentences(a, vocab):
    """Gọi mô hình chạy CỤC BỘ qua Ollama (http://localhost:11434). Không dùng dịch vụ trả phí."""
    words = [v for v in vocab if not a.lesson or a.lesson in v['lessons']]
    wl = '、'.join(v['hanzi'] for v in words)
    prompt = (f'Bạn là giáo viên tiếng Trung. Chỉ dùng các từ sau (HSK {a.level}): {wl}. '
              f'Viết {a.count} câu tiếng Trung ngắn, tự nhiên, mỗi câu kèm nghĩa tiếng Việt. '
              'Trả về JSON dạng [{"zh": "...", "vi": "..."}], không giải thích thêm.')
    body = json.dumps({'model': a.model, 'prompt': prompt, 'stream': False, 'format': 'json'}).encode()
    try:
        req = urllib.request.Request('http://localhost:11434/api/generate', data=body, headers={'Content-Type': 'application/json'})
        resp = json.loads(urllib.request.urlopen(req, timeout=300).read())
        data = json.loads(resp.get('response', '[]'))
        if isinstance(data, dict):
            data = next((v for v in data.values() if isinstance(v, list)), [])
    except Exception as e:
        sys.exit(f'Không gọi được Ollama ({e}). Cài miễn phí tại https://ollama.com rồi chạy: ollama pull {a.model}')
    ok = allowed_chars(a.level)
    out = []
    for k, s in enumerate(data):
        zh, vi = str(s.get('zh', '')).strip(), str(s.get('vi', '')).strip()
        bad = sorted({c for c in zh if HAN.match(c) and c not in ok})
        out.append({'id': f'hsk{a.level}-llm-{datetime.now():%y%m%d%H%M%S}-{k:03d}', 'skill': 'sentence', 'type': 'sentence',
                    'lesson': a.lesson, 'zh': zh, 'vi': vi, 'prompt': zh, 'options': [], 'answer': zh,
                    'out_of_scope': ''.join(bad) or None, 'origin': f'llm:{a.model}',
                    'review': {'status': 'draft', 'author': f'ollama {a.model}'}})
    print(f'Mô hình trả về {len(out)} câu; {sum(1 for x in out if x["out_of_scope"])} câu có chữ ngoài phạm vi (cần sửa khi duyệt).')
    return out


# ------------------------------------------------------------------ review
def cmd_review(a):
    d = level_dir(a.level)
    drafts_path = OUT / f'exercises_hsk{a.level}.draft.json'
    if not drafts_path.exists():
        sys.exit('Chưa có câu nháp. Chạy lệnh generate trước.')
    drafts = load(drafts_path)
    ex_path = d / 'exercises.json'
    ex = load(ex_path)
    keep, approved = [], 0
    print('Duyệt từng câu: [a] duyệt · [r] bỏ · [s] để sau · [q] thoát\n')
    for i, q in enumerate(drafts):
        if q.get('type') == 'sentence':
            print(f'({i + 1}/{len(drafts)}) Câu ví dụ (LLM): {q["zh"]} — {q["vi"]}')
            if q.get('out_of_scope'):
                print('   ⚠ Chữ ngoài phạm vi:', q['out_of_scope'])
        else:
            print(f'({i + 1}/{len(drafts)}) {q["prompt"]}\n   Lựa chọn: {" / ".join(q["options"])}\n   Đáp án: {q["answer"]}\n   Giải thích: {q.get("explanation", "")}')
        ch = 'a' if a.yes else input('   → ').strip().lower()
        if ch == 'q':
            keep += drafts[i:]
            break
        if ch == 'a' and not q.get('out_of_scope'):
            q['review'] = {'status': 'approved', 'by': 'user', 'at': datetime.now().isoformat(timespec='seconds')}
            if q.get('type') == 'sentence':
                ex.setdefault('sentences', []).append({'id': q['id'], 'lesson': q.get('lesson'), 'zh': q['zh'], 'pinyin': q.get('pinyin', ''),
                                                       'vi': q['vi'], 'tokens': [], 'review': q['review']})
            else:
                ex.setdefault('items', []).append(q)
            approved += 1
        elif ch == 's' or (ch == 'a' and q.get('out_of_scope')):
            keep.append(q)
        print()
    shutil.copy(ex_path, OUT / f'exercises_hsk{a.level}.backup.json')
    ex['count'] = len(ex.get('items', []))
    save(ex_path, ex)
    save(drafts_path, keep)
    print(f'Đã duyệt {approved} câu vào {ex_path}. Còn {len(keep)} câu nháp. Bản sao lưu: {OUT}')
    if approved:
        print('Nhớ chạy: python agent/hsk_agent.py bump  (tăng phiên bản dữ liệu) rồi commit/push lên GitHub.')


# ------------------------------------------------------------------ bump
def cmd_bump(a):
    p = DATA / 'manifest.json'
    m = load(p)
    v = m['data_version']
    nums = re.findall(r'\d+', v)
    nums = [int(x) for x in nums[:3]] + [0] * (3 - len(nums[:3]))
    nums[2] += 1
    suffix = '-draft' if 'draft' in v and not a.release else ''
    m['data_version'] = f'{nums[0]}.{nums[1]}.{nums[2]}{suffix}'
    m['updated_at'] = datetime.now().astimezone().isoformat(timespec='seconds')
    for lv in m['levels']:
        folder = DATA / lv['path'].replace('data/', '')
        for key, f in lv.get('files', {}).items():
            fp = folder / f['file']
            if fp.exists():
                obj = load(fp)
                if isinstance(obj, dict) and 'items' in obj and 'count' in f:
                    f['count'] = len(obj['items']) + (len(obj.get('sentences', [])) if key == 'exercises' else 0)
    save(p, m)
    print(f'Phiên bản dữ liệu: {v} → {m["data_version"]}')


# ------------------------------------------------------------------ extract
def cmd_extract(a):
    if not shutil.which('tesseract') or not shutil.which('pdftoppm'):
        sys.exit('Cần cài miễn phí: tesseract-ocr (kèm gói chi_sim) và poppler (pdftoppm).')
    first, last = (int(x) for x in a.pages.split('-'))
    out = OUT / 'ocr'
    out.mkdir(parents=True, exist_ok=True)
    for pg in range(first, last + 1):
        img = out / f'p{pg:03d}'
        subprocess.run(['pdftoppm', '-r', '300', '-png', '-singlefile', '-f', str(pg), '-l', str(pg), a.pdf, str(img)], check=True)
        subprocess.run(['tesseract', f'{img}.png', str(out / f'p{pg:03d}'), '-l', 'chi_sim+eng+vie'], check=True, capture_output=True)
        os.remove(f'{img}.png')
        print('OCR trang', pg, '→', out / f'p{pg:03d}.txt')
    print('Lưu ý: OCR có thể sai (nhất là nền màu). Luôn đối chiếu với sách trước khi đưa vào dữ liệu.')


def main():
    ap = argparse.ArgumentParser(description='HSK Buddy — Agent dữ liệu (chạy cục bộ, miễn phí)')
    sub = ap.add_subparsers(dest='cmd', required=True)
    v = sub.add_parser('validate', help='Kiểm tra cấu trúc, trùng lặp, phạm vi từ vựng, đáp án')
    v.add_argument('--level', type=int, default=1)
    g = sub.add_parser('generate', help='Tạo câu hỏi nháp (mẫu có sẵn, hoặc --llm dùng Ollama cục bộ)')
    g.add_argument('--level', type=int, default=1)
    g.add_argument('--lesson', type=int)
    g.add_argument('--count', type=int, default=10)
    g.add_argument('--kind', default='fill')
    g.add_argument('--llm', action='store_true')
    g.add_argument('--model', default='qwen2.5:7b')
    r = sub.add_parser('review', help='Duyệt câu nháp và đưa câu đã duyệt vào ngân hàng chính thức')
    r.add_argument('--level', type=int, default=1)
    r.add_argument('--yes', action='store_true', help='(cẩn thận) duyệt tất cả câu không có lỗi phạm vi')
    b = sub.add_parser('bump', help='Tăng data_version trong manifest.json và cập nhật số lượng')
    b.add_argument('--release', action='store_true', help='bỏ hậu tố -draft')
    e = sub.add_parser('extract', help='OCR trang PDF giáo trình (tesseract) để hỗ trợ trích xuất')
    e.add_argument('--pdf', required=True)
    e.add_argument('--pages', required=True, help='ví dụ 17-20')
    a = ap.parse_args()
    sys.exit({'validate': cmd_validate, 'generate': cmd_generate, 'review': cmd_review, 'bump': cmd_bump, 'extract': cmd_extract}[a.cmd](a) or 0)


if __name__ == '__main__':
    main()
