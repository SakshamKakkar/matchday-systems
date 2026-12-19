from html import escape
routes = {
 'StadiumOS':('red','Fans|Queue|Hold|Payment|Ticket','8 requests|Admission|45 seconds|Recoverable|One receipt'),
 'PitchVision':('blue','Frame|Masks|Tracks|Zone|Replay','Local video|Kit colours|Predict IDs|Ball entry|Silent clip'),
 'ScoutIQ Pro':('violet','Players|Vectors|Models|Fit|Shortlist','CSV ratings|11 features|Fee + rating|Team style|Export'),
 'ZO Play':('orange','Viewers|Funnel|Pricing|Margin|Payback','20K sample|5 channels|Test paywall|Check lift|Compare'),
 'Multi-Bank FinOps':('blue','Banks|SQL|Ratios|Risk|Dashboard','3 banks|Staging|Anomalies|Stress test|Compare'),
 'StoryOps Copilot':('violet','Reviews|Labels|Quotes|Review|Report','Feedback|Categorise|Validate|Human check|Export'),
 'Indoor WiFi Navigation':('green','WiFi|Signals|Location|Route|Android','Scan|Fingerprint|Cosine KNN|Dijkstra|Directions'),
 'MatchFlow':('green','Match|Stream|Replay|xG|Shot map','Fixture|SSE|Sequence ID|Estimate|By player'),
 'SeatLock':('orange','Fans|Requests|Hold|Confirm|Seat','6 fans|HTTP|30 seconds|Token|A07'),
 'LedgerLoop':('violet','Wallet|Risk|Journal|Receipt|Balance','Transfer|Rules|Dual entry|Retry ID|Reconcile'),
 'PocketKV':('green','Client|TCP|Cache|Save|Replica','RESP2|Parser|LRU|Snapshot|Read only'),
 'ScoutIQ':('red','Players|Skills|Fit|Budget|Compare','36 profiles|5 ratings|Weights|Price limit|Radar'),
 'Penalty':('green','Aim|Timing|Shot|Keeper|Score','3 lanes|Green band|Kick|Dive|5 attempts')
}
paints=dict(red=('#cf204f','#ffe4e1'),blue=('#175dce','#e1edff'),violet=('#7639bd','#f0e6ff'),orange=('#bd510c','#ffebd1'),green=('#007657','#dcf7e7'))
def diagram(name):
    theme,labels,captions=routes[name]
    colour,paper=paints[theme]
    points=[(72,72),(244,72),(405,72),(341,196),(105,196)]
    track='M72 72H442L481 111V157L442 196H105'
    inset=''
    if name in ('StadiumOS','SeatLock','LedgerLoop'):
        track='M72 72H148L179 39H304L337 72H444L476 104V164L444 196H105'
        inset='<path d="M148 72L179 105H304L337 72M148 72H337" stroke-dasharray="6 8" opacity=".65" stroke-width="4"/>'
        points[1]=(244,39)
    elif name in ('PitchVision','MatchFlow','Penalty','Indoor WiFi Navigation'):
        track='M72 72H445L480 107V161L445 196H288L253 231H105'
        points[4]=(105,231)
        inset=f'<g transform="translate(142 126)" stroke-width="2.5"><rect width="110" height="59" rx="6" fill="{paper}"/><circle cx="55" cy="29.5" r="13"/><path d="M55 0V59M0 15H15V44H0M110 15H95V44H110"/><path d="M21 30L50 14 84 38" stroke-dasharray="3 5"/><g stroke="white" fill="{colour}"><circle cx="21" cy="30" r="6"/><circle cx="50" cy="14" r="6"/><circle cx="84" cy="38" r="6"/></g></g>'
    elif name in ('ScoutIQ Pro','ScoutIQ','Multi-Bank FinOps','ZO Play'):
        points[1]=(235,72)
        track='M72 72H467V196H105'
        inset=''.join(f'<path stroke-width="11" opacity="{.4+i*.12}" d="M{175+i*21} 165v-{v}"/>' for i,v in enumerate([16,32,25,44,36,51]))
    elif name=='PocketKV':
        points=[(68,68),(234,68),(404,68),(349,202),(91,202)]
        track='M68 68H445L474 97V171L443 202H91'
        inset=''.join(f'<rect x="{148+(i%6)*22}" y="{121+(i//6)*22}" width="18" height="18" rx="4" fill="{colour}" opacity="{.2+((i*5)%7)*.12}" stroke="none"/>' for i in range(18))
    else:
        inset='<path d="M132 72L157 47H180L205 72" opacity=".65" stroke-width="3.5" stroke-dasharray="4 7"/>'
    def node(i,xy):
        x,y=xy
        icon='<circle r="12"/>' if i in [0,4] else '<path d="M0-11 12 9H-12Z" stroke-linejoin="round"/>'
        return f'<g transform="translate({x} {y})"><g fill="#fffdf7" stroke="{colour}" stroke-width="5">{icon}</g><text y="{-22 if y<50 else -27 if i<3 else 30 if y>220 else 37}" font-weight="700" font-size="21">{escape(labels.split("|")[i])}</text><text y="{94 if y<50 else 37 if i<3 else -24}" font-size="16" opacity=".85">{escape(captions.split("|")[i])}</text></g>'
    return f"""<div class="diagram" style="--route:{colour};--paper:{paper}"><svg viewBox="0 -20 520 302" aria-label="{escape(labels.replace('|',', '))}" role="img">
    <g stroke="{colour}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="{track}"/>
    {inset}</g>
    <g class="traveller"><circle r="6.5" fill="#2b1441" stroke="white" stroke-width="2"/><animateMotion path="{track}" dur="7s" repeatCount="indefinite"/></g>
    <g text-anchor="middle" fill="#291b41">{''.join(node(i,p) for i,p in enumerate(points))}</g></svg></div>"""
def card(p):
    c,paper=paints[routes[p['name']][0]]
    text=p['copy'] if 'copy' in p else p['area']
    return f"""<a href="{p['url']}" class="blueprint" style="--route:{c};--paper:{paper}">{diagram(p['name'])}<div><h3>{p['name']}</h3><p>{escape(text)}</p></div></a>"""
def front(labs,works,games):
    return f"""<section class="wrap frontProjects">
    <div class="sectiontop"><h2>How the projects work</h2><a href="/projects/">All projects</a></div>
    <div class="frontGrid">{''.join(card(labs[i]) for i in [5,6,7,3])}</div></section>
    <section class="wrap frontMore"><div class="sectiontop"><h2>Product case studies</h2><a href="/projects/">All case studies</a></div>
    <div class="compact">{''.join(f'<a href="{p["url"]}"><h3>{p["name"]}</h3><p>{escape(p["summary"])}</p></a>' for p in works)}</div></section>
    <section class="wrap frontMore"><div class="sectiontop"><h2>Matchday Arcade</h2><a href="/arcade/">All games</a></div>
    <div class="compact">{''.join(f'<a href="{games[i]["url"]}"><h3>{games[i]["name"]}</h3><p>{games[i]["copy"]}</p></a>' for i in range(len(games)))}</div></section>"""
