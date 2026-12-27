"""Made-up data for store screenshots, as a Kanga backup file."""
import json,random,sys,datetime as D
random.seed(7)
schema,starters=int(sys.argv[1]),json.loads(sys.argv[2]); today=D.date(2026,12,22)
T='2026-06-01T09:00:00.000Z'; ops=[]; n=0
def op(w,kind,amt,date,cat=None,note=None,src=None,tr=None,paid=None):
    global n; n+=1
    if date>today: return
    ts=f'{date}T{8+n%12:02d}:{n%60:02d}:00.000Z'
    ops.append(dict(id=f'op{n}',walletId=w,kind=kind,amountMinor=int(round(amt*100)),categoryId=cat,note=note,paidAmountMinor=paid and int(paid[0]*100),paidCurrency=paid and paid[1],incomeSource=src,transferId=tr,date=str(date),createdAt=ts,updatedAt=ts))
W=lambda i,name,cur,init,col:dict(id=i,name=name,currency=cur,initialMinor=init*100,color=col,quickPick=True,fxFeeBp=0,createdAt=T,deletedAt=None)
wallets=[W('w1','Карта','RUB',38000,'violet'),W('w2','Наличные','RUB',9000,'green'),W('w3','Накопления','RUB',60000,'blue'),W('w4','Отпуск','EUR',150,'coral')]
r=random.uniform
for m in range(6,13):
    d=lambda x:D.date(2026,m,min(x,28))
    op('w1','topup',46000,d(10),src='salary'); op('w1','topup',34000,d(25),src='salary')
    if m in(7,9,11,12): op('w1','topup',18000+m*500,d(15),src='freelance')
    op('w1','expense',32000,d(5),'rent','Квартира'); op('w1','expense',399,d(12),'subscriptions','Музыка'); op('w1','expense',599,d(18),'subscriptions','Кино')
    for x in range(1,29,3): op('w1','expense',round(r(650,2300)),d(x),'food',random.choice([None,'На неделю','Рынок',None]))
    for x in(3,8,14,19,22,27): op(random.choice(['w1','w2']),'expense',round(r(220,750)),d(x),'cafe',random.choice(['Кофе','Обед',None]))
    for x in(2,9,16,21,26): op('w1','expense',round(r(180,640)),d(x),'transport',random.choice(['Такси','Метро']))
    op('w1','expense',round(r(1800,5200)),d(20),'shopping',random.choice(['Кроссовки','Подарки','Куртка'])); op('w1','expense',round(r(500,2400)),d(17),'health','Аптека')
    t=f't{m}'; amt=9000+m*400; op('w1','transfer_out',amt,d(11),tr=t); op('w3','transfer_in',amt,d(11),tr=t)
    t=f'c{m}'; op('w1','transfer_out',4000,d(13),tr=t); op('w2','transfer_in',4000,d(13),tr=t)
    if m in(8,10): t=f'e{m}'; op('w3','transfer_out',9100,d(24),tr=t); op('w4','transfer_in',100,d(24),tr=t)
def rec(i,name,col,amt,cur,per,day,nxt,auto,cat=None): return dict(id=i,name=name,color=col,amountMinor=amt*100,currency=cur,period=per,anchorDay=day,nextDate=nxt,remindDaysBefore=1,autoDebit=auto,walletId='w1' if auto else None,categoryId=cat,notificationIds=[],createdAt=T)
recs=[rec('r1','Аренда квартиры','amber',32000,'RUB','month',5,'2027-01-05',False),rec('r2','Музыка','green',399,'RUB','month',12,'2027-01-12',True,'subscriptions'),rec('r3','Кино','coral',599,'RUB','month',18,'2027-01-18',True,'subscriptions'),rec('r4','Интернет','blue',650,'RUB','month',27,'2026-12-27',True,'subscriptions'),rec('r5','Спортзал','teal',18000,'RUB','year',3,'2027-02-03',False)]
debt=lambda i,dr,p,a,due,note:dict(id=i,direction=dr,person=p,amountMinor=a*100,currency='RUB',dueDate=due,note=note,createdAt='2026-12-10T10:00:00.000Z')
debts=[debt('d1','owed_to_me','Аня',3500,'2026-12-28','Билеты в театр'),debt('d2','owed_to_me','Миша',12000,None,'Ремонт машины'),debt('d3','i_owe','Лена',2400,'2026-12-30','Ужин'),]
json.dump(dict(format='kanga-backup',version=1,schema=schema,createdAt='2026-12-22T09:00:00.000Z',tables=dict(wallets=wallets,categories=starters,operations=ops,recurringPayments=recs,debts=debts),settings=dict(baseCurrency='RUB',baseCurrencyChosen=True,myCurrencies=['RUB','EUR'],accent='clay',language='ru')),open(sys.argv[3],'w'),ensure_ascii=False)
bal={w['id']:w['initialMinor']/100 for w in wallets}
for o in ops: bal[o['walletId']]+= (-1 if o['kind'] in('expense','transfer_out') else 1)*o['amountMinor']/100
print(len(ops),bal)
