# 書体の切り出し。画面で使う文字だけを抜いて assets/ に置く。 python3 tools/font.py <元の書体の置き場>
# 数字だけは Dela Gothic One（Potta One の 7 は「ク」に見える）。
# 元：Google Fonts の Potta One・Dela Gothic One・M PLUS Rounded 1c（どれも SIL Open Font License。assets/OFL.txt）
import pathlib, subprocess, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1])
text = ''.join(p.read_text(encoding='utf8') for p in [*root.glob('src/**/*.js'), root / 'index.html', root / 'style.css'])
chars = ''.join(sorted(set(text) | set('0123456789.,×+-＋－％%！？「」（）、。・…〜ーabcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ 万億兆京垓')))
(root / 'assets').mkdir(exist_ok=True)
tmp = src / 'chars.txt'; tmp.write_text(chars, encoding='utf8')
num = '0123456789.,×+-%'
for f, out in [('PottaOne-Regular.ttf', 'potta.woff2'), ('DelaGothicOne-Regular.ttf', 'num.woff2'), ('MPLUSRounded1c-Bold.ttf', 'mplus.woff2')]:
    tmp.write_text(num if out == 'num.woff2' else chars, encoding='utf8')
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(src / f), f'--text-file={tmp}', '--flavor=woff2', f'--output-file={root / "assets" / out}', '--layout-features=*', '--no-hinting'], check=True)
    print(out, (root / 'assets' / out).stat().st_size // 1024, 'KB', len(chars), '字')
