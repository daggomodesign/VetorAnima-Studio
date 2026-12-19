"""Após python3 build_offline.py: gera os dois downloads usados pela versão web."""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from shutil import copyfile
base=Path(__file__).resolve().parent.parent
html=base/'Vetorano-offline.html'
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
    assert z.read(html.name)==html.read_bytes()
    print(archive.name,len(z.namelist()),'arquivos,',archive.stat().st_size,'bytes')
