def build_games(games, page, index, listings, adjacent):
    shelf=[]
    for game in games:
        game['url']='/arcade/'+game['slug']+'/'
    def tabs(active):
        links=[]
        for g in games:
            current=' aria-current="true"' if g['slug']==active else ''
            title=g['name'] if g['slug']!='penalty' else 'Penalty<span class="longTitle"> Shootout</span>'
            links.append(f"""<a href="{g['url']}"{current}><span>{title}</span><span data-stars="{g['key']}"></span></a>""")
        return '<div class="arcTabs" role="navigation" aria-label="Switch games">'+''.join(links)+'</div>'
    featured=f"""<div class="wrap arenaTools topTabs">{tabs('top-bins')}
    <button id="audioSwitch" class="btn">Sound on</button></div>
    <div class="wrap" id="freeKicks" data-game="top-bins">
    <div class="fkTitle"><h1>Top Bins<span>.</span></h1><span id="totalStars"></span></div>
    <div id="gameBoard" data-game="top-bins"></div></div>"""
    for i,game in enumerate(games):
        slug,name,url=game['slug'],game['name'],game['url']
        if slug=='top-bins':
            page('arcade',featured+adjacent('arcade',games,i),slug,name,game['copy'])
            index.append([name,url,'Arcade','football free kick game curl shot stadium'])
            listings.append(f'<a href="{url}"><strong>{name}</strong><code>web/top-bins.js</code><span>Arcade · Free kicks</span></a>')
            continue
        art=f'<div class="boxArt" data-cover="{slug}" aria-hidden="true"></div>'
        best=f'<span class="bestScore" data-record="{game["key"]}" data-unit="{game["unit"]}">Best · —</span>'
        shelf.append(f"""<a href="{url}" class="gameBox" style="--ink:{game['color']};--sleeve:{game['paper']}">
        {art}<div class="boxInfo"><div class="boxTop"><small>{game['skill']}</small><span data-stars="{game['key']}"></span></div><h2>{name}</h2><p>{game['copy']}</p>
        <div><strong data-icon="play">Play</strong>{best}</div></div></a>""")
        body=f"""<div class="wrap arenaTools">{tabs(slug)}
        <button id="audioSwitch" class="btn">Sound on</button></div>
        <section class="wrap matchRoom {'cupRoom' if slug=='club-cup' else ''}">
        <div class="gameGuide"><a class="arcBack" href="/arcade/" data-icon="game">All games</a>
        <h1>{name}<span>.</span></h1><p>{game['rules']}</p><p class="nextStar" data-next="{game['key']}"></p></div>
        <div id="gameBoard" data-game="{slug}"></div>
        </section>"""+adjacent('arcade',games,i)
        page('arcade',body,slug,name,game['copy'])
        index.append([name,url,'Arcade',game['copy']+' football games '+game['skill']])
        source={'penalty':'web/penalty.js','club-cup':'web/cup.js'}.get(slug,'web/arcade.js')
        listings.append(f'<a href="{url}"><strong>{name}</strong><code>{source}</code><span>Arcade · {game["skill"]}</span></a>')
    return featured, ''.join(shelf)

