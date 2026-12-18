import re,subprocess
def git(*args):
    return subprocess.check_output(['git',*args])
for name in git('ls-files','-z').decode().split('\0'):
    if not name:continue
    data=git('show',':'+name)
    if re.search(rb'\d{6,15}:[A-Za-z0-9_-]{30,60}',data) or re.search(rb'(?<!\d)-?\d{10,16}(?!\d)',data.replace(b'79112914518',b'')) or re.search(rb'(?i)(?:bot_token|chat_id)\s*[:=]\s*["\x27]?-?\d+',data):
        raise SystemExit('Possible secret in staged file. Commit blocked.')
print('Index scan OK')
