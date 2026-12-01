"""Download exact product variants and photos for the offline catalog."""
import io
from collect_catalog import *
from PIL import Image, ImageOps

def main():
    data=json.loads((ROOT/'data/catalog.json').read_text(encoding='utf-8'))
    research={x['id']:x for x in json.loads((CACHE/'collected.json').read_text(encoding='utf-8'))}
    bhz=json.loads((CACHE/'bhz-index.json').read_text(encoding='utf-8'))
    s=get('https://bhzshop.ru/catalog/grunty-torfa/?PAGEN_1=2')
    for a in s.select('a[href]'):
        if a.select_one('.product-tile__title'):
            bhz.append({'name':text(a.select_one('.product-tile__title')),'url':urljoin('https://bhzshop.ru',a['href']),'image':urljoin('https://bhzshop.ru',a.select_one('img')['src'])})
    keys=['для рассады','для голубики','для цветов','для гераниевых','для цитрусовых','для примулы','для роз, бегоний','Субстрат для орхидей','для хвойных','для пальм','Аммофос','Азофоска','Суперфосфат','Карбамид','Сульфат калия','для петуний','для роз"','для газонов','для ягодных','для яблонь']
    def collect(p):
        out={'id':p['id']}
        try:
            cat=p['category_id'];r=research[p['id']]
            if cat=='semena':
                match=r['matches'][0]
                if p['id']=='semena-10':match=next(x for x in r['matches'] if x['name']=='Морковь Нантская 4 2г')
                url=match['url'];s=get(url)
                out.update(name=match['name'],price=text(s.select_one('[itemprop=price]')),image=urljoin(url,s.select_one('img[itemprop=image]')['src']),description=text(s.select_one('.main-inner__description')))
                props={}
                for tr in s.select('tr'):
                    cells=tr.select('td')
                    if len(cells)==2: props[text(cells[0]).rstrip(':')]=text(cells[1])
                out['specs']=props
            elif cat in ['grunty','udobreniya']:
                idx=(0 if cat=='grunty' else 10)+int(p['id'][-2:])-1
                key=keys[idx].lower().rstrip('"');matches=[x for x in bhz if key in x['name'].lower() and ('/akvarin-garden/' in x['url'] if idx>=15 else True)]
                if p['id']=='udobreniya-05':matches=[x for x in matches if 'гранулированный' not in x['name']]
                m=matches[0];url=m['url'];s=get(url)
                out.update(name=m['name'],image=m['image'],variants=[text(x) for x in s.select('.js-detail-filling')])
                out['offers']=[]
                for x in s.select('.js-detail-filling'):
                    pack=x.select_one('.js-detail-packing');info=x.select_one('.product-pack__info')
                    if info and pack: out['offers'].append({'unit':text(info.select_one('.product-pack__name')),'price':text(info.select_one('.product-pack__value')),'minimum':pack.get('data-value')})
                def norm(v):return v.replace('1.0','1').replace(',','.').replace(' ','')
                selected=next(x for x in s.select('.js-detail-filling') if norm(p['specification']) in norm(text(x.select_one('.product-pack__name'))))
                gallery=s.select_one('a[data-fancybox="gallery-'+selected['data-offer']+'"]')
                if gallery:out['image']=urljoin(url,gallery['href'])
                out['body']=text(s.select_one('main') or s)[-23000:]
            else:
                url=r.get('url') or 'https://palisad-russia.ru/product/lejka-sadovaja-5-l-plastmassovaja-rossija-67510/'
                s=get(url);im=s.select_one('#img-current_picture');desc=s.select_one('.cpt_product_description')
                out.update(price=r.get('price') or '233',image=urljoin(url,im['src']),description=text(desc))
                props={}
                for tr in desc.select('tr') if desc else []:
                    cells=tr.select('td')
                    if len(cells)==2:props[text(cells[0])]=text(cells[1])
                out['specs']=props
            out['url']=url
            dest=ROOT/'site/assets/products'/f"{p['id']}.webp"
            dest.parent.mkdir(exist_ok=True)
            if not dest.exists() or cat in ['grunty','udobreniya']:
                response=requests.get(out['image'],timeout=60);response.raise_for_status()
                img=ImageOps.exif_transpose(Image.open(io.BytesIO(response.content))).convert('RGBA')
                white=Image.new('RGBA',img.size,'white');white.alpha_composite(img);img=white.convert('RGB')
                img.thumbnail((800,800));img.save(dest,'WEBP',quality=88)
            out['local_image']='assets/products/'+dest.name
        except Exception as e:out['error']=str(e)
        print(out['id'],out.get('error','ok'),flush=True)
        return out
    result=list(ThreadPoolExecutor(8).map(collect,data['products']))
    (CACHE/'details.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')

if __name__=='__main__':main()
