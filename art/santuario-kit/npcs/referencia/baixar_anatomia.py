"""Opcional: baixa somente dados CC0, da revisão fixa, para recriar anatomia_cc0.json.gz.
python baixar_anatomia.py /pasta/ativos-cc0
"""
from pathlib import Path
import urllib.request,sys,concurrent.futures
p=Path(__file__).resolve().parent;rev=(p/'REVISAO.txt').read_text().strip()
out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
base='makehuman/data/targets/'
files=['makehuman/data/3dobjs/base.obj','LICENSE.ASSETS.md','LICENSE.md']
files += [base+'macrodetails/'+x+'.target' for x in ['caucasian-female-young','caucasian-male-young','universal-female-young-averagemuscle-minweight','universal-male-young-maxmuscle-averageweight']]
files += [base+'head/'+x+'.target' for x in ['head-oval','head-square','head-age-incr']]
files += [base+'chin/'+x+'.target' for x in ['chin-width-decr','chin-width-incr','chin-prominent-incr']]
files += [base+'mouth/'+x+'.target' for x in ['mouth-angles-up','mouth-upperlip-volume-incr','mouth-lowerlip-volume-incr']]
files += [base+'cheek/'+x+'.target' for x in ['l-cheek-bones-incr','r-cheek-bones-incr']]
files += [base+'expression/units/caucasian/mouth-corner-puller.target']
def fetch(f):
 data=urllib.request.urlopen('https://raw.githubusercontent.com/makehumancommunity/makehuman/'+rev+'/'+f,timeout=30).read()
 (out/Path(f).name).write_bytes(data)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:list(ex.map(fetch,files))
print('Ativos anatômicos CC0:',len(files),'revisão',rev)
