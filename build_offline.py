#!/usr/bin/env python3
"""Gera um HTML único offline. Execute npm ci uma vez antes de usar o builder."""
from pathlib import Path
from html.parser import HTMLParser
import argparse, re, shutil, subprocess, sys, tempfile
ROOT = Path(__file__).resolve().parent
class Verificador(HTMLParser):
    def __init__(self):
        super().__init__(); self.pendencias=[]; self.scripts=0; self.styles=0
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='script':
            self.scripts+=1
            if a.get('src') and not a['src'].startswith('data:'): self.pendencias.append(a['src'])
        if tag=='style': self.styles+=1
        if tag=='link' and a.get('href') and not a['href'].startswith(('data:', '#')): self.pendencias.append(a['href'])
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output', type=Path, default=ROOT/'VetorAnima-Studio-offline.html')
    args=p.parse_args(); node=shutil.which('node'); vite=ROOT/'node_modules/vite/bin/vite.js'
    if not node or not vite.is_file(): sys.exit('Instale Node.js 20.19+ e execute npm ci uma vez na pasta do projeto. Depois, o builder funciona offline.')
    if not (ROOT/'src/main.tsx').is_file(): sys.exit('Erro: arquivos do projeto não encontrados.')
    with tempfile.TemporaryDirectory(prefix='vetoranima-offline-') as tmp:
        subprocess.run([node,str(vite),'build','--base=./','--outDir',tmp,'--emptyOutDir'],cwd=ROOT,check=True)
        html=(Path(tmp)/'index.html').read_text(encoding='utf-8')
        html=re.sub(r'<link\b(?=[^>]*\brel=["\'](?:manifest|icon)["\'])[^>]*>\s*','',html,flags=re.I)
        c=Verificador(); c.feed(html)
        if c.pendencias or not c.scripts or not c.styles or '<div id="root">' not in html:
            sys.exit('Erro: compilação incompleta ou dependências externas: '+', '.join(c.pendencias))
        out=args.output.resolve(); out.parent.mkdir(parents=True,exist_ok=True); out.write_text(html,encoding='utf-8')
        print(f'HTML offline criado: {out} ({out.stat().st_size:,} bytes)')
if __name__=='__main__':
    try: main()
    except subprocess.CalledProcessError as e: sys.exit(f'Erro na compilação: {e.returncode}')
