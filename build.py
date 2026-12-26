import re,pathlib
r=lambda p:pathlib.Path(p).read_text()
strip=lambda s:re.sub(r'^export ','',re.sub(r"^import .*?;(?=\s*$|import|\s*const)",'',s,flags=re.M),flags=re.M)
def mod(p):
    s=r(p)
    s=re.sub(r"import (\* as THREE|\{[^}]*\}) from '[^']*';",'',s)
    return re.sub(r'\bexport ','',s)
srv=r('server.js')
core=srv[srv.index('const lobbies'):srv.index('new WebSocketServer')]
conn=srv[srv.index("new WebSocketServer"):srv.index('server.listen')]
conn=conn[conn.index("ws=>{")+0:].rstrip().rstrip(';')
assert conn.endswith(')'); conn=conn[:-1]
host="const hostConnect=(()=>{const LIMIT=40,TIME=600,TICK=.05;\n"+core+"return "+conn+";})();\n"
net='''function connect(first){
 if(ws)return;
 if(first.t==='create'){
  let toHost,peer;
  const sock={readyState:1,on:(e,f)=>{if(e==='message')toHost=f},send:s=>{const m=JSON.parse(s);
   if(m.t==='joined'&&!peer){peer=new Peer('trenchline1917-'+m.code);
    peer.on('connection',c=>{const h={},r={get readyState(){return c.open?1:3},send:x=>c.send(x),on:(e,f)=>h[e]=f};hostConnect(r);
     c.on('data',d=>{if(typeof d==='string'&&d.length<2048){const t=JSON.parse(d).t;if(t!=='create')h.message(d)}});c.on('close',()=>h.close())});
    peer.on('error',e=>alert('Online hosting failed: '+e.type))}
   setTimeout(()=>handle(m))}};
  hostConnect(sock);ws={readyState:1,send:toHost};toHost(JSON.stringify(first));return}
 const peer=new Peer();ws={readyState:0};
 const fail=s=>{alert(s);location.reload()};
 peer.on('error',e=>fail(e.type==='peer-unavailable'?'No match with that code':'Connection failed: '+e.type));
 peer.on('open',()=>{const c=peer.connect('trenchline1917-'+first.code.trim().toUpperCase(),{reliable:true});
  c.on('open',()=>{ws={readyState:1,send:s=>c.send(s)};tx(first)});c.on('data',d=>handle(JSON.parse(d)));c.on('close',()=>fail('The host left the match'))})}
'''
main=mod('public/main.js')
a=main.index('function connect(first)');b=main.index('const name=')
main=main[:a]+net+main[b:]
js="import * as THREE from 'three';\n"+mod('public/shared.js')+mod('public/audio.js')+mod('public/world.js')+host+main
html=r('public/index.html')
html=html.replace('<label><input type="checkbox" id="public" checked>Public match</label>','<input type="checkbox" id="public" hidden>')
html=html.replace('<button id="refresh">Find public matches</button>','<button id="refresh" hidden></button>')
html=html.replace('<script type="module" src="main.js"></script>','<script src="https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js"></script>\n<script type="module">\n'+js+'</script>')
pathlib.Path('index.html').write_text(html)
pathlib.Path('/tmp/check.mjs').write_text(js)
