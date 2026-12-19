"""Após python3 build_offline.py: gera os dois downloads usados pela versão web."""
from pathlib import Path
import json
from zipfile import ZipFile,ZIP_DEFLATED
from shutil import copyfile
base=Path(__file__).resolve().parent.parent
html=base/'Vetorano-offline.html'
version=json.loads((base/'package.json').read_text())['version']
if f'Vetorano Animator {version}' not in html.read_text(encoding='utf-8'):
    raise SystemExit('Atualize a versao e execute python3 build_offline.py antes de empacotar.')
required=['public/Ponto-de-fuga.vanim','public/Ponto-de-fuga.mp4','docs/Caderno-Ponto-de-fuga.pdf','src/content/ponto/pranchas.json']
for name in required:
    if not (base/name).is_file(): raise SystemExit('Ausente: '+name)
copyfile(html,base/'public'/html.name)
archive=base/'public/Vetorano.zip'
with ZipFile(archive,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
    for f in sorted(base.iterdir()):
        if f.is_file() and f.suffix in ('.json','.ts','.md','.html','.py'):
            z.write(f,f.name)
    for folder in ('src','public','docs','scripts','validation'):
        for f in sorted((base/folder).rglob('*')):
            if f.is_file() and f!=archive and '__pycache__' not in f.parts:
                z.write(f,f.relative_to(base))
with ZipFile(archive) as z:
    assert z.testzip() is None
    assert z.read(html.name)==html.read_bytes()==z.read('public/'+html.name)
    for name in required: assert z.read(name)==(base/name).read_bytes()
    print(archive.name,len(z.namelist()),'arquivos,',archive.stat().st_size,'bytes')
