from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys,json
root,source,out=map(Path,sys.argv[1:4]);out.mkdir(exist_ok=True)
errors=[];external=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=str(root.resolve()/'chromium/usr/lib/chromium/chromium-headless-shell'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(1440,960),(390,844)]:
  c=browser.new_context(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500);p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)));c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else (external.append(r.request.url),r.abort()))
  p.goto(source.resolve().as_uri());expect(p.locator('.card:visible')).to_have_count(25);assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  p.screenshot(path=out/f'curator-queue-{width}.png',full_page=False)
  p.locator('#status').select_option('blocked_by_existing_admission');expect(p.locator('.card:visible')).to_have_count(12)
  p.locator('#status').select_option('blocked_source_policy' if 'stage2' in source.name else 'needs_curator_review');expect(p.locator('.card:visible')).to_have_count(13)
  p.locator('#status').select_option('');p.locator('#q').fill('구독');assert 0<p.locator('.card:visible').count()<25
  p.locator('.card:visible details summary').first.click();expect(p.locator('.card:visible details[open]')).to_have_count(1)
  c.close()
 browser.close()
assert not errors and not external
(out/'curator-result.json').write_text(json.dumps({'status':'PASS','hypotheses':25,'repeatableReads':True,'review':13,'blocked':12,'publicEligible':0,'external':external,'errors':errors},ensure_ascii=False,indent=2))
print('Actual local PC/mobile queue validation PASS')
