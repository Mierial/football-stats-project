from datetime import datetime

import feedparser
import requests
from email.utils import parsedate_to_datetime
from bs4 import BeautifulSoup

FOOTBALL_UA_RSS_LINK = 'http://football.ua/rss2.ashx'

UA_MONTHS = {
    'січ': '01', 'лют': '02', 'бер': '03', 'кві': '04',
    'тра': '05', 'чер': '06', 'лип': '07', 'сер': '08',
    'вер': '09', 'жов': '10', 'лис': '11', 'гру': '12',
}

def parse_ukraine_date(date: str) -> datetime:
    splitted_date = date.split()

    month = UA_MONTHS[splitted_date[2].lower()]
    year = splitted_date[3]
    day = splitted_date[1]
    time =  splitted_date[4]
    raw_timezone = splitted_date[5]
    offset = f"{raw_timezone[:-2]}:{raw_timezone[-2:]}"
    return datetime.fromisoformat(f"{year}-{month}-{day} {time}{offset}")

def get_article_image(url: str) -> str | None:
    response = requests.get(url, timeout=10)
    response.raise_for_status()

    soup = BeautifulSoup(response.text, 'html.parser')
    tag = soup.find('meta', property='og:image')
    return tag.get('content') if tag else None

def get_news_list():
    response = requests.get(FOOTBALL_UA_RSS_LINK, timeout=10)
    response.raise_for_status()
    feed = feedparser.parse(response.content)

    news_list = [{'title': f.title, 
                  'link': f.link, 
                  'description': f.description, 
                  'published_date': parse_ukraine_date(f.published),
                  'image': None
                  } for f in feed.entries ]

    return news_list

print(get_news_list())