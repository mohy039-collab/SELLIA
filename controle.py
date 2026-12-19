"""Contrôle ponctuel de mentions, sans formulaire, compte ni redirection."""
import re
import html
import subprocess
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser

# Aucune collecte automatique des pages d’activités ou de Viator.
RULES = {
    'Shopify': (-1, ['France (FR)', '150 USD', 'full price']),
    'Kinsta': (0, ['$500', '10%', '60-day']),
    'Semrush': (0, ['120-day', 'SEO Toolkit', '$200']),
    'DataCamp': (-1, ['7.5-25%', '15-80%']),
    'Hostinger': (-1, ['$300', '3 approved conversions', '$100']),
    'Bluehost': (0, ['$65','30 day']),
    'Skillshare': (0, ['20%','$34']),
    'GetResponse': (0,['40%','12 months']),
    'Printful': (0,['10%','12 months']),
    'Razer': (0,['15%','14-day']),
    'Surfshark': (0,['40%','30 days','$100']),
    'Adobe': (0,['85%','30 days']),
}
AGENT='SelliaObservation'


def get(url):
    response=subprocess.run(['curl','-sS','--proto','=https','--max-time','20',
        '--max-filesize','4500000','--compressed','--user-agent',AGENT,
        '--write-out','\n%{http_code}',url],capture_output=True,check=True)
    data,status=response.stdout.rsplit(b'\n',1)
    if status != b'200':
        raise ValueError()
    return data.decode('utf8',errors='replace')


def verify(url, markers):
    robots = RobotFileParser()
    robots.parse(get('https://'+urlsplit(url).netloc+'/robots.txt').splitlines())
    if not robots.can_fetch(AGENT,url) or robots.crawl_delay(AGENT) or robots.request_rate(AGENT):
        return 'Lecture automatique écartée'
    markup = re.sub(r'<(script|style).*?</\1>', ' ',get(url),flags=re.I|re.S)
    plain = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', markup)).lower().split())
    if all(marker.lower() in plain for marker in markers):
        return 'Mentions retrouvées'
    return 'Barème à relire'


def check(catalog, records, now):
    due = [name for name in RULES if records.get(name,{}).get('next',0)<=now]
    if not due:
        return None
    name = min(due,key=lambda x:records.get(x,{}).get('next',0))
    index,markers = RULES[name]
    url=next(p for p in catalog if p['name']==name)['sources'][index]
    try:
        result=verify(url,markers)
    except (OSError,ValueError,subprocess.SubprocessError):
        result='Lecture indisponible'
    item=dict(name=name,time=now,url=url,markers=markers,result=result,next=now+7*86400)
    records[name]=item
    return item
