"""Synchronise approved V14 source templates and generate browser-safe live documents."""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
css=(root/'fx-v14-fit.css').read_text()
common=(root/'fx-v14-common.js').read_text()
host=(root/'fx-v14-host.js').read_text()
assert not re.search(r'</script',common+host,re.I)
for p in sorted(root.glob('fx-v14-panel-*.html')):
 s=p.read_text()
 # The final style block preceding the bundle is the shared fit CSS.
 start=s.index('<script type="text/javascript">')
 cssstart=s.rfind('<style>',0,start)
 end=s.index('</script>',start)
 bundle='<script type="text/javascript">\nwindow._sfReportError=(error)=>{try{frameElement?._sfFail?.(error)}catch{}};\nwindow.addEventListener("error",e=>window._sfReportError(e.message+" @ "+(e.filename||"panel")+":"+e.lineno));\n'+common+'\n'+host
 p.write_text(s[:cssstart]+'<style>'+css+'</style>'+bundle+s[end:])

# Make explicit per-effect live documents. Fixed effect selection removes the
# reliance on a shared preview file reading an iframe variant at runtime.
variants={1:[0],2:[0],3:[0],4:[0],5:[0],6:[1,2,3],7:[0,1],8:[0,1,2,3,4]}
for group, choices in variants.items():
 source=(root/f'fx-v14-panel-{group}.html').read_text()
 for variant in choices:
  face=source
  if group>=6:
   selector='load(Number(frameElement.dataset.variant)||0);'
   assert face.count(selector)==1
   face=face.replace(selector,'')
   marker='const recorder=window.mountFxGesture(frameElement._sfBridge,'
   assert face.count(marker)==1
   face=face.replace(marker,f'load({variant});\n'+marker)
  # Live Server and other local HTML-rewriting servers must not touch the JS.
  # Keep the original template intact; the runtime document is standards-shaped
  # and contains only external, ordered classic scripts.
  scripts=list(re.finditer(r'<script(?: type="text/javascript")?>(.*?)</script>',face,re.S))
  assert len(scripts)==2
  main=scripts[1].group(1)
  stem=f'fx-v14-face-{group}-{variant}'
  (root/(stem+'.js')).write_text(main)
  external='\n'.join(f'<script src="{name}?fxp9=1"></script>' for name in
      ['fx-v14-error.js','fx-v14-common.js','fx-v14-host.js',stem+'.js'])
  face=face[:scripts[0].start()]+external+face[scripts[1].end():]
  # Template starts with doctype and meta tags; add explicit document structure.
  head=re.match(r'<!doctype html>\s*(<meta[^>]*>\s*<meta[^>]*>)\s*',face,re.I)
  assert head
  face='<!doctype html>\n<html lang="en"><head>'+head.group(1)+'</head><body>\n'+face[head.end():]+'\n</body></html>\n'
  assert not re.search(r'<script(?: type="text/javascript")?>',face,re.I)
  (root/(stem+'.html')).write_text(face)

