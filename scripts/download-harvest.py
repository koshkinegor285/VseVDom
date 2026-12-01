import io,json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests
from PIL import Image,ImageOps,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
sources={
'tomato-1':'https://images.unsplash.com/photo-1741517287377-3fdbd87ac5f2?auto=format&w=1400&q=88',
'tomato-2':'https://images.unsplash.com/photo-1671528443617-26b1ecebb66f?auto=format&w=1400&q=88',
'cucumber-1':'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&w=1400&q=88',
'cucumber-2':'https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&w=1400&q=88',
'pepper':'https://elnougarden.com/cdn/shop/products/pimiento-enano-ornamental-capsicum-annuum-7268750_1200x1200.jpg?v=1767955148',
'dill':'https://www.harrisfarm.com.au/cdn/shop/products/dill_herb_resized_d8dcac31-d998-468e-a586-036881e393e6.jpeg?v=1568670414',
'radish-round':'https://images.unsplash.com/photo-1589753014594-0676c69bbcbe?auto=format&w=1400&q=88',
'radish-long':'https://www.esklep.legutko.com.pl/img/cms/BLOG%202024/DSC_3030-scaled-1.jpg',
'carrot':'https://images.unsplash.com/photo-1447175008436-054170c2e979?auto=format&w=1400&q=88',
}
folder=ROOT/'site/assets/harvest';folder.mkdir(exist_ok=True)
def get(kv):
 name,url=kv;r=requests.get(url,timeout=60);r.raise_for_status();im=ImageOps.exif_transpose(Image.open(io.BytesIO(r.content))).convert('RGBA');white=Image.new('RGBA',im.size,'white');white.alpha_composite(im);im=white.convert('RGB');im.thumbnail((1400,1400));im.save(folder/(name+'.webp'),'WEBP',quality=90);return name
print(list(ThreadPoolExecutor(5).map(get,sources.items())))
(ROOT/'data/research/harvest-sources.json').write_text(json.dumps(sources,indent=2),encoding='utf-8')
canvas=Image.new('RGB',(1000,3*230),'#eee');draw=ImageDraw.Draw(canvas)
for i,name in enumerate(sources):
 im=Image.open(folder/(name+'.webp'));im.thumbnail((320,200));x=(i%3)*333;y=(i//3)*230;canvas.paste(im,(x+(333-im.width)//2,y));draw.text((x+10,y+205),name,fill='black')
canvas.save(ROOT/'screenshots/harvest-selected.jpg')
