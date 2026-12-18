from api import process
from uuid import uuid4
d=dict(name='Тест',phone='+7'+'0'*10,service='Матовый потолок, 15 м² — ≈ 5 850 ₽',page='/matovye.html',consent=True,id=str(uuid4()))
sent=[]
def success(text):
    sent.append(text)
    return True
assert process(d,'local',success)==200
assert process(d,'local',success)==200 and len(sent)==1
assert sent[0].startswith('Новая заявка potolki47.ru №')
for key,v in [('consent',False),('phone','1'),('service','http://example.org'),('name','\n')]:
    assert process(dict(d,**{key:v}),'local',success)==400
d['id']=str(uuid4())
assert process(d,'local',lambda _:False)==502
assert process(d,'local',success)==200
for i in range(3):
    assert process(dict(d,id=str(uuid4())),'local',success)==(429 if i==2 else 200)
print('Mock delivery, validation, duplicate, retry and rate limit OK')
