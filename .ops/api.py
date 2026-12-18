import hashlib
import http.client, json, os, re, socket, socketserver, threading, time
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
from ipaddress import ip_address

def connection():
    # The proxy carries a CONNECT tunnel. TLS is authenticated to Telegram.
    route=Path('/run/potolki47-route/route')
    if os.getuid()==0:
        route=Path('/var/lib/docker/volumes/potolkipiter_telegram_route/_data/route')
    try:
        u=urlsplit(route.read_text().strip())
        if u.scheme=='http' and u.port and not u.username and ip_address(u.hostname).is_global:
            c=http.client.HTTPSConnection(u.hostname,u.port,timeout=6)
            c.set_tunnel('api.telegram.org',443)
            try:
                c.connect()
                return c
            except OSError:
                c.close()
    except (OSError,ValueError):
        pass
    return http.client.HTTPSConnection('api.telegram.org',timeout=3)

def telegram(token, method, params):
    conn = connection()
    try:
        conn.request('POST','/bot'+token+'/'+method,json.dumps(params),{'Content-Type':'application/json'})
        r=conn.getresponse()
        data=json.loads(r.read(1048576))
        if r.status==200 and data.get('ok') is True:
            return data.get('result')
    finally:
        conn.close()

def deliver(message):
    r=telegram(token,'sendMessage',dict(chat_id=chat,text=message,protect_content=True,
           link_preview_options={'is_disabled':True}))
    return bool(r and r.get('message_id') and r.get('chat',{}).get('type') in ('private','group','supergroup','channel') and r['chat'].get('id')==chat)

lock=threading.Lock()
slots=threading.BoundedSemaphore(6)
attempts={}
seen={}
enabled=False

def process(d,ip,send):
    if not isinstance(d,dict) or d.get('consent') is not True: return 400
    patterns={'id':r'[0-9a-f-]{36}','phone':r'\+7[0-9]{10}','name':r'[а-яёА-ЯЁa-zA-Z -]{2,50}',
      'page':r'/(?:[a-z0-9-]+\.html)?','service':r'[а-яёА-ЯЁa-zA-Z0-9 \u00a0\u202f²₽,.:()—≈+–«»-]{1,350}'}
    if not all(isinstance(d.get(k),str) and re.fullmatch(v,d[k]) for k,v in patterns.items()): return 400
    if len(d['name'].strip())<2:return 400
    now=time.monotonic()
    key=d['id']
    # Keep only a digest in the short-lived deduplication cache.
    digest=hashlib.sha256(json.dumps([d[k] for k in ('name','phone','page','service','consent')],ensure_ascii=False).encode()).digest()
    with lock:
        for cache in [seen,attempts]:
            for k in list(cache):
                if cache[k][0]<now: del cache[k]
        if key in seen:
            _,status,previous=seen[key]
            return status if previous==digest else 409
        if len(attempts)>=5000 or len(seen)>=5000:return 429
        bucket=attempts.setdefault(ip,[now+60,0])
        bucket[1]+=1
        if bucket[1]>5 or not slots.acquire(False):return 429
        seen[key]=(now+600,409,digest)
    ok=False
    try:
        ok=send('\n'.join(['Новая заявка potolki47.ru №'+key[:8],d['name'],d['phone'],d['service'],'https://potolki47.ru'+d['page']]))
    except Exception:
        pass
    finally:
        with lock:
            if ok:seen[key]=(now+600,200,digest)
            else:seen.pop(key,None)
            slots.release()
    return 200 if ok else 502

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,status,data):
        body=json.dumps(data).encode()
        self.send_response(status)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.path=='/api/config':self.reply(200,{'enabled':enabled})
        else:self.reply(404,{})
    def do_POST(self):
        if self.path!='/api/lead' or not enabled:return self.reply(503,{})
        if self.headers.get('Origin')!='https://potolki47.ru' or self.headers.get_content_type()!='application/json':
            return self.reply(403,{})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=4096:return self.reply(413,{})
            d=json.loads(self.rfile.read(n))
        except Exception:return self.reply(400,{})
        status=process(d,self.headers.get('X-Real-IP','local'),deliver)
        self.reply(status,{'ok':status==200})

class Server(getattr(socketserver,'ThreadingUnixStreamServer',socketserver.ThreadingTCPServer)):
    daemon_threads=True
    def handle_error(self,*args):pass

if __name__=='__main__':
    directory=Path(os.environ.get('CREDENTIALS_DIRECTORY','/run/credentials/potolki47.service'))
    if os.environ.get('CREDENTIALS_DIRECTORY') and (directory/'bot').exists() and (directory/'chat').exists():
        token=(directory/'bot').read_text().strip()
        chat=int((directory/'chat').read_text().strip())
        enabled=bool(chat!=0 and re.fullmatch(r'[0-9]{6,15}:[\w-]{30,60}',token))
    with Server('',Handler,bind_and_activate=False) as server:
        server.socket.close()
        server.socket=socket.socket(fileno=3)
        server.serve_forever()


