 "use client";
import {useEffect,useState} from "react";
import {createClient} from "@/lib/supabase/client";
type Rate={code:string;name_fa:string;name_ar:string;name_en:string;buy_toman:number;sell_toman:number;active:boolean;sort_order:number};
type Req={id:number;request_type:string;currency_code:string;amount:number;contact_phone:string;contact_method:string;status:string;created_at:string;user_id:string};
const blank:Rate={code:"",name_fa:"",name_ar:"",name_en:"",buy_toman:0,sell_toman:0,active:true,sort_order:0};
export default function Admin(){
 const db=createClient();const [allowed,setAllowed]=useState(false);const [loading,setLoading]=useState(true);const [rates,setRates]=useState<Rate[]>([]);const [requests,setRequests]=useState<Req[]>([]);const [form,setForm]=useState<Rate>(blank);const [editing,setEditing]=useState(false);const [tab,setTab]=useState("rates");const [message,setMessage]=useState("");
 async function load(){setLoading(true);const {data:{user}}=await db.auth.getUser();if(!user){location.href="/login?next=/admin";return}
 const {data:profile}=await db.from("profiles").select("role").eq("id",user.id).single();
 if(profile?.role!=="admin"){setMessage("این بخش فقط برای مدیر سایت قابل دسترسی است.");setLoading(false);return}
 setAllowed(true);const [r,q]=await Promise.all([db.from("rates").select("*").order("sort_order"),db.from("requests").select("*").order("created_at",{ascending:false}).limit(200)]);
 setRates((r.data||[]) as Rate[]);setRequests((q.data||[]) as Req[]);if(r.error||q.error)setMessage(r.error?.message||q.error?.message||"");setLoading(false)}
 useEffect(()=>{load()},[]);
 function change<K extends keyof Rate>(key:K,value:Rate[K]){setForm(old=>({...old,[key]:value}))}
 async function save(e:React.FormEvent){e.preventDefault();const payload={...form,code:form.code.trim().toUpperCase(),updated_at:new Date().toISOString()};if(payload.active&&(payload.buy_toman<=0||payload.sell_toman<=0)){setMessage("برای فعال‌سازی ارز، قیمت خرید و فروش باید بیشتر از صفر باشد.");return}const {error}=await db.from("rates").upsert(payload);setMessage(error?.message||"نرخ ذخیره شد.");if(!error){setForm(blank);setEditing(false);load()}}
 async function remove(code:string){if(!confirm(`ارز ${code} حذف شود؟`))return;const {error}=await db.from("rates").delete().eq("code",code);setMessage(error?.message||"ارز حذف شد.");load()}
 async function status(id:number,status:string){const {error}=await db.from("requests").update({status}).eq("id",id);setMessage(error?.message||"وضعیت درخواست تغییر کرد.");load()}
 if(loading)return <main className="container section">در حال بارگذاری پنل...</main>;
 if(!allowed)return <main className="container section"><div className="card form"><h1>پنل مدیریت</h1>{message}<p><a className="btn" href="/">بازگشت به سایت</a></p></div></main>;
 return <main className="container section"><div className="nav"><h1>مدیریت SHIK TOMAN</h1><a className="btn secondary" href="/">مشاهده سایت</a></div>
 <div className="links"><button className="btn" onClick={()=>setTab("rates")}>مدیریت نرخ‌ها</button><button className="btn secondary" onClick={()=>setTab("requests")}>درخواست مشتریان ({requests.length})</button></div>
 {message&&<p role="status" className="card">{message}</p>}
 {tab==="rates"? <div className="grid"><form className="card" onSubmit={save}><h2>{editing?"ویرایش ارز":"افزودن ارز"}</h2>
 {([["code","کد ارز"],["name_fa","نام فارسی"],["name_ar","نام عربی"],["name_en","نام انگلیسی"],["buy_toman","قیمت خرید (تومان)"],["sell_toman","قیمت فروش (تومان)"],["sort_order","ترتیب نمایش"]] as [keyof Rate,string][]).map(([key,label])=><div className="field" key={key}><label>{label}</label><input required={key!=="name_ar"&&key!=="name_en"} value={String(form[key]??"")} onChange={e=>change(key,(["buy_toman","sell_toman","sort_order"].includes(key)?Number(e.target.value):e.target.value) as never)}/></div>)}
 <label><input type="checkbox" checked={form.active} onChange={e=>change("active",e.target.checked)}/> فعال باشد</label><p><button className="btn">ذخیره</button> <button type="button" className="btn secondary" onClick={()=>{setForm(blank);setEditing(false)}}>پاک کردن فرم</button></p></form>
 <section><h2>ارزهای ثبت‌شده</h2>{rates.map(r=><article className="card" key={r.code} style={{marginBottom:10}}><b>{r.name_fa} ({r.code})</b><p>خرید: {Number(r.buy_toman).toLocaleString("fa-IR")} | فروش: {Number(r.sell_toman).toLocaleString("fa-IR")} تومان</p><p>{r.active?"فعال":"غیرفعال"}</p><button className="btn secondary" onClick={()=>{setForm(r);setEditing(true)}}>ویرایش</button> <button className="btn secondary" onClick={()=>remove(r.code)}>حذف</button></article>)}</section></div>
 :<section><h2>درخواست‌های مشتریان</h2>{requests.map(q=><article className="card" key={q.id} style={{marginBottom:12}}><b>#{q.id} · {q.request_type==="buy"?"خرید":"فروش"} {q.amount} {q.currency_code}</b><p>تلفن: {q.contact_phone} · روش ارتباط: {q.contact_method==="whatsapp"?"واتساپ":"تماس پرسنل"}</p><p>تاریخ: {new Date(q.created_at).toLocaleString("fa-IR")}</p><div className="field"><label>وضعیت درخواست</label><select value={q.status} onChange={e=>status(q.id,e.target.value)}><option value="new">جدید</option><option value="contacted">تماس گرفته شد</option><option value="completed">تکمیل‌شده</option><option value="cancelled">لغوشده</option></select></div></article>)}</section>}
 </main>
}