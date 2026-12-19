"""Package an editable standalone project and build a single-file edge Worker."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json, base64, mimetypes
root=Path(__file__).parent
from pages.build import render
def sources(folder):
    return sorted(p for p in (root/folder).rglob('*') if p.is_file() and
                  p.suffix in {'.py','.js','.mjs','.css','.svg','.html','.ttf','.txt','.json','.sql','.cpp','.sh','.md','.csv'} )
files=[root/f for f in ['README.md','build_pages.py','package_kit.py','package.json','local.mjs','Dockerfile','Makefile']]
for folder in ['web','pages','cache','core','starter','tests','drizzle','scripts','results']:
    files.extend(sources(folder))
with ZipFile(root/'web/matchday-kit.zip','w',compression=ZIP_DEFLATED) as kit:
    for filename in files:
        if filename.exists():
            kit.write(filename,'matchday/'+str(filename.relative_to(root)))
assets={}
for route,content in render().items():
    mime='application/javascript' if route.endswith('.js') else 'text/html; charset=utf-8'
    assets[route]=[mime,base64.b64encode(content.encode()).decode()]
# The personal PDF is hosted separately and never distributed inside the source archive.
for filename in sources('web')+[root/'web/matchday-kit.zip']+list((root/'web').glob('Saksham_Off_Product.pdf'))+list((root/'web').glob('portrait.webp')):
    mime=mimetypes.guess_type(str(filename))[0] or 'application/octet-stream'
    assets['/'+str(filename.relative_to(root/'web'))]=[mime,base64.b64encode(filename.read_bytes()).decode()]
(root/'worker').mkdir(exist_ok=True)
(root/'worker/index.js').write_text('const assets='+json.dumps(assets)+';\n'+
    (root/'core/engine.js').read_text()+'\n'+(root/'core/stadium.js').read_text()+'\n'+(root/'core/api.js').read_text())

