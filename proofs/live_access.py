"""Exercise the published lock, then run app regressions with an ephemeral
test identity. No owner credentials or production switch in the application.
The test browser alone substitutes a disposable verification key in transit.
"""
import json
import re
import subprocess
from urllib.parse import urlparse


class SignedTestBrowser:
    def __init__(self, browser, url, proof):
        self.browser, self.url = browser, url
        self.close = browser.close
        context=browser.new_context(service_workers='block', reduced_motion='reduce')
        page=context.new_page()
        try:
            for route in ('?arrival=skip','legacy.html#/system','pillars/kin/','pillars/mythos/fort/'):
                page.goto(url+route,wait_until='domcontentloaded')
                page.wait_for_selector('#pk-lock-in',timeout=15000)
                assert not page.locator('#app,#world,#view,#atlas-shell').count()
            proof('ACCESS-1','Anonymous visitors see the published password screen',True,
                  'City, deck, Kin and Fort. Remaining application tests use an isolated test identity.')
        except Exception as exc:
            proof('ACCESS-1','Anonymous visitors see the published password screen',False,str(exc)[:180])
            raise
        finally:
            context.close()
        # Make a fresh fixture in memory. It cannot unlock the published Hub.
        result=subprocess.check_output(['node','--input-type=module','-e','''
          import {subtle} from 'node:crypto';
          const pair=await subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
          const issued=Date.now()-1000;
          const payload=JSON.stringify(['prometheus-hub-v1',process.argv[1],'owner',issued]);
          const signature=await subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,Buffer.from(payload));
          const pub=await subtle.exportKey('raw',pair.publicKey);
          console.log(JSON.stringify([Buffer.from(pub).toString('base64url'),
            JSON.stringify({issued,signature:Buffer.from(signature).toString('base64url')})]));
        ''',url],text=True)
        self.pub,self.pass_text=json.loads(result)
        self.key='ph.entry.v1.'+urlparse(url).path+'.owner'

    def new_context(self,**kwargs):
        c=self.browser.new_context(**kwargs)
        def fixture(route):
            response=route.fetch()
            body,n=re.subn(r'^  const identity = .*;$','  const identity = '+json.dumps({'pub':self.pub})+';',
                           response.text(),flags=re.M)
            assert n==1,'Test identity requires the published access module'
            route.fulfill(response=response,body=body)
        c.route(self.url+'deck/access.js',fixture)
        c.add_init_script('if(location.href.startsWith('+json.dumps(self.url)+'))localStorage.setItem('+
                          json.dumps(self.key)+','+json.dumps(self.pass_text)+');')
        return c
