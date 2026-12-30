import { FilesetResolver, ImageSegmenter } from "./vision_bundle.mjs";

const base = new URL(".", import.meta.url);
const MODEL = new URL("selfie_segmenter.tflite", base).href;
const WASM = new URL("wasm", base).href;
let segmenterPromise, sceneModel;
// General photos may contain distant people outside the portrait model's range.
// Resolve the class from the bundled labels, never from an arbitrary nonzero mask.
async function sceneMask(source){
  sceneModel ??= FilesetResolver.forVisionTasks(WASM).then(files=>ImageSegmenter.createFromOptions(files,{
    baseOptions:{modelAssetPath:new URL('deeplab_v3.tflite',base).href,delegate:'CPU'},
    runningMode:'IMAGE', outputCategoryMask:true,outputConfidenceMasks:false
  }));
  const model=await sceneModel;
  const index=model.getLabels().findIndex(s=>s.trim().toLowerCase()==='person');
  if(index<0)throw Error('人物类别不可用');
  const scale=Math.min(1,512/Math.max(source.width,source.height));
  const input=canvas(Math.max(1,Math.round(source.width*scale)),Math.max(1,Math.round(source.height*scale)));
  input.getContext('2d').drawImage(source,0,0,input.width,input.height);
  const result=model.segment(input);
  try{
    const mask=result.categoryMask,values=mask.getAsUint8Array();
    const layer=canvas(mask.width,mask.height),ctx=layer.getContext('2d');
    const pixels=ctx.createImageData(mask.width,mask.height);
    let n=0;
    for(let i=0;i<values.length;i++)if(values[i]===index){pixels.data[4*i+3]=255;n++}
    if(n<.0015*values.length||n>.995*values.length)throw Error('未能定位人物');
    ctx.putImageData(pixels,0,0);
    const soft=canvas(mask.width,mask.height),brush=soft.getContext('2d');
    brush.filter='blur(0.9px)';brush.drawImage(layer,0,0);return soft;
  }finally{result.close()}
}
let tail = Promise.resolve();

function progress(cb, value) {
  if (typeof cb === "function") {
    try { cb(value); } catch (_) { /* The UI callback must not interrupt processing. */ }
  }
}
async function load() {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const files = await FilesetResolver.forVisionTasks(WASM);
      return ImageSegmenter.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
        runningMode: "IMAGE", outputConfidenceMasks: true, outputCategoryMask: false,
      });
    })().catch(error => {
      segmenterPromise = undefined;
      throw new Error("无法加载本地人物抠图模型，请重试，或选择原图模式。", { cause: error });
    });
  }
  return segmenterPromise;
}

function canvas(width,height) {
  const c = document.createElement("canvas"); c.width = width; c.height = height;
  return c;
}
async function decode(blob) {
  const url = URL.createObjectURL(blob);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally { URL.revokeObjectURL(url); }
}
function png(c) { return new Promise((resolve,reject) => c.toBlob(blob => blob ? resolve(blob) : reject(new Error("无法导出透明 PNG，请保留原图。")), "image/png")); }

// MediaPipe Selfie Square model produces one foreground confidence mask labelled "selfie".
// Some MediaPipe APIs expose background + foreground; handle either form defensively.
function foregroundMask(segmenter,masks) {
  if (!masks?.length) throw new Error("模型未返回人物蒙版。");
  if (masks.length === 1) return masks[0];
  const labels = segmenter.getLabels().map(label => label.toLowerCase());
  const idx = labels.findIndex(label => /person|selfie|foreground/.test(label));
  if (idx >= 0) return masks[idx];
  throw new Error("无法识别人像蒙版类别。");
}
// Retry the centre at double scale only when both full-view models fail.
// Reject masks that meet the inner boundary, so this pass cannot truncate limbs.
function distantMask(source,segmenter){
 const w=source.width,h=source.height,k=512/Math.max(w,h);
 const patch=canvas(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)));
 patch.getContext('2d').drawImage(source,w/4,h/4,w/2,h/2,0,0,patch.width,patch.height);
 const result=segmenter.segment(patch);
 try{
  const mask=foregroundMask(segmenter,result.confidenceMasks);
  const a=mask.getAsFloat32Array(),mw=mask.width,mh=mask.height;
  const layer=canvas(mw*2,mh*2),ctx=layer.getContext('2d'),pixels=ctx.createImageData(mw,mh);
  let n=0;
  for(let i=0;i<a.length;i++){
   if(a[i]>.76){
    if(i%mw<2||i%mw>=mw-2||i<2*mw||i>=(mh-2)*mw)throw Error('人物超出检测区');
    n++;
   }
   const t=Math.min(1,Math.max(0,(a[i]-.20)/.65));
   pixels.data[i*4+3]=Math.round(255*t*t*(3-2*t));
  }
  if(n<a.length*.004)throw Error('未检测到人物');
  ctx.putImageData(pixels,Math.round(mw/2),Math.round(mh/2));return layer;
 }finally{result.close()}
}
async function perform(blob,cb) {
  if (!(blob instanceof Blob)) throw new TypeError("请输入照片文件。");
  progress(cb,0.02);
  const image = await decode(blob).catch(error => { throw new Error("照片无法解码，请尝试 JPG 或 PNG。", {cause:error}); });
  const width = image.naturalWidth, height = image.naturalHeight;
  if (!width || !height) throw new Error("照片尺寸无效。");
  // Limit working resolution for high-megapixel mobile photos while preserving aspect ratio.
  const scale = Math.min(1, 1800 / Math.max(width,height));
  const w = Math.max(1, Math.round(width*scale)), h = Math.max(1, Math.round(height*scale));
  const c = canvas(w,h), ctx = c.getContext("2d");
  ctx.drawImage(image,0,0,w,h);
  // Automatic mode must identify a person even when a PNG has transparent borders.
  // User-supplied cutouts are handled by the explicit replacement action.
  progress(cb,0.15);
  const segmenter = await load();
  progress(cb,0.4);
  // Inference stays on the device and sends no photo data across the network.
  // MediaPipe returns a confidence mask aligned to its input canvas.
  let matte;
  let result,coverage=0;
  try {
    const inputScale = Math.min(1, 768 / Math.max(w,h));
    const iCanvas = canvas(Math.max(1,Math.round(w*inputScale)),Math.max(1,Math.round(h*inputScale)));
    iCanvas.getContext("2d").drawImage(c,0,0,iCanvas.width,iCanvas.height);
    result = segmenter.segment(iCanvas);
    const mask = foregroundMask(segmenter,result.confidenceMasks);
    const confidences = mask.getAsFloat32Array();
    matte = canvas(mask.width,mask.height);
    const mctx = matte.getContext("2d");
    const pixels = mctx.createImageData(mask.width,mask.height);
    let opaque=0, transparent=0;
    for(let k=0;k<confidences.length;k++) {
      // Use continuous, softly feathered segmentation confidence, not a fixed shape.
      const t=Math.max(0,Math.min(1,(confidences[k]-0.20)/0.65));
      const alpha=t*t*(3-2*t);
      pixels.data[4*k+3]=Math.round(255*alpha);
      if(alpha>0.92) opaque++;
      if(alpha<0.08) transparent++;
    }
    coverage=opaque/confidences.length;
    if (opaque < confidences.length * 0.0015) throw new Error("未检测到明显人物，请选择清晰人物照片或原图模式。");
    if (transparent < confidences.length * 0.005) throw new Error("人物边界不明显，无法可靠去背景，请尝试其他照片或原图模式。");
    mctx.putImageData(pixels,0,0);
  } catch {matte=null} finally { result?.close(); }
  if(!matte||coverage<.045){
    progress(cb,.68);
    try{matte=await sceneMask(c)}catch(error){
      if(!matte){progress(cb,.78);matte=distantMask(c,segmenter)}
    }
  }
  progress(cb,0.85);
  ctx.globalCompositeOperation="destination-in";
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality="high";
  ctx.drawImage(matte,0,0,w,h);
  ctx.globalCompositeOperation="source-over";
  const output = await png(c);
  progress(cb,1);
  return output;
}

/** @returns {Promise<Blob>} Genuine RGBA PNG with foreground mask. Progress callback receives fraction 0..1.
  * Serializes inference to avoid concurrent WASM/heap pressure on smaller devices. */
export function cutout(inputBlob,onProgress) {
  const task = tail.then(() => perform(inputBlob,onProgress));
  tail = task.catch(() => {});
  return task;
}
