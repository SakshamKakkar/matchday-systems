"""Compile separate HTML documents and a compact, shared search index."""
from html import escape
from pathlib import Path
import re
import json
from pages.arcade import build_games
from pages.routes import diagram,card,front

folder = Path(__file__).parent

def read(name):
    return (folder/name).read_text()

def render(include_portrait=None):
    layout=read('layout.html').replace('@@CAPTAIN@@',read('captain.html'))
    works=json.loads(read('projects.json'))
    labs=json.loads(read('playground.json'))
    files={}
    index=[]
    titles={'home':'Product & Analytics','projects':'Projects','source':'Source code',
            'experience':'Experience','about':'About','playground':'Playground','arcade':'Arcade'}
    description={
        'home':'Saksham Kakkar’s portfolio. Product analytics, automation, internships at KPMG India and IIT Roorkee, and interactive football projects.',
        'projects':'Explore football systems, product experiments, content automation and navigation.',
        'source':'Download the Matchday Systems source code, benchmarks and setup guide.',
        'experience':'Internship experience at KPMG India and IIT Roorkee.',
        'about':'Education, tools and interests of Saksham Kakkar, IIIT Delhi.',
        'playground':'Explore football engineering demos and their architecture.',
        'arcade':'Play Top Bins, Club Cup, Penalty Shootout, Pass Recall and Kit Pairs in the Matchday Arcade.'}
    def page(section,body,slug='',name='',summary=''):
        base='/' if section=='home' else '/'+section+'/'
        path=base+slug+('/' if slug else '')
        title=(name or titles[section])+' · Saksham Kakkar'
        if section=='home':title='Saksham Kakkar · Product & Analytics'
        html=layout.replace('@@TITLE@@',escape(title)).replace('@@MAIN@@',body)
        html=html.replace('@@DESCRIPTION@@',escape(summary or description[section])).replace('@@SECTION@@',section)
        html=html.replace('<a href="'+base+'">'+('Home' if section=='home' else titles[section])+'</a>',
                          '<a href="'+base+'" aria-current="page">'+('Home' if section=='home' else titles[section])+'</a>')
        html=html.replace('>Source code</a>', ' aria-label="Source code"><span class="wideNav">Source </span>code</a>',1)
        html=html.replace('>Playground</a>', ' aria-label="Playground">Play<span class="wideNav">ground</span></a>',1)
        files[path+'index.html']=html
    def adjacent(section,items,i):
        title=titles[section]
        prev,nxt=items[i-1],items[(i+1)%len(items)]
        return f'''<nav class="wrap neighbours" aria-label="More {title}">
        <a href="{prev['url']}"><small>Previous</small>{prev['name']}</a>
        <a href="/{section}/">Browse {title.lower()}</a>
        <a href="{nxt['url']}"><small>Next</small>{nxt['name']}</a></nav>'''
    for p in works:p['url']='/projects/'+p['id']+'/'
    for p in labs:p['url']='/playground/'+p.get('slug',p['name'].lower())+'/'
    cards=[]
    demos=[]
    names=['Paywall experiment','Loan stress test','Editorial review','Indoor route planner']
    for i,p in enumerate(works):
        title=p['name']
        tags=''.join('<span>'+s+'</span>' for s in p['tools'])
        art=diagram(title)
        cards.append(card(p))
        body=f'''<article class="wrap study" style="--hue:{p['color']}">
            <a class="parentLink" href="/projects/">All projects</a>
            <div class="lead"><div><p class="area">{escape(p['area'])}</p><h1>{title}<span>.</span></h1>
            <p class="question">{p['summary']}</p><div class="tags">{tags}</div></div>{art}</div>
            <div class="studyBody"><div><h2>How it works</h2><p>{p['body']}</p><p>{p['detail']}</p></div>
            <aside id="example" data-case="{p['id']}"><small>Interactive example · Sample data</small>
            <h2>{names[i]}</h2><div id="model"></div></aside></div>
            </article>'''+adjacent('projects',works,i)
        page('projects',body,p['id'],title,p['summary'])
        index.append([title,p['url'],'Project',' '.join([p['area'],p['summary'],p['body'],p['detail'],*p['tools']])])
    sources=['web/match.js','core/engine.js','core/api.js','cache/pocketkv.cpp','web/scout.js','core/stadium.js','web/vision.js','web/pro.js']
    listings=[]
    for i,p in enumerate(labs):
        name=p['name']
        demos.append(card(p))
        body=f'''<article class="wrap labpage" style="--tint:{p['tint']}">
          <div class="labIntro"><a class="parentLink" href="/playground/">All experiments</a>
          <h1>{name}<span>.</span></h1><p class="question">{p['copy']}</p>
          <p class="tech">{p['stack']}</p>{diagram(name)}
          <a class="textlink" href="/source/">Source code &amp; setup</a></div>
          <div id="lab" data-lab="{name}"></div></article>'''+adjacent('playground',labs,i)
        page('playground',body,p.get('slug',name.lower()),name,p['copy'])
        index.append([name,p['url'],'Playground',p['copy']+' '+p['stack']])
        listings.append(f'<a href="{p["url"]}"><strong>{name}</strong><code>{sources[i]}</code><span>{p["stack"]}</span></a>')
    games=json.loads(read('arcade.json'))
    featured,shelf=build_games(games,page,index,listings,adjacent)
    for key in titles:
        body=read(key+'.html').replace('@@GAMES@@',shelf).replace('@@FEATURED@@',featured)
        if key=='home':
            body+=front(labs,works,games)
        body=body.replace('@@CARDS@@',''.join(cards)).replace('@@DEMOS@@',''.join(demos[i] for i in [5,6,7,0,1,2,3,4])).replace('@@FILES@@',''.join(listings))
        if key=='projects':body=body.replace('@@FLAGSHIPS@@',''.join(demos[5:8]))
        if key=='about':
            photo='<img class="portrait" src="/portrait.webp" alt="Saksham Kakkar">' if (include_portrait if include_portrait is not None else (folder.parent/'web/portrait.webp').exists()) else ''
            body=body.replace('@@PHOTO@@',photo)
        if key=='about':index.append(['Education & skills','/about/','About',re.sub('<[^>]+>',' ',body)])
        if key=='experience':
            for anchor,name,content in re.findall(r'<article id="(.*?)">.*?<h3>(.*?)</h3>(.*?)</article>',body,re.S):
                index.append([name,'/experience/#'+anchor,'Experience',re.sub('<[^>]+>',' ',content)])
        if key=='playground':
            metrics=folder.parent/'results/cache.json'
            if metrics.exists():
                speed=json.loads(metrics.read_text())['ops_sec']
                body=body.replace('5,000 reads</b>',f'{speed:,} reads/s</b>')
        page(key,body)
    files['/catalog.js']='const projects='+json.dumps(labs)+';\nconst searchCatalog='+json.dumps(index)+';'
    return files
