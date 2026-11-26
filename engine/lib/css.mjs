export const css = (C, W_H, STAGE_H) => `
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:${C.ground};font-family:Inter,'Helvetica Neue',Arial,sans-serif}
#root{position:relative;width:1080px;height:1920px;overflow:hidden;color:${C.ink}}
#camclip{position:absolute;inset:0}
#cam{position:absolute;inset:0}
#world{position:absolute;left:0;top:0;width:1080px;height:${W_H}px}
.st{position:absolute;left:0;width:1080px;height:${STAGE_H}px}
.card{position:absolute;background:#fff;border-radius:40px;box-shadow:0 30px 80px rgba(0,20,90,0.45)}
.row{display:flex;align-items:center}
.phead{display:flex;align-items:center;gap:22px;padding:24px 34px;background:${C.primary};border-radius:40px 40px 0 0;color:#fff;font-weight:900;font-size:50px;height:100px;white-space:nowrap}
.bub{position:absolute;padding:26px 36px;border-radius:36px;font-size:54px;font-weight:900;line-height:1.1}
.bub2{position:absolute;padding:14px 30px;border-radius:30px;font-size:46px;font-weight:900;box-shadow:0 12px 30px rgba(0,20,90,.25)}
.typed .c{opacity:0}
.marker{position:absolute;width:520px;height:520px;border-radius:50%;background:${C.primary};border:16px solid #fff;box-shadow:0 0 120px ${C.primary};display:flex;align-items:center;justify-content:center}
.marker span{display:flex;font-size:330px;font-weight:900;color:#fff;line-height:1}
.mkic{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0}
.ttl{position:absolute;text-align:center;font-weight:900;font-size:150px;line-height:1;letter-spacing:-3px}
.hl{display:inline-block;background:${C.primary};color:#fff;padding:0 34px 10px;border-radius:30px;box-shadow:0 12px 50px ${C.primary}99}
.title{position:absolute;font-size:64px;font-weight:900;color:${C.ink};letter-spacing:-1px;white-space:nowrap}
.logo{position:absolute;height:auto}
.bar{position:absolute;height:26px;border-radius:13px;background:${C.blue10}}
.stamp{position:absolute;display:flex;align-items:center;gap:14px;padding:12px 26px;border:8px solid ${C.primary};border-radius:22px;color:${C.primary};font-size:52px;font-weight:900;background:rgba(255,255,255,0.92)}
.ic{display:flex;width:84px;height:84px;border-radius:50%;align-items:center;justify-content:center}
.qrow{position:absolute;left:30px;width:840px;border-radius:24px;background:${C.blue10};color:${C.blue80};font-size:46px;font-weight:900;display:flex;align-items:center;gap:22px;padding:0 22px}
.rt{flex:1;white-space:nowrap;overflow:hidden}
.qc{display:flex;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.25);align-items:center;justify-content:center;flex:none}
.tag{padding:6px 22px;border-radius:20px;color:#fff;font-size:44px;font-weight:900;flex:none}
.irow{position:absolute;left:30px;width:840px;height:90px;display:flex;align-items:center;gap:30px}
.sw{width:110px;height:56px;border-radius:28px;background:#B9C4DD;position:relative;flex:none}
.kn{position:absolute;left:4px;top:4px;width:48px;height:48px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.il{font-size:50px;font-weight:900;color:${C.blue80};width:300px;white-space:nowrap}
.trk{position:relative;width:300px;height:30px;border-radius:15px;background:${C.blue10};overflow:hidden}
.fl{position:absolute;left:0;top:0;height:100%;width:100%;border-radius:15px;background:${C.primary};transform-origin:0 50%}
.bar2{position:absolute;bottom:0;border-radius:16px 16px 0 0;transform-origin:50% 100%}
.chip{position:absolute;background:#fff;border-radius:36px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
.cl{font-size:46px;font-weight:900;color:${C.blue80};text-align:center;line-height:1.05;padding:0 14px}
.dcol{flex:1;height:80px;border-radius:24px;color:#fff;font-size:48px;font-weight:900;display:flex;align-items:center;justify-content:center}
.dcell{position:absolute;width:410px;height:118px;border:6px solid;border-radius:24px;background:#fff;color:${C.blue80};font-size:46px;font-weight:900;line-height:1.02;padding:6px 16px;display:flex;align-items:center;text-align:left}
.circ{position:absolute;width:360px;height:320px;border-radius:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff}
.cap2{font-size:54px;font-weight:900}
.cta{position:absolute;width:900px;height:140px;border-radius:70px;background:${C.primary};color:#fff;font-size:64px;font-weight:900;display:flex;align-items:center;justify-content:center;gap:26px;box-shadow:0 0 70px ${C.primary}cc;border:8px solid #fff}
.cap{position:absolute;left:60px;width:960px;top:250px;height:170px;display:flex;align-items:center;justify-content:center;text-align:center}
.capin{font-size:inherit;font-weight:900;line-height:1.1;color:${C.ink};${C.dark ? "text-shadow:0 4px 18px rgba(0,10,60,0.7);" : ""}white-space:nowrap}
.capin .w{display:inline-block;padding:2px 12px}
.capin .key{background:${C.primary};color:#fff;border-radius:20px;box-shadow:0 8px 24px ${C.primary}80}
`;
