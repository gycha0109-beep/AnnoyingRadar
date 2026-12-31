from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys,json
root=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
host='http://127.0.0.1:55484';errors=[];external=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=str(root/'chromium/usr/lib/chromium/chromium-headless-shell'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(1440,960),(390,844)]:
  c=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500);p=c.new_page();p.set_default_timeout(25000);p.on('pageerror',lambda e:errors.append(str(e)));c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(host) else (external.append(r.request.url),r.abort()))
  p.goto(host);expect(p.locator('.radar-problem-card')).to_have_count(3);assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  p.screenshot(path=out/f'public-home-{width}.png',full_page=True)
  p.get_by_role('searchbox').count()
  p.locator('#radar-search-input').fill('헬스장');p.get_by_role('button',name='검색').click();expect(p.locator('.radar-problem-card')).to_have_count(1)
  p.locator('.radar-problem-card').first.click();expect(p.get_by_role('heading',name='사람들은 실제로 이렇게 말했습니다')).to_be_visible();expect(p.locator('.radar-evidence-list')).to_be_visible();assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  p.screenshot(path=out/f'public-detail-{width}.png',full_page=True);p.get_by_role('link',name='문제 탐색',exact=True).click();expect(p.locator('.radar-problem-card')).to_have_count(3);c.close()
 browser.close()
assert not errors,errors;assert not external,external
(out/'result.json').write_text(json.dumps({'status':'PASS','publicProblems':3,'viewport':['1440x960','390x844'],'checks':['home','search','detail evidence','return'],'errors':errors,'external':external},ensure_ascii=False,indent=2))
print('Actual source public UI PC/mobile four journeys passed, read-only snapshot.')
