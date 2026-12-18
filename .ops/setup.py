from api import telegram
import getpass, os, re, subprocess, sys
from pathlib import Path

def setup():
    if os.getuid()!=0:sys.exit('Требуются права root')
    os.umask(0o077)
    if sys.stdin.isatty():
        token=getpass.getpass('Токен BotFather (ввод скрыт): ').strip()
        chat=getpass.getpass('ID личного чата (ввод скрыт): ').strip()
    else:
        token,chat=sys.stdin.buffer.read(256).decode('ascii').split()
    if not re.fullmatch(r'[0-9]{6,15}:[\w-]{30,60}',token):sys.exit('Проверьте токен')
    if not re.fullmatch(r'[1-9][0-9]{0,15}',chat):sys.exit('Нужен положительный ID личного чата')
    bot=telegram(token,'getMe',{})
    if not bot:sys.exit('Токен не принят')
    user=bot['username']
    contact=telegram(token,'getChat',{'chat_id':int(chat)})
    if not contact or contact.get('type')!='private' or contact.get('id')!=int(chat):
        sys.exit('Чат недоступен. Откройте @'+user+' и нажмите Старт, затем повторите настройку.')
    folder=Path('/etc/credstore.encrypted')
    folder.mkdir(mode=0o700,exist_ok=True)
    for key,value in [('bot',token),('chat',chat)]:
        target=folder/('potolki47-'+key)
        tmp=folder/(target.name+'.new')
        subprocess.run(['systemd-creds','encrypt','--name='+key,'-',str(tmp)],input=value.encode(),check=True)
        tmp.replace(target)
    drop=Path('/etc/systemd/system/potolki47.service.d')
    drop.mkdir(exist_ok=True)
    (drop/'credentials.conf').write_text('[Service]\nLoadCredentialEncrypted=bot:/etc/credstore.encrypted/potolki47-bot\nLoadCredentialEncrypted=chat:/etc/credstore.encrypted/potolki47-chat\n')
    subprocess.run(['systemctl','daemon-reload'],check=True)
    subprocess.run(['systemctl','restart','potolki47.service'],check=True)
    print('Личный чат проверен, обработчик перезапущен.')
try:setup()
except Exception:sys.exit('Ошибка подключения. Проверьте доступ к Telegram и systemd-creds.')
