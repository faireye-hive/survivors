from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,subprocess,tempfile
args=argparse.ArgumentParser(description='Teste de navegação no jogo com Chromium/SwiftShader (requer playwright Python).')
args.add_argument('--out',type=Path,help='Pasta de capturas e log; por padrão cria uma pasta temporária.')
args.add_argument('--chromium',help='Executável Chromium (senão: Chromium do Playwright).')
args.add_argument('--port',type=int,default=4711)
args=args.parse_args()
root=Path(__file__).resolve().parents[1]
out=args.out or Path(tempfile.mkdtemp(prefix='survivors-aerie-'))
out.mkdir(exist_ok=True,parents=True)
print('Capturas:',out,flush=True)
server=subprocess.Popen(['node',str(root/'node_modules/vite/bin/vite.js'),'--host','127.0.0.1','--port',str(args.port),'--strictPort'],cwd=root,stdout=open(out/'server.log','w'),stderr=subprocess.STDOUT)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--num-raster-threads=1','--renderer-process-limit=1','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':1152,'height':720},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{args.port}',wait_until='domcontentloaded',timeout=90000)
  page.wait_for_function('!!window.__ETER_DEV__?.game',timeout=90000)
  page.locator('#start-button').click(timeout=90000)
  page.evaluate("""async()=>{window.g=__ETER_DEV__.game;cancelAnimationFrame(g.raf);g.raf=0;
  window.a=await import('/src/world/DragonAerie.js');window.ex=await import('/src/world/Exploration.js');
  window.q=await import('/src/world/Quests.js');window.s=ex.EXPLORATION_BY_ID[a.AERIE_ID];
  window.moveTo=(x,z,lookX,lookZ,pitch=0)=>{const actor=g.interior?.actor||g.player;Object.assign(actor,{x:x*50,y:z*50,vx:0,vy:0});
  g.gaze={yaw:Math.atan2(lookX-x,z-lookZ),pitch};g.updateInteractionTarget();g.ui.update(g,true);g.render()};
  window.advance=(n=1)=>{for(let i=0;i<n;i++)g.step(.035);g.render()};

  let target=s.points.at(-2);moveTo(target[0],target[1]+1,s.mx,s.mz,.17);
  }""")
  page.locator('#hud-records-button').click()
  page.get_by_role('button',name='Aceitar missão: A terceira asa').click()
  page.locator('#hud-info-close').click()
  page.screenshot(path=out/'portico.png',timeout=90000)
  page.evaluate("moveTo(s.mx+.3*Math.sin(s.yaw),s.mz+.3*Math.cos(s.yaw),s.mx,s.mz)")
  assert page.evaluate("g.nearbyInteraction?.kind==='exploration-site'")
  def press_e():
   page.keyboard.down('e');page.evaluate("advance()");page.keyboard.up('e')
  press_e();page.wait_for_function('g.interior?.id===a.AERIE_ID',timeout=15000)
  # Use normal movement from cave entrance into its observation passage.
  page.keyboard.down('w');page.evaluate("advance(42)");page.keyboard.up('w')
  print('Actor walked from entrance:',page.evaluate("[g.interior.actor.x/50,g.interior.actor.y/50]"),flush=True)
  page.evaluate("moveTo(-5.8,5.7,-1.1,-5.4,.10);g.interactionMessageTime=0;g.ui.update(g,true);g.render()")
  page.screenshot(path=out/'matriarca.png',timeout=90000)
  page.evaluate("moveTo(1.1,2.0,2.7,-3.1,-.17);g.render()")
  page.screenshot(path=out/'filhotes.png',timeout=90000)
  for i in range(2):
   page.evaluate("i=>{let s=a.OBSERVATIONS[i];moveTo(s.x,s.z+.1,s.x,s.z)}",i)
   press_e()
  assert page.evaluate("g.town.wallet.quests.dragoes.mask===7")
  page.evaluate("window.hp=g.player.hp;moveTo(a.NEST.x,a.NEST.z+2.4,-2,-7);advance()")
  assert page.evaluate("g.interior.guardTime>0&&g.interactionMessage.includes('Afaste')")
  page.screenshot(path=out/'aviso.png',timeout=90000)
  page.evaluate("moveTo(0,5,0,0);advance(12)")
  assert page.evaluate("g.interior.guardTime===0&&g.player.hp===hp")
  page.evaluate("moveTo(a.NEST.x,a.NEST.z,0,-6);advance(92)")
  assert page.evaluate("Math.abs(g.interior.actor.y/50-a.AERIE_REFUGE.z)<.01&&g.player.hp===hp")
  page.locator('#camera-toggle').click();page.evaluate("g.render()");page.screenshot(path=out/'vista-superior.png',timeout=90000)
  assert page.evaluate("g.renderer.interiors.get(a.AERIE_ID).cutaway.every(o=>!o.visible)")
  print('Discovery, lore, retreat warning, persistent quest goals and overhead cutaway: OK',flush=True)
  page.evaluate("moveTo(0,15.7,0,16)")
  press_e();assert page.evaluate("!g.interior&&g.discoveries.has(a.AERIE_ID)")
  print('Exit returns to same fork:',page.evaluate("[g.player.x/50,g.player.y/50]"),flush=True)
  page.locator('#hud-records-button').click()
  page.get_by_role('button',name='Receber 30 moedas: A terceira asa').click()
  assert page.evaluate("g.town.wallet.quests.dragoes.claimed")
  page.reload(wait_until='domcontentloaded');page.wait_for_function('!!window.__ETER_DEV__?.game',timeout=90000);page.locator('#start-button').click()
  assert page.evaluate("__ETER_DEV__.game.town.wallet.quests.dragoes.claimed===true&&__ETER_DEV__.game.discoveries.has('tres-brasas')")
  assert not errors,errors
  print('Sem erros de página',flush=True)
  b.close()
finally:
 server.terminate();server.wait()
