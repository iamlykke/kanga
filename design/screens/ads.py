"""Builds ads.html: where ads go in the RuStore build. Run: python3 design/screens/ads.py"""
import json, os
here = os.path.dirname(os.path.abspath(__file__))
nm = '../../node_modules'
G = json.load(open(f'{here}/{nm}/@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json'))
ic = lambda n, s=22, c='': f'<i style="font-size:{s}px;{"color:"+c if c else ""}">&#{G[n]};</i>'
C = {'teal': ('#BFEBD9', '#0A5C47', '#198663'), 'amber': ('#F7DFB4', '#6F4108', '#A56814'), 'pink': ('#F7D3E0', '#8A2C4C', '#C24C73'),
     'violet': ('#DEDBFB', '#3C3489', '#534AB7'), 'blue': ('#CDE2F8', '#124F8C', '#3078C1'), 'coral': ('#F7D5C8', '#8A3418', '#C5522C')}

AD = f'''<div class="card ad"><div class="pic">{ic('headphones', 44, '#124F8C')}</div>
<div class="adt"><small>Реклама · example.ru</small><b>Наушники с доставкой завтра</b><small>Скидка на первый заказ</small></div></div>'''

def status(): return f'<div class="status"><span>9:41</span><span>{ic("signal",16)}{ic("wifi",16)}{ic("battery",16)}</span></div>'
def tabs():
    t = [('receipt-text', 'Траты'), ('wallet-outline', 'Кошельки'), ('repeat', 'Регулярные'), ('account-multiple-outline', 'Долги')]
    return '<div class="tabs"><div class="bar">' + ''.join(f'<div class="tab{" on" if i == 0 else ""}">{ic(n)}<span>{l}</span></div>' for i, (n, l) in enumerate(t)) + f'</div><div class="fab">{ic("plus", 28)}</div></div>'
def row(i, col, name, sub, amt):
    return f'<div class="row"><div class="tile" style="background:{C[col][0]};color:{C[col][1]}">{ic(i)}</div><div class="g"><div class="n">{name}</div><div class="s">{sub}</div></div><div class="a">−{amt} <em>₽</em></div></div>'
def day(d, s, *rows): return f'<div class="day"><b>{d}</b><span>−{s} ₽</span></div>' + '<div class="rows">' + ''.join(rows) + '</div>'
def cat(i, col, n, a, p):
    return f'<div class="cat"><div class="round" style="background:{C[col][0]};color:{C[col][1]}">{ic(i, 20)}</div><div class="g"><div class="n">{n}</div><div class="s">{a} ₽</div></div><span class="pct" style="background:{C[col][0]};color:{C[col][1]}">{p} %</span></div>'

HEAD = f'<div class="head"><h1>Декабрь {ic("chevron-down", 22, "#5F5D58")}</h1><div class="hb">{ic("chart-line")}</div><div class="hb">{ic("cog-outline")}</div></div>'
HERO = '<div class="hero"><small>Потрачено в декабре</small><div class="big">48 650 <em>₽</em></div></div>'
CATS = '<div class="sec"><b>Куда ушли деньги</b><span>Все</span></div><div class="card cats">' + cat('home-outline', 'amber', 'Аренда', '28 000', 58) + cat('cart-outline', 'teal', 'Еда', '12 430', 26) + cat('shopping-outline', 'pink', 'Покупки', '5 190', 11) + '</div>'
D1 = day('Сегодня', '1 240', row('cart-outline', 'teal', 'Продукты', 'Еда · Карта', '890'), row('car-outline', 'blue', 'Такси', 'Транспорт · Карта', '350'))
D2 = day('Вчера', '2 699', row('play-circle-outline', 'violet', 'Музыка', 'Подписки · Карта', '299'), row('shopping-outline', 'pink', 'Подарок', 'Покупки · Наличные', '2 400'))
D3 = day('19 декабря', '1 545', row('coffee-outline', 'coral', 'Обед', 'Кафе · Карта', '640'), row('cart-outline', 'teal', 'Продукты', 'Еда · Карта', '840'), row('car-outline', 'blue', 'Метро', 'Транспорт · Карта', '65'))

def donut(parts):
    r, w, L, off, out = 46, 18, 2 * 3.14159 * 46, 0, ''
    for col, p in parts:
        out += f'<circle cx="60" cy="60" r="{r}" fill="none" stroke="{C[col][2]}" stroke-width="{w}" stroke-dasharray="{L*p/100-2} {L}" stroke-dashoffset="{-L*off/100}" transform="rotate(-90 60 60)"/>'
        off += p
    return f'<svg width="120" height="120">{out}</svg>'
leg = [('amber', 'Аренда', 58), ('teal', 'Еда', 26), ('pink', 'Покупки', 11), ('blue', 'Транспорт', 5)]
BARS = '<div class="bars">' + ''.join(f'<div><p><s style="height:{a}px;background:#1B6B3F"></s><s style="height:{b}px;background:#A84620"></s></p><small>{m}</small></div>' for m, a, b in (('июл', 92, 78), ('авг', 92, 96), ('сен', 100, 70), ('окт', 92, 74), ('ноя', 110, 88), ('дек', 104, 56))) + '</div>'
STATS = f'''<div class="hero" style="height:190px;margin-bottom:24px"></div><div class="card pad"><h3>По месяцам</h3>{BARS}<div class="ln"><span>{'<u style="background:#1B6B3F"></u>'}Пришло</span><b style="color:#1B6B3F">+510 000 ₽</b></div><div class="ln"><span><u style="background:#A84620"></u>Ушло</span><b>−402 300 ₽</b></div><div class="ln"><span>Отложено</span><b style="color:#1B6B3F">+107 700 ₽</b></div></div>
<div class="card pad"><h3>Куда ушли деньги</h3><div class="dr"><div class="dn">{donut([(c, p) for c, _, p in leg])}<div><b>402 300</b><small>RUB</small></div></div><div class="lg">{''.join(f'<div class="ln f"><span><u style="background:{C[c][2]}"></u>{n}</span><b>{p} %</b></div>' for c, n, p in leg)}</div></div></div>
<div class="avg"><div class="card"><small>В среднем за месяц</small><b>67 050 ₽</b></div><div class="card"><small>В среднем за день</small><b>2 210 ₽</b></div></div>'''

def phone(cap, body, nav=True, bottom=False):
    return f'<section><div class="phone">{status()}<div class="view{" bottom" if bottom else ""}{"" if nav else " nonav"}"><div class="in">{body}</div></div>{tabs() if nav else ""}</div><p>{cap}</p></section>'

CSS = '''*{box-sizing:border-box;margin:0;outline:none}
body{font:400 15px/21px O;background:#D9D7D2;color:#1A1917;padding:40px;display:flex;gap:40px;width:max-content}
i{font:normal 22px/1 M;display:inline-block}em{font-style:normal;color:#6B6964;font-weight:500;font-size:13px}
section p{font:600 18px/24px O;text-align:center;padding-top:18px}
.phone{width:412px;height:892px;background:#F5F5F3;border-radius:40px;overflow:hidden;position:relative;display:flex;flex-direction:column}
.status{height:44px;padding:0 24px;display:flex;justify-content:space-between;align-items:center;font:600 14px O;flex:none}
.status span{display:flex;gap:4px;align-items:center}
.view{flex:1;overflow:hidden;padding:0 20px;display:flex;flex-direction:column}.view.bottom{justify-content:flex-end}.nonav{padding-bottom:32px}.in{flex:none}
.head{display:flex;gap:10px;align-items:center;padding:4px 0 24px}.head h1{flex:1;font:700 28px/34px O;letter-spacing:-.5px;display:flex;gap:8px;align-items:center}
.hb{width:44px;height:44px;border-radius:22px;background:#fff;display:grid;place-items:center}
.hero{background:#1A1917;color:#fff;border-radius:28px;padding:22px 22px 18px}.hero small{font-size:13px;color:#A8A59E}.big{font:700 48px/60px O;letter-spacing:-1.5px}.big em{font-size:24px;color:#A8A59E;letter-spacing:0}
.sec{display:flex;justify-content:space-between;padding:24px 0 12px;font:600 17px/22px O}.sec span{font:500 15px/22px O;color:#A84620}
.card{background:#fff;border-radius:22px}.cats{padding:4px 16px}.cat{display:flex;gap:12px;align-items:center;padding:11px 0}.cat+.cat{border-top:1px solid #EBEAE6}
.round{width:38px;height:38px;border-radius:19px;display:grid;place-items:center}.g{flex:1;min-width:0}.n{font:500 16px/21px O}.s{font:400 13px/18px O;color:#5F5D58}
.pct{font:600 13px/18px O;border-radius:99px;padding:5px 10px}
.day{display:flex;justify-content:space-between;padding:20px 0 12px;font:400 13px/18px O;color:#5F5D58}.day b{font-weight:600}
.rows{display:grid;gap:8px}.row{display:flex;gap:14px;align-items:center;padding:6px 0}.tile{width:46px;height:46px;border-radius:16px;display:grid;place-items:center}.a{font:600 16px O}
.ad{display:flex;gap:14px;align-items:center;padding:12px;height:112px}.pic{width:88px;height:88px;border-radius:12px;background:#CDE2F8;display:grid;place-items:center;flex:none}
.adt{display:grid;gap:4px;min-width:0}.adt small{font-size:12px;line-height:16px;color:#6B6964}.adt b{font:600 16px/21px O}
.tabs{display:flex;gap:10px;padding:8px 16px 20px;align-items:center;flex:none}.bar{flex:1;height:60px;border-radius:30px;background:#fff;border:1px solid #DEDCD7;display:flex;padding:6px;box-shadow:0 6px 16px rgba(26,25,23,.08)}
.tab{flex:1;display:grid;place-items:center;align-content:center;gap:2px;border-radius:24px;color:#5F5D58;font:500 10px/13px O}.on{background:#FBE9E1;color:#A84620;font-weight:600}
.fab{width:60px;height:60px;border-radius:30px;background:#A84620;color:#fff;display:grid;place-items:center;box-shadow:0 6px 12px rgba(168,70,32,.35)}
.pad{padding:18px;margin-bottom:24px;display:grid;gap:10px}.pad h3{font:600 17px/22px O}.ln{display:flex;justify-content:space-between;gap:8px}.ln span{color:#5F5D58;display:flex;gap:6px;align-items:center}.ln b{font-weight:700}.f{font-size:13px}.f span{color:#1A1917}.f b{font-weight:600}
section .bars p{padding:0;display:flex;gap:4px;align-items:flex-end;justify-content:center}.bars{display:grid;grid-template-columns:repeat(6,1fr);align-items:end;padding:4px 0 6px;border-bottom:1px solid #DEDCD7;margin-bottom:4px}.bars s{width:12px;border-radius:4px}.bars small{display:block;text-align:center;font-size:12px;line-height:22px;color:#5F5D58}
u{width:8px;height:8px;border-radius:4px;flex:none}.dr{display:flex;gap:18px}.lg{flex:1;display:grid;gap:8px;align-content:start;padding-top:4px}
.dn{position:relative;width:120px;height:120px}.dn div{position:absolute;inset:0;display:grid;place-content:center;text-align:center}.dn b{font:700 14px/18px O}.dn small{font-size:12px;line-height:14px;color:#5F5D58}
.avg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:24px}.avg .card{padding:14px;border-radius:20px;display:grid;gap:4px}.avg small{font-size:12px;line-height:16px;color:#5F5D58}.avg b{font:700 16px/21px O}'''
F = f'{nm}/@expo-google-fonts/onest'
faces = ''.join(f'@font-face{{font-family:O;font-weight:{w};src:url({F}/{n}/Onest_{n}.ttf)}}' for w, n in ((400, '400Regular'), (500, '500Medium'), (600, '600SemiBold'), (700, '700Bold')))
faces += f'@font-face{{font-family:M;src:url({nm}/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf)}}'
gap = '<div style="height:20px"></div>'
html = ('<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>Реклама в RuStore</title><style>' + faces + CSS + '</style><body>'
  + phone('А. Главная: в ленте, после второго дня', CATS + D1 + D2 + gap + AD + D3)
  + phone('Б. Главная: сразу под категориями', HEAD + HERO + CATS + gap + AD + D1 + D2)
  + phone('Статистика: в самом низу', STATS + AD, nav=False, bottom=True) + '</body></html>')
open(f'{here}/ads.html', 'w').write(html)
