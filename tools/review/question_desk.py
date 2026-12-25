"""Native Athenaeum workflow in disposable contexts using synthetic new records only."""
from living_city import (ROOT, Handler, ThreadingHTTPServer, capture, os, partial,
                         sync_playwright, threading)
SIZES=[(390,844),(844,390),(1440,900),(3440,1440)]

def verify(browser,url,w,h):
    ctx=browser.new_context(viewport={"width":w,"height":h},has_touch=w<950,
                            service_workers='block',reduced_motion="reduce")
    ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    q=ctx.new_page()
    q.set_default_timeout(16000)
    errors=[]
    q.on('pageerror',lambda e:errors.append(str(e)))
    q.on("response",lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
    page=url+'pillars/athenaeum/'
    q.goto(page+'#questions')
    q.wait_for_selector(".qd-route")
    def check_bounds():
        assert q.evaluate('''()=>document.documentElement.scrollWidth<=innerWidth &&
            [...document.querySelectorAll('#questions button,#questions input,#questions select')].filter(el=>el.offsetHeight)
              .every(el=>el.offsetHeight>=48 && el.offsetWidth>=48 && el.getBoundingClientRect().right<=innerWidth+1)''')
    check_bounds()
    snapshot="()=>JSON.parse(localStorage.getItem('prometheus.athenaeum.ideas'))"
    original=q.evaluate(snapshot)
    assert q.locator(".qd-route").count()>=3
    assert q.locator('.qd-catalog select option').count()>3
    routes=q.locator(".qd-route")
    for i in range(3):
        key=routes.nth(i)
        label=key.locator("span").inner_text()
        key.focus()
        key.scroll_into_view_if_needed()
        offset=q.locator(".qd-list").evaluate('e=>e.scrollTop')
        key.press("Enter")
        q.wait_for_selector(".current h2")
        assert q.locator(".current h2").inner_text()==label
        assert q.locator(".qd-why p").inner_text().strip()
        q.locator(".current summary").click()
        q.wait_for_selector(".current details[open] code")
        assert q.locator(".current code").inner_text().startswith("athenaeum/")
        if i==0:q.locator(".qd-pin").click()
        if i==1:
            q.locator(".qd-compare").click()
            q.wait_for_selector(".held")
            assert q.locator(".qd-page").count()==2
            assert q.locator(".qd-path li").count()>=1
            check_bounds()
            capture(q,"comparison-"+str(w))
            q.locator(".qd-why button").click()
            assert not q.locator(".qd-path").count() or 'proposed' not in q.locator(".qd-path").inner_text().lower()
            q.keyboard.press("Escape")
            assert q.locator(".held").count()==0
            q.locator(".qd-release").click()
        else:
            check_bounds()
            if i==0:capture(q,"reading-"+str(w))
        q.keyboard.press("Escape")
        q.wait_for_selector(".qd-list")
        assert key.evaluate("b=>b===document.activeElement")
        assert abs(offset-q.locator(".qd-list").evaluate("el=>el.scrollTop"))<2
    assert q.evaluate(snapshot)==original
    # Keep a new idea, then use the native reader to find and amend that exact record.
    q.locator(".qd-top .qd-accent").click()
    q.locator('.ath-form [name=title]').fill("Solarium winter prism")
    q.locator('.ath-form [name=body]').fill("Observe the edge of the daylight.")
    q.locator('.ath-form [type=submit]').click()
    q.wait_for_url("**/#idea/*")
    data=q.evaluate(snapshot)
    assert len(data)==len(original)+1
    item=next(i for i in data if i['title']=='Solarium winter prism')
    assert item['body']=='Observe the edge of the daylight.'
    q.go_back()
    q.wait_for_selector(".qd-route")
    field=q.locator(".qd-catalog input")
    field.fill(item['title'])
    q.locator(".qd-route").filter(has_text=item['title']).first.click()
    assert q.locator(".current .qd-body").inner_text()==item['body']
    assert q.url.endswith("#questions") and item['title'] not in q.url
    q.locator(".qd-pin").click()
    q.locator(".qd-editor").click()
    # 22 Dec 2026 (the second room): the idea page asks "Write more about this idea" and keeps it with "Keep it"
    q.wait_for_selector('[aria-label="Write more about this idea"]')
    q.locator('[aria-label="Write more about this idea"]').fill("Track the light at the equinox.")
    q.locator('[aria-label="This changes my mind"]').check()
    q.locator(".ath-add").filter(has=q.locator("textarea")).get_by_role("button",name="Keep it",exact=True).click()
    q.go_back()
    q.wait_for_selector(".qd-release")
    assert field.input_value()==item['title']
    assert q.locator(".current .qd-body").inner_text()==item['body']
    q.locator(".current select").select_option(index=1)
    q.locator(".qd-compare").click()
    assert q.locator(".current .qd-body").inner_text()=="Track the light at the equinox."
    assert q.locator(".held .qd-body").inner_text()==item['body']
    assert q.locator(".current code").text_content().endswith("#chain[0]")
    assert q.locator(".held code").text_content().endswith("#origin")
    assert q.locator(".current select option:checked").inner_text().startswith("Changed position")
    assert q.locator(".held code").text_content().split("#")[0]==q.locator(".current code").text_content().split("#")[0]
    q.reload()
    # V4.2 (DELIVERY item 3, 17 Dec 2026): the investigation resumes after a reload: the same question, the reading at the
    # refinement and the pin; "Back to paths" returns to the routes (on a phone the reading fills the screen)
    q.wait_for_selector(".qd-release")
    assert field.input_value()==item['title']
    assert q.locator(".current .qd-body").inner_text()=="Track the light at the equinox."
    if not q.locator(".qd-route").first.is_visible(): q.get_by_role("button",name="Back to paths").click()
    q.wait_for_selector(".qd-route")
    revised=q.evaluate(snapshot)
    assert [r for r in revised if r["id"]!=item["id"]]==original
    found=next(r for r in revised if r["id"]==item["id"])
    assert found["body"]==item["body"] and len(found['chain'])==1
    assert found["chain"][0]["kind"]=="position-change"
    q.evaluate("""()=>{const lock=document.createElement('aside');lock.id='pk-lock';document.body.appendChild(lock)}""")
    q.wait_for_function("!document.querySelector('.qd-list')")
    assert item["title"] not in q.locator('#questions').text_content()
    q.evaluate("document.getElementById('pk-lock').remove()")
    q.wait_for_selector('.qd-layout')                     # unlocked: the desk returns with the investigation resumed
    if not q.locator('.qd-route').first.is_visible(): q.get_by_role("button",name="Back to paths").click()
    q.wait_for_selector('.qd-route')
    assert not errors,errors
    print('PASS',w,h,'three paths, focus and scroll, compare, proposal filter, native capture, exact search, append, reload resumes, lock')
    ctx.close()

def offline(browser,url):
    ctx=browser.new_context(viewport={"width":390,"height":844},reduced_motion="reduce")
    q=ctx.new_page()
    q.set_default_timeout(16000)
    js=[]
    q.on("pageerror",lambda e:js.append(str(e)))
    q.goto(url+"?arrival=skip")
    q.wait_for_function("!!navigator.serviceWorker.controller",timeout=120000)
    ctx.set_offline(True)
    q.goto(url+"city-atlas/interiors/?room=athenaeum&object=3")
    q.wait_for_function("document.querySelector('#art').hidden")
    q.locator("#open").click()
    q.wait_for_url("**/pillars/athenaeum/#questions")
    q.wait_for_selector(".qd-route")
    q.locator(".qd-route").first.click()
    q.locator(".qd-pin").click()
    q.keyboard.press("Escape")
    q.locator(".qd-route").nth(1).click()
    q.locator(".qd-compare").click()
    q.wait_for_selector(".held")
    q.go_back()
    q.wait_for_selector('#objects [aria-pressed="true"]')
    assert q.locator("#objects button").nth(2).get_attribute("aria-pressed")=="true"
    assert not js,js
    print("PASS installed worker, offline unvisited illustration, desk, pinned comparison and selected-object return")
    ctx.close()

if __name__=="__main__":
    ThreadingHTTPServer.request_queue_size=128
    srv=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=['--enable-unsafe-swiftshader'])
            try:
                url="http://127.0.0.1:%d/"%srv.server_port
                offline(b,url)
                for size in SIZES:verify(b,url,*size)
            finally:b.close()
    finally:srv.shutdown();srv.server_close()
