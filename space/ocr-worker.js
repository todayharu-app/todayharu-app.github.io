// 치수 인식 버튼으로 시작한 전용 워커에서만 바이너리를 복원한다.
async function readParts(name) {
  const parts = [];
  for (let i=0;i<4;i++) {
    const file = name+".part"+i;
    const response = await fetch("./vendor/"+file);
    if (!response.ok) throw new Error(file+" HTTP "+response.status);
    parts.push(await response.arrayBuffer());
  }
  return new Blob(parts,{type:name.endsWith(".js") ? "text/javascript" : "text/plain"});
}

async function readBinary(name) {
  const text = await (await readParts(name+".b64.txt")).text();
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  return bytes;
}

// Tesseract.js 5의 첫 load 요청을 보관하고 준비가 끝나면 번들에 전달한다.
self.addEventListener("message", async ({data})=>{
  try {
    // i8x16.splat 및 i8x16.popcnt 지원 여부
    const simd = WebAssembly.validate(new Uint8Array([
      0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11
    ]));
    const core = simd ? "tesseract-core-simd-lstm.wasm" : "tesseract-core-lstm.wasm";
    const [wasmBinary,eng,script] = await Promise.all([
      readBinary(core), readBinary("eng.traineddata.gz"), readParts(core+".js")
    ]);
    if (!WebAssembly.validate(wasmBinary)) throw new Error(core+" 손상");
    const url = URL.createObjectURL(script);
    try {
      importScripts(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    // 번들에 내장된 WASM 대신 복원한 바이트를 사용한다.
    const factory = self.TesseractCore;
    self.TesseractCore = options=>factory({...options,wasmBinary});

    self.addEventListener("message",({data})=>{
      if (data.action==="loadLanguage") data.payload.langs=[{code:"eng",data:eng}];
    });
    importScripts("./vendor/worker.min.js");
    self.dispatchEvent(new MessageEvent("message",{data}));
  } catch (error) {
    const {workerId,jobId,action} = data;
    self.postMessage({workerId,jobId,action,status:"reject",data:String(error)});
    self.close();
  }
},{once:true});
