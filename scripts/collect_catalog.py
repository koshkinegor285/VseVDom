"""Collect public product pages into a local research cache; never publish prices as store prices."""
import json, re, hashlib
from pathlib import Path
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / 'data' / 'research'
CACHE.mkdir(exist_ok=True)
def get(url):
    path = CACHE / (hashlib.sha256(url.encode()).hexdigest()[:20] + '.html')
    if not path.exists():
        r = requests.get(url, timeout=60, headers={'User-Agent':'Mozilla/5.0'})
        r.raise_for_status()
        path.write_text(r.content.decode('utf-8', errors='replace'), encoding='utf-8')
    return BeautifulSoup(path.read_text(encoding='utf-8'), 'html.parser')

def text(node):
    return node.get_text(' ',strip=True) if node else ''

def main():
    data=json.loads((ROOT/'data/catalog.json').read_text(encoding='utf-8'))
    pal=get('https://palisad-russia.ru/pricelist/')
    rows={text(tr.select_one('.sc-price-code')).replace('PL-',''):tr for tr in pal.select('tr') if tr.select_one('.sc-price-code')}
    bhz=[]
    for cat in ['grunty-torfa','traditsionnye-udobreniya','akvarin-garden']:
        s=get('https://bhzshop.ru/catalog/'+cat+'/')
        for a in s.select('a[href]'):
            if a.select_one('.product-tile__title'):
                bhz.append({'name':text(a.select_one('.product-tile__title')), 'url':urljoin('https://bhzshop.ru',a['href']), 'price':text(a.select_one('.product-tile__price')),'image':urljoin('https://bhzshop.ru',a.select_one('img')['src']), 'summary':text(a.select_one('.product-tile__text'))})
    (CACHE/'bhz-index.json').write_text(json.dumps(bhz,ensure_ascii=False,indent=2),encoding='utf-8')
    def collect(p):
        out={'id':p['id']}
        try:
            if p['category_id'] in ['instrumenty','prochee']:
                tr=rows[str(p['manufacturer_article'])];a=tr.select_one('a');url=urljoin('https://palisad-russia.ru',a['href']);s=get(url)
                out.update(url=url,name=text(a),price=text(tr.select_one('.sc-price-price')))
                imgs=[dict(x.attrs) for x in s.select('img') if '/product' in x.get('src','') or '/wa-data/' in x.get('src','')]
                out.update(images=imgs, details=[text(x) for x in s.select('#product-description, .product-description, .features, #product-features')],meta=[dict(x.attrs) for x in s.select('meta[property],meta[itemprop]')])
            elif p['category_id']=='semena':
                s=get('https://ailita-shop.ru/search/index.php?q='+requests.utils.quote(p['name']))
                links=[]
                for a in s.select('a[href]'):
                    if '/catalog/semena/' in a['href'] and len(a['href'].strip('/').split('/'))>=5 and text(a):
                        links.append({'name':text(a),'url':urljoin('https://ailita-shop.ru',a['href'])})
                out['matches']=list({x['url']:x for x in links}.values())
            else:
                out['matches']=bhz
        except Exception as e: out['error']=str(e)
        print(out['id'], 'error' if 'error' in out else 'ok',flush=True)
        return out
    result=list(ThreadPoolExecutor(8).map(collect,data['products']))
    (CACHE/'collected.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')

if __name__=='__main__':main()
