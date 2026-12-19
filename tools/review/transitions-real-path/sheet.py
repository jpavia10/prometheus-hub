import json, sys
from PIL import Image, ImageDraw, ImageFont
def sheet(run, key, title, out, step=120, span=2400, cols=7):
    shots=run[key]; picks=[]; t=0; j=0
    while t<=span and shots:
        best=min(shots,key=lambda s:abs(s[0]-t)); picks.append((t,best)); t+=step
    W,H=192,416; rows=(len(picks)+cols-1)//cols
    img=Image.new("RGB",(cols*W,rows*(H+22)+44),(16,18,24)); d=ImageDraw.Draw(img)
    try: f=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",13); fb=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",15)
    except Exception: f=fb=ImageFont.load_default()
    d.text((8,8),title,fill=(240,220,170),font=fb); d.text((8,26),"EMULATED: headless Chrome (SwiftShader) at 384x832 touch, local server of the branch. Not a phone.",fill=(170,170,170),font=f)
    for i,(t,(ts,p)) in enumerate(picks):
        x=(i%cols)*W; y=44+(i//cols)*(H+22)
        im=Image.open(p).convert("RGB").resize((W,H)); img.paste(im,(x,y)); d.text((x+4,y+H+3),f"+{t} ms",fill=(220,220,220),font=f)
    img.save(out,quality=82); print(out,len(picks))
run=json.load(open(sys.argv[1])); name=sys.argv[2]; dest=sys.argv[3]
sheet(run,"in",f"{name}: tap 'Step inside' -> arrival journey -> room","%s/%s-in.jpg"%(dest,name))
sheet(run,"out",f"{name}: tap the room's way out -> return journey -> city","%s/%s-out.jpg"%(dest,name),span=1800)
