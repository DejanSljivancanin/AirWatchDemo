import airData from './demo-stations.js';
import {SHOP_ITEMS} from './routesAndShop.js';
const now=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID().replaceAll('-','');
const newProfile=(body={})=>({uid:uid(),email:'demo@example.invalid',displayName:body.displayName||'Demo korisnik',photoURL:'',profileType:body.profileType||'athlete',preferredStationId:body.preferredStationId||'10',friendCode:'AW-DEMO1',shareLocation:false,shareRoute:false,points:120,totalKm:12,compliantKm:10,activitiesCount:0,complianceScore:100,currentLat:0,currentLng:0,activeRouteId:'',activeRouteName:'',isMoving:false,createdAt:now(),updatedAt:now()});
let profile=newProfile(), activities=[],orders=[],friendships=[];
const demoFriends=[{...newProfile({displayName:'Ana (demo)',profileType:'athlete'}),uid:'friend1',friendCode:'AW-ANA01',points:40,totalKm:15},{...newProfile({displayName:'Marko (demo)',profileType:'senior'}),uid:'friend2',friendCode:'AW-MAR01',points:60,totalKm:24}];
const resetFriends=()=>friendships=[{id:'demo-invite',users:[profile.uid,'friend1'],requesterId:'friend1',recipientId:profile.uid,status:'pending',createdAt:now(),updatedAt:now()}];
resetFriends();
export const demoProfile=()=>({...profile});
export async function demoRequest(url, init={}){
 const path=new URL(url,location.origin).pathname, method=init.method||'GET', body=init.body?JSON.parse(init.body):{};
 if(path==='/api/air-quality')return structuredClone(airData);
 if(path==='/api/auth/register'||path==='/api/auth/login'){
  if(path.endsWith('register')){profile=newProfile(body);activities=[];orders=[];resetFriends();}
  return {token:'demo-session',profile:demoProfile()};
 }
 if(path==='/api/auth/me')return {profile:demoProfile()};
 if(path==='/api/profile'||path==='/api/profile/live'){
  for(const k of ['displayName','profileType','preferredStationId','photoURL','shareLocation','shareRoute','currentLat','currentLng','activeRouteId','activeRouteName','isMoving']) if(k in body)profile[k]=body[k];
  return {profile:demoProfile()};
 }
 if(path==='/api/activities'){
  if(method==='GET')return {activities:[...activities].reverse()};
  const distanceKm=Number(body.distanceKm),durationSec=Number(body.durationSec);
  if(!(distanceKm>0&&durationSec>0))throw Error('Zabilježite kretanje prije čuvanja.');
  const pointsEarned=+(distanceKm*(body.pointsMultiplier||1)).toFixed(2);
  const activity={...body,id:uid(),userId:profile.uid,displayName:profile.displayName,profileType:profile.profileType,distanceKm,durationSec,pointsEarned,paceMinPerKm:durationSec/60/distanceKm,createdAt:now()};
  activities.push(activity);profile.totalKm=+(profile.totalKm+distanceKm).toFixed(2);profile.points=+(profile.points+pointsEarned).toFixed(2);profile.activitiesCount++; if(body.wasRecommended)profile.compliantKm+=distanceKm;
  return {profile:demoProfile(),activity};
 }
 if(path==='/api/friends')return {publicProfiles:demoFriends.map(x=>({...x})),friendships:[...friendships]};
 if(path==='/api/friends/request'){
  if(!demoFriends.some(x=>x.uid===body.targetUid))throw Error('Korisnik nije pronađen.');
  if(friendships.some(x=>x.users.includes(body.targetUid)))throw Error('Zahtjev već postoji.');
  const friendship={id:uid(),users:[profile.uid,body.targetUid],requesterId:profile.uid,recipientId:body.targetUid,status:'pending',createdAt:now(),updatedAt:now()};friendships.push(friendship);return {friendship};
 }
 if(path.startsWith('/api/friends/')){
  const id=decodeURIComponent(path.split('/')[3]);const f=friendships.find(x=>x.id===id);
  if(!f)throw Error('Zahtjev nije pronađen.');
  if(method==='DELETE'){friendships=friendships.filter(x=>x.id!==id);return {ok:true};}
  f.status='accepted';return {friendship:f};
 }
 if(path==='/api/orders'){
  if(method==='GET')return {orders:[...orders].reverse()};
  const item=SHOP_ITEMS.find(x=>x.id===body.itemId),quantity=Number(body.quantity);
  if(!item||quantity<1||quantity>20||!Number.isInteger(quantity))throw Error('Neispravan artikal ili količina.');
  const pointsCost=item.pointsPrice*quantity;if(pointsCost>profile.points)throw Error('Nedovoljno poena.');
  profile.points-=pointsCost;const order={id:uid(),userId:profile.uid,itemId:item.id,itemName:item.name,category:item.category,quantity,pointsCost,shippingAddress:'Probna adresa',status:'confirmed',createdAt:now()};orders.push(order);return {profile:demoProfile(),order};
 }
 throw Error('Ova funkcija nije dostupna u demo režimu.');
}
