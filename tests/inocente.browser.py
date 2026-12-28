"""One-off gift acceptance test: run from /tmp/browser using the hidden lovable test session.
Requires this account has not redeemed the 28 December gift yet; never reset real accounts.
"""
import asyncio
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context

async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser,viewport={"width":1280,"height":1800})
  page=await context.new_page()
  page.on('pageerror',lambda e: print('PAGEERROR:',e))
  observed={}
  def request_seen(r):
   if '/rest/v1/' in r.url and 'authorization' in r.headers:
    observed['base']=r.url.split('/rest/v1/')[0]
    observed['headers']={k:v for k,v in r.headers.items() if k in ('authorization','apikey')}
  page.on('request',request_seen)
  try:
   await page.goto('http://localhost:8080/misiones',wait_until='domcontentloaded')
   await expect(page.get_by_role('button',name='Trukatu',exact=True)).to_be_enabled()
   identity=await context.request.get(observed['base']+'/auth/v1/user',headers=observed['headers'])
   assert identity.ok and (await identity.json())['id']=='1e90a4ed-cac0-45b6-a64b-e81b167caa19', 'Solo se permite la cuenta de pruebas oculta'
   await page.get_by_role('textbox',name='BZG-PARTIDO-2025',exact=True).fill('inocente')
   async with page.expect_response(lambda r:'/rpc/claim_qr' in r.url) as claimed:
    await page.get_by_role('button',name='Trukatu',exact=True).click()
   assert (await claimed.value).ok, 'Canje rechazado'
   await expect(page.get_by_text('Inozentzen gutunazala lortuta! Ireki zure taldean.',exact=True)).to_be_visible()
   print('check ok: canje de inocente')
   await page.get_by_role('textbox',name='BZG-PARTIDO-2025',exact=True).fill('inocente')
   async with page.expect_response(lambda r:'/rpc/claim_qr' in r.url) as duplicate:
    await page.get_by_role('button',name='Trukatu',exact=True).click()
   duplicate_data=await (await duplicate.value).json()
   assert 'canjeado' in duplicate_data['message']
   print('check ok: solo un canje por usuario')
   await page.get_by_role('link',name='Joan nire taldera',exact=True).click()
   special=page.get_by_role('button',name='Inozentzen gutunazala',exact=True)
   await expect(special).to_be_enabled()
   await special.screenshot(path='/tmp/browser/inocente/button.png')
   async with page.expect_response(lambda r:'/rpc/open_sobre' in r.url) as opened:
    await special.click()
   response=await opened.value
   assert response.ok
   cards=await response.json()
   assert len(cards)==1, f'El sobre debe dar una sola carta, dio {len(cards)}'
   assert cards[0]['p_rareza']=='legendario', f'La carta no es legendaria: {cards[0]["p_rareza"]}'
   print('check ok: una sola carta legendaria asegurada')
   dialog=page.get_by_role('dialog')
   await expect(dialog).to_be_visible()
   await expect(dialog.get_by_text('1 / 1',exact=True)).to_be_visible()
   await dialog.get_by_role('button',name='Amaitu',exact=True).click()
   await expect(dialog).not_to_be_visible()
   await expect(special).to_have_count(0)
   print('check ok: revelado y saldo consumido')
   no_balance=await context.request.post(observed['base']+'/rest/v1/rpc/open_sobre',headers=observed['headers'],data={'_tipo':'inocente'})
   assert not no_balance.ok and 'sin sobres inocente' in (await no_balance.json())['message']
   print('check ok: no puede abrirse otro sobre sin saldo')
  except Exception:
   print('FAILED at',page.url)
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/inocente/failure.png')
   raise
  await browser.close()
asyncio.run(main())
