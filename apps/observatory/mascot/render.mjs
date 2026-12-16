// Bake the Sculta GLB once for small, offline desktop installations.
import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.UI_CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage();
  await page.route('http://render.local/**',async route=>{
    const file=new URL(route.request().url()).pathname;
    if(file==='/')return route.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"/build/three.module.js"}}</script>'});
    return route.fulfill({contentType:'text/javascript',body:await readFile(new URL('../node_modules/three'+file,import.meta.url))});
  });
  await page.goto('http://render.local/');
  const data=await page.evaluate(async bytes=>{
    const T=await import('three');
    const {GLTFLoader}=await import('/examples/jsm/loaders/GLTFLoader.js');
    const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'');
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setSize(512,512);
    const camera=new T.OrthographicCamera(-.028,.028,.028,-.028,.001,1);
    camera.position.set(.026,.16,-.015);
    camera.up.set(0,0,-1);
    camera.lookAt(0,0,0);
    const key=new T.DirectionalLight(0xfffaff,1.95);
    key.position.set(-3,4,-4);
    scene.add(key,new T.HemisphereLight(0xffffff,0xa79de8,2.05));
    const body=scene.getObjectByName('body');
    const pos=body.geometry.attributes.position;
    const colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)*1000,y=-pos.getZ(i)*1000;
      const paint=new T.Color(0xaac6ff).lerp(new T.Color(0xdbc3ff),(x+18)/36);
      paint.lerp(new T.Color(0xf3f5ff),Math.min(.85,.55*(y/24)**2+.22*(x/18)**2));
      colors.push(...paint.toArray());
    }
    body.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    body.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.6});
    renderer.render(scene,camera);
    return renderer.domElement.toDataURL();
  },[...await readFile(new URL('bookmark.glb',import.meta.url))]);
  await writeFile(new URL('bookmark.png',import.meta.url),Buffer.from(data.split(',')[1],'base64'));
} finally {await browser.close();}
