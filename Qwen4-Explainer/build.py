"""Rebuild all standalone pages. Only the Python standard library is required."""
import json,re,html,sys,zipfile
from pathlib import Path
from html.parser import HTMLParser
root=Path(__file__).parent
pages=[
('index','Overview','Inside Qwen4'),
('primer','One prediction','How a language model predicts'),
('math','Math toolkit','Vectors, matrices and probability'),
('networks','Neural networks','How a network learns'),
('sequences','Sequence models','From n-grams to Transformers'),
('systems','Hardware & scale','Numbers, chips and scale'),
('tokens','Tokens & embeddings','From text to vectors'),
('vision','Images & video','The vision encoder'),
('streams','Gated residuals','Four residual streams'),
('ple','N-gram embeddings','Per-layer n-gram embeddings'),
('delta','Gated DeltaNet','Gated DeltaNet'),
('qsa','Sparse attention','Qwen Sparse Attention'),
('experts','Mixture of experts','Mixture of experts'),
('output','Prediction & training','From hidden states to words'),
('inference','Inference & MTP','Generating efficiently'),
('reference','Model reference','Model reference')]
groups={'index':'Start here','math':'Foundations','tokens':'Inputs','streams':'Decoder','output':'Generation','reference':'Appendix'}
foundations=['math','networks','sequences','systems']
chapters=[k for k,_,_ in pages if k not in foundations+['index','primer','reference']]
# Each chapter opens with links to the foundation sections it relies on.
prereqs={
'tokens':[('math.html#vectors','Vectors'),('math.html#tensors','Tensors & shapes'),('sequences.html#embeddings','Word embeddings'),('systems.html#counting','Counting bytes')],
'vision':[('math.html#matrices','Matrix products'),('networks.html#mlp','Feed-forward blocks'),('networks.html#activations','GELU'),('networks.html#depth','LayerNorm & residuals'),('sequences.html#transformer','Transformer blocks')],
'streams':[('networks.html#depth','Residuals & normalization'),('math.html#calculus','Jacobians'),('math.html#elementwise','Gates & ⊙'),('math.html#transpose','Outer products & rank')],
'ple':[('sequences.html#ngrams','N-gram models'),('networks.html#activations','Sigmoid gates'),('systems.html#gpu','GPU memory hierarchy')],
'delta':[('sequences.html#rnn','Recurrent networks'),('sequences.html#gates','Gated memory'),('sequences.html#efficient','Linear attention'),('math.html#transpose','Outer products'),('math.html#dot','Normalized dot products')],
'qsa':[('sequences.html#transformer','Self-attention'),('sequences.html#kv-cache','KV cache'),('math.html#softmax','Softmax'),('math.html#dot','Why divide by √d'),('sequences.html#efficient','Sparse attention')],
'experts':[('networks.html#mlp','SwiGLU feed-forward'),('sequences.html#moe','Mixture-of-experts history'),('math.html#softmax','Softmax & top-k'),('systems.html#parallel','Expert parallelism')],
'output':[('math.html#probability','Probability'),('networks.html#loss','Cross-entropy loss'),('networks.html#optimizers','AdamW'),('systems.html#lifecycle','Pretraining & post-training')],
'inference':[('sequences.html#kv-cache','KV cache'),('systems.html#roofline','Memory-bound decoding'),('systems.html#floats','Number formats'),('systems.html#gpu','GPU memory')]}
class Search(HTMLParser):
 def __init__(self):
  super().__init__()
  self.skip=False
  self.parts=[]
 def handle_starttag(self,t,attrs):
  if t in ('style','script','svg'):self.skip=True
 def handle_endtag(self,t):
  if t in ('style','script','svg'):self.skip=False
 def handle_data(self,d):
  if not self.skip:self.parts.append(d)
def link(i,rel):
 if not 0<=i<len(pages):return ''
 key,name,title=pages[i]
 return f'<a href="{key}.html"><small>{rel}</small>{name}</a>'
search=[]
icons=['<path d="M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z"/>','<path d="M4 5h16M12 5v15M8 20h8"/>','<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/>','<path d="M3 5h5c6 0 2 14 8 14h5M3 19h5c6 0 2-14 8-14h5M3 12h18"/>','<path d="M9 3 6 21M18 3l-3 18M4 9h17M3 15h17"/>','<path d="M2 12h4l3-9 5 18 3-9h5"/>',''.join(f'<circle cx="{x}" cy="{y}" r="1.25" fill="currentColor"/>' for x in [5,12,19] for y in [5,12,19] if x<=y),'<path d="M12 7v5M5 17v-5h14v5M12 12v5"/><circle cx="12" cy="5" r="2"/>'+''.join(f'<circle cx="{x}" cy="19" r="2"/>' for x in [5,12,19]),'<path d="M4 20V9m5 11V4m5 16v-7m5 7V7"/>','<path d="M14 2 4 14h7l-1 8 10-12h-7z"/>','<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>']
def icon(path):
 return f'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{path}</svg>'
icons.insert(1, '<path d="M3 5h12v5H3zM3 14h7v5H3zM14 16h7m-3-3 3 3-3 3"/>')
icons=dict(zip(['index','primer','tokens','vision','streams','ple','delta','qsa','experts','output','inference','reference'],icons))
icons.update(math='<path d="M18 5H6l6 7-6 7h12"/>',
 networks='<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/><path d="M7 7h3.5M7 17h3.5M7 8l3.7 3.3M7 16l3.7-3.3M13.5 5l3.8 6M13.5 12h3.5M13.5 19l3.8-6"/>',
 sequences='<rect x="2" y="9" width="5" height="6" rx="1"/><rect x="9.5" y="9" width="5" height="6" rx="1"/><rect x="17" y="9" width="5" height="6" rx="1"/><path d="M4.5 9V6h15v3M7 12h2.5M14.5 12H17"/>',
 systems='<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>')
for i,(key,name,title) in enumerate(pages):
 file=root/f'chapters/{key}.html'
 if not file.exists():continue
 body=file.read_bytes().decode('utf-8-sig')
 label='' if key=='index' else 'Start here' if key=='primer' else 'Appendix' if key=='reference' else f'Foundations {foundations.index(key)+1} of {len(foundations)}' if key in foundations else f'Chapter {chapters.index(key)+1:02}'
 if i:body=f'<div class="eyebrow">{label}</div><h1>{title}</h1>'+body
 nav=''
 for j,(k,n,t) in enumerate(pages):
  if k in groups:nav+=f'<small>{groups[k]}</small>'
  current=' aria-current="page"' if i==j else ''
  nav+=f'<a href="{k}.html"{current}>{icon(icons[k])}{n}</a>'
 for chunk in re.split('(?=<h[23] [^>]*id=")',body):
  p=Search()
  p.feed(chunk)
  m=re.search('<h[23][^>]*id="([^"]+)"[^>]*>(.*?)</h[23]>',chunk)
  search.append([key+'.html'+('#'+m[1] if m else ''),name, re.sub('<[^>]+>','',html.unescape(m[2])) if m else title,' '.join(' '.join(p.parts).split())])
 if key in prereqs:
  box='<aside class="prereq" aria-label="Prerequisites"><span class="tag">Before you start</span>'+''.join(f'<a href="{h}">{t}</a>' for h,t in prereqs[key])+'<small>New to any of these? Each link opens a short foundations section.</small></aside>'
  body=re.sub('<p class="lead">.*?</p>',lambda m:m[0]+box,body,count=1,flags=re.S)
 (root/f'{key}.html').write_text(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Model Anatomy</title><link rel="stylesheet" href="guide.css"><link rel="icon" href="mark.svg">
<script src="search.js" defer></script><script src="guide.js" defer></script></head>
<body><a class="skip" href="#content">Skip to content</a><header><button id="menu" aria-label="Toggle chapters" aria-expanded="false">☰</button>
<a class="brand" href="index.html"><img src="mark.svg" alt="">Model Anatomy</a><span class="model">Qwen4-35B-A3B</span>
<button id="search">{icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')}Search guide<kbd>/</kbd></button>
<a class="sources" href="reference.html#sources">{icon(icons['reference'])} Sources</a></header>
<nav aria-label="Chapters">{nav}</nav><main id="content" class="{'home' if not i else 'lesson'}">{body}
<footer>{link(i-1,'← Previous')}{link(i+1,'Next →') if i+1<len(pages) else link(0,'Back to start ↑')}</footer></main>
<dialog aria-label="Search guide"><form method="dialog"><input id="query" type="search" placeholder="Search chapters, concepts and equations" aria-label="Search" autofocus><button>Close</button></form><div id="results"></div></dialog></body></html>''',encoding='utf8',newline='\n')
(root/'search.js').write_text('const entries='+json.dumps(search,ensure_ascii=False),encoding='utf8',newline='\n')


if '--zip' in sys.argv:
 files=[key+'.html' for key,_,_ in pages]+['guide.css','guide.js','search.js','mark.svg']
 with zipfile.ZipFile(root/'Qwen4-Explainer.zip','w') as bundle:
  for name in files:
   bundle.writestr(zipfile.ZipInfo(name),(root/name).read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
