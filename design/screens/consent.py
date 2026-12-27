"""Builds consent.html: asking to personalise ads in the RuStore build. Run: python3 design/screens/consent.py"""
from ads import HEAD, HERO, CATS, D1, CSS, faces, here, ic, phone, tabs

SHEET = '''<div class="scrim"></div><div class="sheet"><h2>Подбирать рекламу по&nbsp;вашим интересам?</h2>
<p>В&nbsp;бесплатной Канге есть реклама. Если откажетесь от подбора, она останется, а&nbsp;рекламная сеть узнает о&nbsp;вашем отказе. Выбор можно изменить в&nbsp;настройках.</p>
<p>Ваши кошельки, траты и&nbsp;суммы рекламная сеть не&nbsp;получит.</p>
<p>Для показа любой рекламы ей нужны данные об&nbsp;устройстве. Нажимая любую из&nbsp;кнопок, вы соглашаетесь их передать. Подробнее в&nbsp;<a>политике конфиденциальности</a>.</p>
<div class="btn">Подбирать по интересам</div><div class="btn txt">Не подбирать</div></div>'''

def srow(i, l, right='', hint=''):
    h = f'<div class="s">{hint}</div>' if hint else ''
    return f'<div class="sr">{ic(i, 22, "#5F5D58")}<div class="g"><div class="n" style="font-weight:400">{l}</div>{h}</div>{right}</div>'
OPEN = ic('open-in-new', 18, '#6B6964')
SET = (f'<div class="head">{ic("arrow-left", 24)}<h1 style="font-size:20px;letter-spacing:0">Настройки</h1></div>'
  '<div class="gt">Реклама</div><div class="card">'
  + srow('bullhorn-outline', 'Реклама по интересам', '<div class="sw"><b></b></div>', 'Если выключить, реклама останется, а рекламная сеть узнает о вашем отказе')
  + '</div><div class="gt">О приложении</div><div class="card">'
  + srow('swap-horizontal', 'Курсы валют', '<span class="s">ExchangeRate-API</span>' + OPEN)
  + srow('shield-lock-outline', 'Политика конфиденциальности', OPEN)
  + srow('information-outline', 'Версия', '<span class="s">1.2.0</span>') + '</div>')

X = '''.phone .scrim{position:absolute;inset:0;background:rgba(26,25,23,.45)}.sheet{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:28px 28px 0 0;padding:28px 24px 18px;display:grid;gap:12px}
section .sheet h2{font:700 24px/30px O;letter-spacing:-.3px}section .sheet p{font:400 15px/21px O;text-align:left;padding:0;color:#1A1917}
.btn{height:54px;border-radius:27px;background:#A84620;color:#fff;font:600 16px O;display:grid;place-items:center;margin-top:8px}.btn.txt{background:none;color:#A84620;margin:-12px 0 0;height:44px}
.sheet small{font-size:13px;line-height:20px;color:#5F5D58;text-align:center}.sheet a{color:#A84620}
.gt{font:500 13px/18px O;color:#5F5D58;padding:20px 4px 8px}.sr{display:flex;gap:12px;align-items:center;min-height:56px;padding:10px 16px}
.sw{width:46px;height:28px;border-radius:14px;background:#A84620;padding:3px}.sw b{display:block;width:22px;height:22px;border-radius:11px;background:#fff;margin-left:18px}'''
ask = phone('Вопрос: один раз, после первой траты', HEAD + HERO + CATS + D1).replace('</div><p>', SHEET + '</div><p>', 1)
if SHEET not in ask: raise SystemExit('sheet not placed')
html = ('<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>Реклама по интересам</title><style>' + faces + CSS + X + '</style><body>'
  + ask + phone('Настройки: передумать в любой момент', SET, nav=False) + '</body></html>')
open(f'{here}/consent.html', 'w').write(html)
