from api import telegram
import getpass, os, re, secrets, subprocess, sys, time
from pathlib import Path

def setup():
    if os.getuid()!=0 or not sys.stdin.isatty():sys.exit('Нужен интерактивный терминал root')
    token=getpass.getpass('Новый токен BotFather (ввод скрыт): ').strip()
    if not re.fullmatch(r'[0-9]{6,15}:[\w-]{30,60}',token):sys.exit('Проверьте токен')
    bot=telegram(token,'getMe',{})
    if not bot:sys.exit('Токен не принят')
    user=bot['username']
    code='/pair@'+user+' '+secrets.token_hex(8)
    print('Добавьте @'+user+' в нужную группу и отправьте в ней команду\n'+code)
    deadline=time.monotonic()+150
    while time.monotonic()<deadline:
        updates=telegram(token,'getUpdates',{'timeout':4,'limit':100})
        if updates is None:sys.exit('getUpdates недоступен. Используйте отдельного бота без webhook.')
        for item in updates:
            msg=item.get('message',{})
            group=msg.get('chat',{})
            if msg.get('text')==code and group.get('type') in ('group','supergroup') and group['id']<0:
                title=''.join(c for c in group['title'] if c.isprintable())
                if input('Группа «'+title+'». Подключить? [да/нет] ')!='да':return
                os.umask(0o077)
                folder=Path('/etc/credstore.encrypted')
                folder.mkdir(mode=0o700,exist_ok=True)
                for key,value in [('bot',token),('chat',str(group['id']))]:
                    target=folder/('potolki47-'+key)
                    tmp=folder/(target.name+'.new')
                    subprocess.run(['systemd-creds','encrypt','--name='+key,'-',str(tmp)],input=value.encode(),check=True)
                    tmp.replace(target)
                drop=Path('/etc/systemd/system/potolki47.service.d')
                drop.mkdir(exist_ok=True)
                (drop/'credentials.conf').write_text('[Service]\nLoadCredentialEncrypted=bot:/etc/credstore.encrypted/potolki47-bot\nLoadCredentialEncrypted=chat:/etc/credstore.encrypted/potolki47-chat\n')
                subprocess.run(['systemctl','daemon-reload'],check=True)
                subprocess.run(['systemctl','restart','potolki47.service'],check=True)
                print('Группа подключена. Проверьте доставку тестовой заявки.')
                return
        time.sleep(1)
    sys.exit('Время ожидания истекло. Запустите ещё раз.')
try:setup()
except Exception:sys.exit('Ошибка подключения. Проверьте доступ к Telegram и systemd-creds.')
