"""Обновляет данные и оригинальные иллюстрации для локальной главной страницы."""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
ASSETS = SITE / 'assets'
ASSETS.mkdir(parents=True, exist_ok=True)
(SITE / 'data').mkdir(exist_ok=True)
# Это локальный макет: publish=false в исходных данных сохраняется.
shutil.copy2(ROOT / 'data' / 'catalog.json', SITE / 'data' / 'catalog.json')

HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 300"><defs>
<linearGradient id="paper" x2="1" y2="1"><stop stop-color="#fdfbf4"/><stop offset="1" stop-color="#e1dbc7"/></linearGradient>
<linearGradient id="pot" x2="1"><stop stop-color="#b55937"/><stop offset=".5" stop-color="#d88c62"/><stop offset="1" stop-color="#a95031"/></linearGradient>
<linearGradient id="leaf" x2="1" y2="1"><stop stop-color="#74904a"/><stop offset="1" stop-color="#354b2c"/></linearGradient>
<linearGradient id="red" x2="1" y2="1"><stop stop-color="#dd543d"/><stop offset="1" stop-color="#a3291c"/></linearGradient>
<linearGradient id="metal" x2="1"><stop stop-color="#aeb5af"/><stop offset=".5" stop-color="#e8ece6"/><stop offset="1" stop-color="#8d9890"/></linearGradient>
<filter id="shadow" x="-40%" y="-30%" width="190%" height="190%"><feDropShadow dx="2" dy="7" stdDeviation="5" flood-color="#23311f" flood-opacity=".12"/></filter>
</defs>'''
ART = {
    'semena': '''<ellipse cx="267" cy="265" rx="173" ry="13" fill="#dfe2d7"/>
<g transform="translate(119 34) rotate(-12 105 115)" filter="url(#shadow)"><rect width="149" height="209" rx="4" fill="url(#paper)"/><path d="M0 0h149v36H0Z" fill="#49633b"/><path d="M16 17h57M16 25h39" stroke="#e1e9d8" stroke-width="3"/><rect x="14" y="49" width="121" height="121" rx="2" fill="#dce4ca"/><circle cx="74" cy="110" r="39" fill="url(#red)"/><path d="m74 71 8 18 18-11-9 22 17 4-25 5-9-17-10 15-20-4 18-9-5-17 17 8Z" fill="#48623b"/><path d="M77 83q1-18 11-27" stroke="#46613b" stroke-width="5" fill="none"/><path d="M18 185h90m-90 9h60" stroke="#9b9e8a" stroke-width="3"/></g>
<g transform="translate(275 58) rotate(13 64 96)" filter="url(#shadow)"><rect width="125" height="182" rx="4" fill="url(#paper)"/><path d="M0 0h125v32H0Z" fill="#a75132"/><path d="M15 16h52" stroke="#f0e2d4" stroke-width="3"/><rect x="12" y="43" width="101" height="99" rx="2" fill="#e6dfc7"/><path d="m58 67 26 15-45 54Z" fill="#df8b36"/><path d="m69 76 8-29m-8 29 24-19m-24 19-4-26" stroke="#557348" stroke-width="5" stroke-linecap="round"/><path d="m57 89 9 5m-17 8 9 5" stroke="#bc642e" stroke-width="2"/><path d="M16 158h85m-85 9h52" stroke="#9b9e8a" stroke-width="3"/></g><g fill="#a99869"><ellipse cx="142" cy="268" rx="8" ry="4" transform="rotate(-20 142 268)"/><ellipse cx="160" cy="257" rx="7" ry="4"/><ellipse cx="385" cy="260" rx="8" ry="4"/><ellipse cx="401" cy="270" rx="7" ry="4"/></g>''',
    'grunty': '''<ellipse cx="258" cy="265" rx="161" ry="12" fill="#dfe2d7"/>
<g transform="translate(105 69) rotate(-7 83 92)" filter="url(#shadow)"><path d="M12 0h133l14 171q-75 22-159 0Z" fill="#4b6242"/><path d="M12 0h133l3 27H9Z" fill="#354a30"/><path d="M17 51h126l7 104q-65 13-141 0Z" fill="url(#paper)"/><path d="M36 72h78m-78 12h51" stroke="#7f8968" stroke-width="4"/><path d="M35 128q32-33 91-8v22H35Z" fill="#5b4636"/><g fill="#8a7152"><circle cx="66" cy="126" r="3"/><circle cx="98" cy="129" r="2"/><circle cx="80" cy="139" r="3"/></g><path d="M82 124V98m0 14c-17 0-22-9-23-18 15-1 23 5 23 18Zm0-5c0-16 9-22 22-22 0 14-8 22-22 22Z" fill="url(#leaf)" stroke="#4b623a" stroke-width="2"/></g>
<g filter="url(#shadow)"><path d="m294 185 13 67q44 16 83 0l14-67Z" fill="url(#pot)"/><rect x="286" y="174" width="126" height="25" rx="4" fill="#c57951"/><ellipse cx="349" cy="176" rx="57" ry="9" fill="#4b3b2e"/><path d="M349 179V81m0 53q-57 7-64-47 51-5 64 47Zm1-29q1-50 47-49 5 39-47 49Zm-1 51q26-48 59-27-12 37-59 27Z" fill="url(#leaf)" stroke="#526947" stroke-width="3"/><path d="m349 134-39-29m40-1 28-29m-28 79 35-18" stroke="#a8b57c" stroke-width="1.5"/></g>''',
    'udobreniya': '''<ellipse cx="267" cy="265" rx="161" ry="12" fill="#dfe2d7"/>
<g transform="translate(118 53) rotate(-8 84 100)" filter="url(#shadow)"><path d="M9 10h139l9 183q-75 17-153 0Z" fill="url(#paper)"/><path d="M9 10h139l2 31H8Z" fill="#4c673e"/><path d="M19 54h121v108H19Z" fill="#d9e2c7"/><path d="M34 73h79m-79 12h48" stroke="#667c50" stroke-width="4"/><path d="M78 151v-43m0 25q-31-1-31-28 29-3 31 28Zm0-9q1-26 30-28 4 25-30 28Z" fill="url(#leaf)"/><path d="M24 180h105" stroke="#a5a991" stroke-width="3"/></g>
<g transform="translate(281 62) rotate(8 57 90)" filter="url(#shadow)"><rect x="25" y="2" width="64" height="23" rx="3" fill="#355236"/><path d="M28 25h58v20q24 10 24 36v108q-51 17-102 0V81q0-26 20-36Z" fill="#e1e7db"/><path d="M8 95h102v74H8Z" fill="#a7b78a"/><path d="M27 111h60m-60 11h43" stroke="#46613a" stroke-width="4"/><path d="M57 159v-27m0 17q-20 1-23-18 22-3 23 18Zm0-7q1-19 22-18-1 18-22 18Z" fill="#4a643c"/></g><g fill="#c4b79b"><circle cx="372" cy="261" r="4"/><circle cx="390" cy="269" r="3"/><circle cx="406" cy="258" r="4"/><circle cx="383" cy="253" r="3"/></g>''',
    'instrumenty': '''<ellipse cx="264" cy="265" rx="156" ry="12" fill="#dfe2d7"/>
<g transform="translate(143 17) rotate(-27 83 135)" filter="url(#shadow)"><rect x="65" y="8" width="34" height="112" rx="15" fill="#986c44"/><path d="M75 26v63" stroke="#bd9363" stroke-width="4" stroke-linecap="round"/><circle cx="82" cy="25" r="5" fill="#5c4c36"/><path d="M68 116h28l18 57q1 51-32 89-33-38-32-89Z" fill="url(#metal)"/><path d="M82 137v105" stroke="#b5bfb4" stroke-width="2"/></g>
<g transform="translate(289 8) rotate(24 43 139)" filter="url(#shadow)"><rect x="28" y="9" width="33" height="133" rx="15" fill="#4a6540"/><circle cx="44" cy="26" r="5" fill="#b5c29d"/><path d="M44 145v58m-35-38v59q0 17 35 17t35-17v-59M9 214h70" stroke="url(#metal)" stroke-width="13" fill="none" stroke-linecap="round"/></g>''',
    'prochee': '''<ellipse cx="264" cy="265" rx="160" ry="12" fill="#dfe2d7"/>
<g filter="url(#shadow)"><path d="M282 115q53-35 77 5t-31 70" stroke="#6c8561" stroke-width="15" fill="none"/><path d="M174 127h153l13 114q-79 30-177 0Z" fill="#77926a"/><ellipse cx="250" cy="128" rx="77" ry="18" fill="#91a581"/><ellipse cx="250" cy="128" rx="40" ry="10" fill="#435c3e"/><path d="m170 167-52-43-13 12 61 74" fill="#77926a"/><path d="m115 121-22-16-18 19 23 19Z" fill="#4f6c48"/><path d="m87 121-29-31" stroke="#839b76" stroke-width="4" stroke-linecap="round"/><path d="M184 156v65" stroke="#92a681" stroke-width="5" stroke-linecap="round"/></g>
<g fill="none" stroke="#9eb2ad" stroke-width="3" stroke-linecap="round"><path d="m60 109-8 9m15-1-8 9m1-24-9 6"/></g><path d="M374 259v-83m0 46q-30-2-34-31 32-1 34 31Zm0-18q0-33 31-40 7 28-31 40Z" fill="url(#leaf)" stroke="#536b44" stroke-width="2"/>''',
}
for name, content in ART.items():
    (ASSETS / f'{name}.svg').write_text(HEAD + content + '</svg>\n', encoding='utf-8')
catalog = json.loads((SITE / 'data/catalog.json').read_text(encoding='utf-8'))
(ASSETS / 'catalog-data.js').write_text('window.vseVDomCatalog = ' + json.dumps(catalog, ensure_ascii=False) + ';\n', encoding='utf-8')
print(f"Site assets ready: 5 illustrations, {len(catalog['products'])} catalog entries.")
