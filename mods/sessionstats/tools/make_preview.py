#!/usr/bin/env python3
"""Render the actual UI with synthetic input processed by the real stats core.

No fixture or demo data is included in the game .wotmod. This tool is optional.
"""
import base64
import copy
from datetime import datetime, timezone
from html import escape
import json
import math
import os
from pathlib import Path
import re
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'src'))
from grz_session_stats import VERSION
from grz_session_stats.core import StatsService
from grz_session_stats.appearance import CONFIG_FILENAME, load_config, build_presentation
from grz_session_stats.localization import Localizer
from grz_session_stats.date_locale import resolve_date_settings
from grz_session_stats.graphs import catalog
from grz_session_stats.panel_settings import settings_values
from grz_session_stats.projection import ScopeIndex, contribution


def preview_snapshot(service, version, manual):
    snapshot = service.snapshot()
    snapshot['version'] = version
    for name, scope in snapshot['scopes'].items():
        token = manual if name == 'manual' else 'launch'
        # The fixture state is fixed. Do not publish the temporary ledger's
        # random manual period and index generation identifiers.
        scope['period_id'] = scope['data_revision'] = scope['order_epoch'] = 'preview-' + token
        for battle in scope['battles']:
            battle['vehicle_id'] = service.result_context(battle['id']).get('vehicle_id')
    return snapshot


def snapshots(version, include_workspace=False):
    # Deliberately synthetic tank IDs and reference values, never a substitute
    # for the real WG table bundled in data/wn8exp.json.
    expected = {'header': {'version': 'example', 'source': 'synthetic'}, 'data': [
        {'IDNum':101, 'expDamage':1800, 'expFrag':1.0, 'expSpot':1.5, 'expDef':0.8, 'expWinRate':51},
        {'IDNum':202, 'expDamage':1650, 'expFrag':0.95, 'expSpot':1.2, 'expDef':0.8, 'expWinRate':51},
        {'IDNum':303, 'expDamage':1750, 'expFrag':1.0, 'expSpot':1.6, 'expDef':0.75, 'expWinRate':51},
        {'IDNum':404, 'expDamage':1580, 'expFrag':0.9, 'expSpot':1.45, 'expDef':0.7, 'expWinRate':50},
        {'IDNum':505, 'expDamage':1490, 'expFrag':0.9, 'expSpot':1.3, 'expDef':0.7, 'expWinRate':50},
        {'IDNum':606, 'expDamage':1620, 'expFrag':0.95, 'expSpot':1.3, 'expDef':0.75, 'expWinRate':50}]}
    tanks = [(101, 'Leopard 1', 10), (202, 'E 50 M', 10), (303, 'Bat.-Châtillon 25 t', 10),
             (404, 'Standard B', 9), (505, 'Progetto M35 mod. 46', 8), (606, 'AMX 30 1er prototype', 9)]
    maps = [('02_malinovka','Malinovka'), ('11_murovanka','Murovanka'), ('05_prohorovka','Prokhorovka'),
            ('04_himmelsdorf','Himmelsdorf'), ('34_redshire','Redshire')]
    start = datetime(2026,10,20,16,10,tzinfo=timezone.utc).timestamp()
    clock = [start-86400]
    def make_record(i, offset, tank=None):
        tank = tank or tanks[(i // 3) % 3]
        map_info = maps[i % len(maps)]
        credit_income = 57680+i*1417
        # Mix known, zero and unavailable synthetic base earnings.
        credit_base = None if i % 7 == 0 else 0 if i == 1 else 34000+i*733
        repair, ammo, consumables = 7900+i*163, 21200+(i%4)*2280, 3000
        costs = repair+ammo+consumables
        xp_base = 346+((i*137)%907)
        return {'arena_id':str(offset+i), 'started_at':clock[0], 'ended_at':clock[0]+380,
                'vehicle_id':tank[0], 'vehicle_name':tank[1], 'vehicle_tier':tank[2],
                'vehicle_type':'mediumTank', 'map_id':map_info[0], 'map_name':map_info[1],
                'mode':'random', 'outcome':('draw' if i==14 else ('win' if i%2==0 else 'loss')),
                'damage':870+(i*347)%3030, 'frags':i%4, 'spots':i%5, 'defense':i%3,
                'xp_base':xp_base, 'xp_received':xp_base*(2 if i%3 else 5), 'free_xp':84+i*19,
                'complete':True, 'warnings':[],
                'currencies':{
                    'credits':{'income':credit_income, 'costs':costs,'net':credit_income-costs,
                               'income_base':credit_base, 'net_base':credit_base-costs if credit_base is not None else None,
                               'breakdown':{'repair':repair,'ammo':ammo,'consumables':consumables,'directives':0}},
                    'bonds':{'income':7 if i%2==0 else 0, 'costs':6 if i%5==0 else 0,
                             'net':(7 if i%2==0 else 0)-(6 if i%5==0 else 0)},
                    'gold':{'income':0,'costs':0,'net':0}}}
    with tempfile.TemporaryDirectory(prefix='grz-preview-') as directory:
        service = StatsService(directory, 'DEMO:100', 'previous-process', expected, now=lambda:clock[0])
        for i in range(9):
            clock[0] += 420
            record = make_record(i,1000000)
            service.begin_battle(record['arena_id'],record['started_at'],record['vehicle_id'],record['map_id'],'random')
            clock[0] += 390
            service.record_result(record)
        clock[0] = start
        service = StatsService(directory, 'DEMO:100', 'current-process', expected, now=lambda:clock[0],
                               timeline_enabled=include_workspace)
        for i in range(16):
            clock[0] += 120
            record = make_record(i,2000000)
            service.begin_battle(record['arena_id'],record['started_at'],record['vehicle_id'],record['map_id'],'random')
            clock[0] += 390
            service.record_result(record)
        result = preview_snapshot(service, version, 'manual')
        workspace = None
        if include_workspace:
            at = clock[0]
            index = service.graph_index()
            items = [index.records[key[1]][1] for key in index.order]
            fields = ('damage', 'frags', 'spots', 'defense', 'wins')
            for days_ago in range(1, 45):
                for position, tank in enumerate(tanks):
                    for battle in range(2):
                        clock[0] = start - days_ago * 86400 + (battle * 63 + position * 8) * 60
                        number = days_ago * len(tanks) * 2 + position * 2 + battle
                        row = make_record(number, 7000000, tank)
                        row['damage'] = round(2180 + 590 * math.sin(days_ago * 1.15 + position) + position * 85 + 160 * battle)
                        row['outcome'] = 'draw' if number % 19 == 0 else 'win' if (number * 11) % 23 < 13 else 'loss'
                        items.append(contribution(row, service.expected_table))
            demo_index = ScopeIndex('demo-graphs', service.expected_table)
            demo_index.build(items)
            keys = ('started_at', 'vehicle_id', 'map_id', 'vehicle_tier', 'outcome', 'complete',
                    'damage', 'frags', 'spots', 'defense', 'xp_base', 'xp_received', 'free_xp', 'currencies')
            chart_rows = []
            for record, rating, actual, reference in items:
                row = dict((key, record.get(key)) for key in keys)
                row.update(wn8=rating, actual=[actual[key] for key in fields] if actual else None,
                           reference=[reference[key] for key in fields] if reference else None)
                chart_rows.append(row)
            workspace = {'catalog': {language: catalog(demo_index, Localizer(language))
                                     for language in ('en', 'pl', 'ru', 'fr', 'de', 'es', 'uk')},
                         'records': chart_rows, 'at': at,
                         'points': [['demo-point-%02d' % day, start - day * 86400]
                                    for day in range(13, 0, -1)] + [['demo-point-recent', start - 900]],
                         'settings': settings_values(load_config(str(ROOT/CONFIG_FILENAME)), str(Path(directory)/'config.json'))}
            clock[0] = at
        service.reset_manual()
        reset = preview_snapshot(service, version, 'reset')
    return (result, reset, workspace) if include_workspace else (result, reset)


def preview_files(version):
    normal, reset, workspace = snapshots(version, include_workspace=True)
    config = load_config(str(ROOT/CONFIG_FILENAME))
    presentation = build_presentation(config)
    localizer = Localizer(config['language'])
    localizer.date_settings = resolve_date_settings(localizer.language, overrides=config['date_time'])
    fixtures = {'normal':normal,'reset':reset}
    files = {'demo_snapshot.json': json.dumps(fixtures, ensure_ascii=False, indent=2, sort_keys=True)+'\n'}
    localized = {}
    for language in ('en', 'pl', 'ru', 'fr', 'de', 'es', 'uk'):
        translator = Localizer(language, date_settings=localizer.date_settings)
        localized[language] = dict((key, translator.snapshot(copy.deepcopy(snapshot))) for key, snapshot in fixtures.items())
    # Keep regression fixtures canonical; localize the generated preview itself.
    for snapshot in fixtures.values():
        localizer.snapshot(snapshot)
    html = (ROOT/'ui'/'SessionStats.html').read_text(encoding='utf-8')
    # The standalone page has an outer demo toolbar/background. Compile the
    # configured panel first, then retain that page's own host styles last.
    # Runtime appearance is separately covered by the native-model UI tests.
    camo = base64.b64encode((ROOT/'ui'/'session_stats_camo.png').read_bytes()).decode('ascii')
    css = presentation['panel_css'].replace('url("session_stats_camo.png")', 'url("data:image/png;base64,'+camo+'")')
    js = (ROOT/'ui'/'session_stats.js').read_text(encoding='utf-8')
    wn8 = (ROOT/'ui'/'wn8.js').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="session_stats.css">', '<style>\n'+css+'\n</style>')
    html = html.replace('<script src="wn8.js"></script>', '<script>\n'+wn8+'\n</script>')
    workspace_css = (ROOT/'ui'/'session_stats_workspace.css').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="session_stats_workspace.css">', '<style>\n'+workspace_css+'\n</style>')
    for asset in ('session_stats_charts.js', 'session_stats_workspace.js'):
        source = (ROOT/'ui'/asset).read_text(encoding='utf-8')
        html = html.replace('<script src="'+asset+'"></script>', '<script>\n'+source+'\n</script>')
    html = re.sub(r'<script(?: type="module")? src="session_stats.js"></script>',
                  lambda m:'<script>\n'+js+'\n</script>', html)
    controller = (ROOT/'preview/controller.js').read_text(encoding='utf-8')
    demo = '<script>window.GRZ_DEMO_LANGUAGES = '+(ROOT/'data/languages.json').read_text(encoding='utf-8').replace('</','<\\/')+';window.GRZ_DEMO_FIXTURES = '+json.dumps(fixtures,ensure_ascii=False,separators=(',',':'),sort_keys=True).replace('</','<\\/')+';window.GRZ_DEMO_LOCALIZED = '+json.dumps(localized,ensure_ascii=False,separators=(',',':'),sort_keys=True).replace('</','<\\/')+';window.GRZ_DEMO_WORKSPACE = '+json.dumps(workspace,ensure_ascii=False,separators=(',',':'),sort_keys=True).replace('</','<\\/')+';</script>'
    html = html.replace('<body>', '<body>\n<div class="demo-toolbar"><span data-i18n="preview.label">Preview · synthetic data</span><button id="demo-reopen" type="button" data-i18n="preview.open">Open panel</button><button id="demo-restart" type="button" data-i18n="preview.restore">Restore example</button></div>')
    html = html.replace('</body>',demo+'\n<script>\n'+controller+'\n</script>\n</body>')
    preview_css = '''
body { height:auto; min-height:100%; padding:12px; background:#20221c; }
html { overflow:auto; }
.ss-window { margin:0 auto; }
.demo-toolbar { display:flex; align-items:center; max-width:700px; margin:0 auto 8px;
 font:12px Arial,sans-serif; color:#c1bfad; }
.demo-toolbar span { display:block; margin-right:auto; }
.demo-toolbar button { display:block; font:12px Arial,sans-serif; color:#d9d4b8;
 background:#35382b; border:1px solid #616047; padding:5px 8px; margin-left:6px; }
@media(max-width:430px) { body{padding:4px;} .demo-toolbar{font-size:11px;flex-wrap:wrap;}
.demo-toolbar span{width:100%;margin-bottom:5px;} }
'''
    html=html.replace('</head>', '<style>'+preview_css+'</style>\n</head>')
    files['PREVIEW.html'] = html
    # Keep the independent icon preview on the actual shipped stylesheet.
    footer_path = ROOT/'preview/footer-icon.html'
    footer_css = (ROOT/'ui'/'footer.css').read_text(encoding='utf-8')
    footer_html = footer_path.read_text(encoding='utf-8')
    footer_html = re.sub(r'<html lang="[^"]*">',
                         lambda unused:'<html lang="'+localizer.language+'">', footer_html)
    footer_html = re.sub(r'<title>.*?</title>',
                         lambda unused:'<title>'+escape(localizer.text('title'))+'</title>', footer_html)
    footer_html = re.sub(r'(<button id="grz-session-stats-footer-button"[^>]*)(>)',
        lambda match:re.sub(r'(aria-label|title)="[^"]*"',
            lambda attribute:attribute.group(1)+'="'+escape(localizer.text('footer.idle'), quote=True)+'"',
            match.group(1))+match.group(2), footer_html)
    footer_html = re.sub(r'(<span class="grz-session-footer-rating"[^>]*>).*?(</span>)',
        lambda match:match.group(1)+escape(localizer.text('metric.wn8'))+match.group(2), footer_html)
    footer_html, count = re.subn(r'(<style id="grz-footer-styles">).*?(</style>)',
        lambda m:m.group(1)+'\n'+footer_css+'\n'+m.group(2), footer_html, flags=re.S)
    if count != 1:
        raise ValueError('Static footer preview stylesheet marker is missing')
    marker = '<style id="grz-footer-appearance">'
    appearance_style = marker+'\n'+presentation['footer_css']+'\n</style>'
    if marker in footer_html:
        footer_html = re.sub(r'<style id="grz-footer-appearance">.*?</style>',
            lambda m:appearance_style, footer_html, flags=re.S)
    else:
        footer_html = footer_html.replace('</head>', appearance_style+'\n</head>')
    files['footer-icon.html'] = footer_html
    summary = normal['scopes']['launch']['summary']
    return files, {'launch_battles':summary['battles'], 'wn8':summary['wn8'],
                   'manual_battles':normal['scopes']['manual']['summary']['battles']}


def main():
    output = ROOT/'preview'
    version = os.environ.get('SESSIONSTATS_VERSION', VERSION)
    files, summary = preview_files(version)
    for name, contents in files.items():
        (output/name).write_bytes(contents.encode('utf-8'))
    path = output/'PREVIEW.html'
    print(json.dumps(dict(summary, preview=str(path), bytes=path.stat().st_size), ensure_ascii=False))


if __name__=='__main__': main()
