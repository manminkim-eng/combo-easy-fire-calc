// 경계값 점검 — node verify_cis_경계.js ../../index.html
const fs=require('fs');const h=fs.readFileSync(process.argv[2]||'../../index.html','utf8');const a=h.indexOf('<script id="cis-engine">')+24;
var window=globalThis;eval(h.slice(a,h.indexOf('</script>',a)));
const seg=(o)=>Object.assign({flow:100,dia:200,len:0,e90:0,e45:0,teeB:0,teeS:0,gate:0,ball:0,angle:0,check:0},o);
const hS={hydrants:2,actualHead:20,hoseLen:15,hoseType:5,pipeType:"SCH10",lowHead:0};
const sS={baseType:"A2",actualHead:20,pipeType:"SCH10"};
const cS={pumpDia:100,pumpEff:60,transType:1,mode:"sum",roofEx:0,pipeType:"SCH10"};
const run=(o={})=>cisCalc({...sS,...o.s},[seg({kind:"oth",...(o.ss||{})})],{...hS,...o.h},[seg(o.hs||{})],{...cS,...o.c},[seg(o.cs||{})],o.bf||1);
const T=[];const ck=(n,c)=>T.push([n,c?'✓':'✗']);const eq=(x,y)=>Math.abs(x-y)<1e-9;
ck('마찰계수 800 L/min · 100A KS D 3507 = '+calcFriction(800,100,"SCH10").toFixed(3)+' m/100m (v5.0은 ÷100)',eq(+calcFriction(800,100,"SCH10").toFixed(3),2.922));
ck('간이 일반 2 × 50 × 10 = 1.0 m³ · 100 L/min',eq(run().SP.D,1)&&run().SP.Clpm===100);
ck('간이 5개 대상 5 × 50 × 20 = 5.0 m³ · 주차장 2 × 80 × 10 = 1.6 · 5 × 80 × 20 = 8.0',eq(run({s:{baseType:"A5"}}).SP.D,5)&&eq(run({s:{baseType:"AP2"}}).SP.D,1.6)&&eq(run({s:{baseType:"AP5"}}).SP.D,8));
ck('옥내소화전 일반 2 × 2.6 = 5.2 m³ · 3개 입력 → 2개',eq(run({h:{hydrants:3}}).H.D,5.2)&&run({h:{hydrants:3}}).H.A===2);
ck('고층 5 × 5.2 = 26 m³ · 50층 이상 5 × 7.8 = 39 m³',eq(run({h:{hydrants:7},bf:2}).H.D,26)&&eq(run({h:{hydrants:7},bf:3}).H.D,39));
let r=run();ck('합산 Q 100 + 260 = 360 · D 6.2 · 옥상수조 = 옥내 5.2 ÷ 3 → 총 저수량 7.933',r.C.Clpm===360&&eq(r.C.D,6.2)&&eq(r.C.R,5.2/3)&&eq(r.C.Dt,6.2+5.2/3));
r=run({c:{mode:"max",roofEx:1}});ck('최대값 단서 Q 260 · D 5.2 · 옥상 면제 5.2',r.C.Clpm===260&&eq(r.C.D,5.2)&&eq(r.C.Dt,5.2));
r=run({s:{baseType:"AP5"},c:{mode:"max"}});ck('최대값 단서(주차장 5개) Q max(400, 260) = 400 · D max(8, 5.2) = 8 + 옥상 1.733',r.C.Clpm===400&&eq(r.C.D,8)&&eq(r.C.Dt,8+5.2/3));
r=run({h:{actualHead:60}});ck('전양정 = max(간이 '+r.SP.J+', 옥내 '+r.H.J+') = '+r.C.J+' ('+r.C.hHead+')',r.C.J===Math.max(r.H.J,r.SP.J)&&r.C.hHead==="옥내소화전");
r=run({s:{actualHead:90},h:{actualHead:1}});ck('간이 양정이 크면 간이 채택 — '+r.C.J+' m',r.C.hHead==="간이스프링클러"&&r.C.J===r.SP.J);
r=run({cs:{flow:360,dia:100,len:100}});ck('공통 배관 손실이 두 설비 양정에 모두 가산',r.Fc>0&&eq(r.H.Jraw,(20+r.Fc+r.H.F+14+17)*1.1)&&eq(r.SP.Jraw,(20+r.Fc+r.SP.F+10)*1.1));
const fJ=J=>{for(let x=0;x<200;x+=0.01){const q=run({s:{actualHead:+x.toFixed(2)},h:{actualHead:1}});if(q.C.J===J)return q;}};
// v6.1.3 — 배관 사용압력 = 체절압력(입력 없으면 정격 × 1.4 · 소방청 법령해석 412390) → 경계 J 87 / 88
r=fJ(87);ck('J 87 → 정격 '+r.C.Pdis.toFixed(3)+' × 1.4 = 체절 '+r.C.Pshut.toFixed(3)+' MPa · KS D 3507 적합',!r.C.hiPress&&r.C.pipePressOK&&!r.C.shutUser&&eq(r.C.Pshut,r.C.Pdis*1.4));r=fJ(88);ck('J 88 → 체절 '+r.C.Pshut.toFixed(3)+' MPa · KS D 3507 부적합',r.C.hiPress&&!r.C.pipePressOK);
const sJ=fJ(88).SP.E;r=run({s:{actualHead:sJ,pipeType:"SCH40"},h:{actualHead:1,pipeType:"SCH40"},c:{pipeType:"SCH40"}});ck('J 88 · 세 배관 모두 KS D 3562 → 적합',r.C.pipePressOK);
r=run({s:{actualHead:sJ,pipeType:"SCH40"},h:{actualHead:1,pipeType:"SCH40"}});ck('J 88 · 공통 배관만 KS D 3507 → 부적합',!r.C.pipePressOK);
r=run({s:{actualHead:sJ},h:{actualHead:1},c:{shutPress:1.19}});ck('J 88 · 체절 입력 1.19 MPa → 1.2 미만 · KS D 3507 적합',r.C.shutUser&&eq(r.C.Pshut,1.19)&&!r.C.hiPress&&r.C.pipePressOK);
r=run({c:{shutPress:1.2}});ck('체절 입력 1.2 MPa → 1.2 이상 · KS D 3507 부적합(J '+r.C.J+' 무관)',r.C.hiPress&&!r.C.pipePressOK);
{const a=run(),b=run({c:{shutPress:1.5}});ck('체절 입력은 수원 · 토출량 · 전양정 · 동력에 영향 없음',a.C.Dt===b.C.Dt&&a.C.Clpm===b.C.Clpm&&a.C.J===b.C.J&&a.C.Pkw===b.C.Pkw&&a.C.Php===b.C.Php);}
const J86=fJ(86);ck('옥내 노즐 (J − 높이 − G) = '+J86.H.Plow.toFixed(3)+' MPa',eq(J86.H.Plow,(J86.C.J-0-14)*0.00980665));
r=fJ(85);ck('J 85 · 호스릴 14 m → 노즐 '+r.H.Plow.toFixed(3)+' MPa ≤ 0.7 / J 86 → '+J86.H.Plow.toFixed(3)+' > 0.7',!r.H.needPRV&&J86.H.needPRV);
const v=q=>run({cs:{flow:q,dia:100}}).cdets[0];ck('공통 배관 100A 2,090 L/min '+v(2090).vel.toFixed(3)+' ≤ 4 / 2,091 → '+v(2091).vel.toFixed(3)+' > 4',!v(2090).velOver&&v(2091).velOver);
const w=(q,k)=>run({ss:{kind:k,flow:q,dia:25}}).SP.sdets[0];ck('간이 가지 25A 215 L/min ≤ 6 / 216 > 6 · 교차·주 216 ≤ 10',!w(215,'br').velOver&&w(216,'br').velOver&&!w(216,'oth').velOver);
ck('고층건축물(bf 2 · 3) → 겸용 펌프 불가 경고 · 일반(bf 1) → 경고 없음',run({bf:2}).C.hiRise&&run({bf:3}).C.hiRise&&!run().C.hiRise);
ck('5개 대상(A5 · AP5) → 상수도직결형 · 캐비닛형 제외 안내 / 2개 → 없음',run({s:{baseType:"A5"}}).C.spPump&&run({s:{baseType:"AP5"}}).C.spPump&&!run().C.spPump);
T.forEach(t=>console.log(t[1],t[0]));console.log(T.filter(t=>t[1]==='✓').length+' / '+T.length);
