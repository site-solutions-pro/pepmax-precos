import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F='/tmp/vial/fonts/'
def font(name, size, var):
    f=ImageFont.truetype(F+name, size); f.set_variation_by_name(var); return f
BASE='/home/user/pepmax-precos/peptides/assets/images/tesamorelina-approved-v2.webp'
X0,X1,Y0,Y1=219,831,598,1302
CY=(32,223,247); LIME=(184,255,60)
def spaced(d, xy, text, f, fill, sp, anchor_center=True, W=None):
    ws=[d.textlength(c,font=f) for c in text]; tot=sum(ws)+sp*(len(text)-1)
    x=(W-tot)/2 if anchor_center else xy[0]; y=xy[1]
    for c,w in zip(text,ws):
        d.text((x,y),c,font=f,fill=fill); x+=w+sp
def label(name, dose, sku):
    W,H=X1-X0,Y1-Y0
    # base with cylinder shading
    xs=np.linspace(-1,1,W)
    shade=0.38+0.62*np.sqrt(np.clip(1-xs**2,0,1))
    base=np.zeros((H,W,3)); base[:]=np.array([12,17,21])
    base*=shade[None,:,None]
    img=Image.fromarray(base.clip(0,255).astype('uint8')).convert('RGBA')
    d=ImageDraw.Draw(img)
    # top hairline frame
    d.rectangle([0,0,W,6],fill=(20,32,38)); d.rectangle([0,H-6,W,H],fill=(20,32,38))
    # brand
    fb=font('SpaceGrotesk.ttf',84,b'Bold')
    pw=d.textlength('Pep',font=fb); mw=d.textlength('MAX',font=fb); x=(W-pw-mw)/2
    d.text((x,52),'Pep',font=fb,fill=(244,248,250)); d.text((x+pw,52),'MAX',font=fb,fill=CY)
    fm=font('JetBrainsMono.ttf',20,b'Medium')
    spaced(d,(0,152),'RESEARCH LAB SUPPLY',fm,(130,150,158),5,W=W)
    d.line([(W/2-120,196),(W/2+120,196)],fill=(38,58,66),width=2)
    # name
    size=118
    while True:
        fn=font('SpaceGrotesk.ttf',size,b'Bold')
        if d.textlength(name,font=fn)<=400 or size<=44: break
        size-=4
    bb=d.textbbox((0,0),name,font=fn); nh=bb[3]-bb[1]
    ny=300-nh/2-bb[1]
    d.text(((W-d.textlength(name,font=fn))/2,ny),name,font=fn,fill=(255,255,255))
    fs=font('JetBrainsMono.ttf',21,b'Medium')
    spaced(d,(0,372),'LYOPHILIZED · RESEARCH GRADE',fs,(150,170,178),4,W=W)
    # dose pill
    fd=font('SpaceGrotesk.ttf',58,b'Bold')
    tw=d.textlength(dose,font=fd); pw2=tw+70; px=(W-pw2)/2; py=430
    d.rounded_rectangle([px,py,px+pw2,py+84],radius=42,fill=CY)
    bb=d.textbbox((0,0),dose,font=fd)
    d.text(((W-tw)/2,py+42-(bb[1]+bb[3])/2),dose,font=fd,fill=(3,16,20))
    # accent line
    for i in range(240):
        t=i/239; c=tuple(int(CY[k]*(1-t)+LIME[k]*t) for k in range(3))
        d.line([(W/2-120+i,560),(W/2-120+i,563)],fill=c)
    fr=font('JetBrainsMono.ttf',22,b'Bold')
    spaced(d,(0,584),'FOR RESEARCH USE ONLY',fr,(235,242,244),3,W=W)
    fn2=font('JetBrainsMono.ttf',16,b'Medium')
    spaced(d,(0,620),'NOT FOR HUMAN OR VETERINARY USE',fn2,(120,138,146),2,W=W)
    spaced(d,(0,650),'SKU '+sku,fn2,(120,138,146),2,W=W)
    # glossy specular band + edge darkening on top of print
    arr=np.array(img).astype(float)
    spec=np.exp(-((xs+0.42)/0.10)**2)*0.16+np.exp(-((xs-0.55)/0.06)**2)*0.07
    arr[...,:3]=arr[...,:3]+(255-arr[...,:3])*spec[None,:,None]
    edge=0.55+0.45*np.sqrt(np.clip(1-xs**2,0,1))**0.6
    arr[...,:3]*=edge[None,:,None]
    return Image.fromarray(arr.clip(0,255).astype('uint8'))
def make(name,dose,sku,out):
    base=Image.open(BASE).convert('RGBA')
    lab=label(name,dose,sku)
    # mask matching glass silhouette per row
    m=np.zeros((Y1-Y0,X1-X0),dtype='uint8'); m[:, 1:-1]=255
    mask=Image.fromarray(m).filter(ImageFilter.GaussianBlur(1.2))
    base.paste(lab,(X0,Y0),mask)
    arr=np.array(base).astype(float); rgb=arr[...,:3]
    H,W=rgb.shape[:2]
    dark=rgb.min(2)<228
    sil=np.zeros((H,W),bool)
    for y in range(H):
        r=np.where(dark[y])[0]
        if len(r)>1 and r.max()-r.min()>40: sil[y,r.min():r.max()+1]=True
    alpha=np.zeros((H,W))
    mn=rgb.min(2)
    c2a=np.clip((255-mn)/255*1.6,0,1)
    glass=np.clip(0.30+c2a,0,1)
    alpha[sil]=glass[sil]
    alpha[:425][sil[:425]]=1.0
    alpha[Y0:Y1][sil[Y0:Y1]]=1.0
    # unpremultiply against white for glass zones so they darken correctly
    g=sil.copy(); g[:425]=False; g[Y0:Y1]=False
    a3=np.maximum(alpha[...,None],1e-3)
    unm=(rgb-255*(1-a3))/a3
    rgb[g]=np.clip(unm[g],0,255)
    arr[...,:3]=rgb
    al=Image.fromarray((alpha*255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.7))
    arr[...,3]=np.array(al)
    arr=arr.clip(0,255).astype('uint8')
    out_im=Image.fromarray(arr); out_im=out_im.crop(out_im.getbbox())
    out_im.save(out)
if __name__=='__main__':
    items=json.loads(sys.argv[1])
    for it in items: make(*it)
