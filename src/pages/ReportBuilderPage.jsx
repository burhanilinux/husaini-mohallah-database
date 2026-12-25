import { useMemo, useState, useEffect } from "react";
import { useAppContext } from "../context/AppContext.jsx";
import { getMuminAge, toXLS } from "../lib/utils.js";
import { usePhotoUrl } from "../lib/usePhotoUrl.js";
import { getPhotoUrl } from "../lib/storage.js";
import { printHtml, printElements } from "../lib/printFrame.js";
import { AiReportBox } from "../components/AiReportBox.jsx";

var STORAGE="husaini_saved_reports_v1";
var FIELD_OPTIONS=[
  {key:"its",label:"ITS ID",aliases:["its_number","its_id","itsid"]},
  {key:"photo",label:"Profile Photo",aliases:["photo_url","photourl"]},
  {key:"hofFmType",label:"HOF FM TYPE",aliases:["HOF_FM_TYPE","hof_fm_type"]},
  {key:"hofId",label:"HOF ID",aliases:["HOF_ID","hof_id"]},
  {key:"familyId",label:"Family ID",aliases:["family_id","familyid"]},
  {key:"fatherItsId",label:"Father ITS ID",aliases:["father_its_id","fatheritsid"]},
  {key:"motherItsId",label:"Mother ITS ID",aliases:["mother_its_id","motheritsid"]},
  {key:"spouseItsId",label:"Spouse ITS ID",aliases:["spouse_its_id","spouseitsid"]},
  {key:"tanzeemFileNo",label:"TanzeemFile No",aliases:["tanzeem_file_no","tanzeemfileno","tanzeem_file"]},
  {key:"name",label:"Full Name",aliases:["name","full_name","fullname"]},
  {key:"fullNameArabic",label:"Full Name Arabic",aliases:["full_name_arabic","fullnamearabic","name_arabic"]},
  {key:"firstPrefix",label:"First Prefix",aliases:["first_prefix","firstprefix"]},
  {key:"prefixYear",label:"Prefix Year",aliases:["prefix_year","prefixyear"]},
  {key:"firstName",label:"First Name",aliases:["first_name","firstname"]},
  {key:"fatherPrefix",label:"Father Prefix",aliases:["father_prefix","fatherprefix"]},
  {key:"fatherName",label:"Father Name",aliases:["father_name","fathername"]},
  {key:"fatherSurname",label:"Father Surname",aliases:["father_surname","fathersurname"]},
  {key:"husbandPrefix",label:"Husband Prefix",aliases:["husband_prefix","husbandprefix"]},
  {key:"husbandName",label:"Husband Name",aliases:["husband_name","husbandname"]},
  {key:"surname",label:"Surname",aliases:["surname","last_name","lastname"]},
  {key:"age",label:"Age",aliases:["age"]},
  {key:"hijriAge",label:"Hijri Age",aliases:["hijri_age","hijriage"]},
  {key:"gender",label:"Gender",aliases:["gender"]},
  {key:"misaq",label:"Misaq",aliases:["misaq"]},
  {key:"maritalStatus",label:"Marital Status",aliases:["marital_status","maritalstatus"]},
  {key:"bloodGroup",label:"Blood Group",aliases:["blood_group","bloodgroup"]},
  {key:"warakatulTarkhis",label:"Warakatul Tarkhis",aliases:["warakatul_tarkhis","warakatultarkhis"]},
  {key:"dateOfNikah",label:"Date Of Nikah",aliases:["date_of_nikah","dateofnikah","nikah_date"]},
  {key:"dateOfNikahHijri",label:"Date Of Nikah Hijri",aliases:["date_of_nikah_hijri","dateofnikahhijri"]},
  {key:"mobile",label:"Mobile",aliases:["mobile","phone"]},
  {key:"email",label:"Email",aliases:["email"]},
  {key:"whatsappNo",label:"WhatsApp No",aliases:["whatsapp_no","whatsappno","whatsapp"]},
  {key:"title",label:"Title",aliases:["title"]},
  {key:"category",label:"Category",aliases:["category"]},
  {key:"idara",label:"Idara",aliases:["idara"]},
  {key:"organisation",label:"Organisation",aliases:["organisation","organization"]},
  {key:"organisationCsv",label:"Organisation CSV",aliases:["organisation_csv","organization_csv"]},
  {key:"vatan",label:"Vatan",aliases:["vatan"]},
  {key:"nationality",label:"Nationality",aliases:["nationality"]},
  {key:"jamaat",label:"Jamaat",aliases:["jamaat"]},
  {key:"schoolInstitute",label:"School / Institute",aliases:["school_institute"]},
  {key:"qualification",label:"Qualification",aliases:["qualification"]},
  {key:"languages",label:"Languages",aliases:["languages","language"]},
  {key:"hunars",label:"Hunars",aliases:["hunars","skills"]},
  {key:"occupation",label:"Occupation",aliases:["occupation"]},
  {key:"subOccupation",label:"Sub Occupation",aliases:["sub_occupation","suboccupation"]},
  {key:"subOccupation2",label:"Sub Occupation2",aliases:["sub_occupation2","suboccupation2"]},
  {key:"quranSanad",label:"Quran Sanad",aliases:["quran_sanad","quransanad"]},
  {key:"qadambosiSharaf",label:"Qadambosi Sharaf",aliases:["qadambosi_sharaf","qadambosisharaf"]},
  {key:"raudatTaheraZiyarat",label:"Raudat Tahera Ziyarat",aliases:["raudat_tahera_ziyarat","raudattaheraziyarat"]},
  {key:"karbalaZiyarat",label:"Karbala Ziyarat",aliases:["karbala_ziyarat","karbalaziyarat"]},
  {key:"asharaMubaraka",label:"Ashara Mubaraka",aliases:["ashara_mubaraka","asharamubaraka"]},
  {key:"housing",label:"Housing",aliases:["housing"]},
  {key:"typeOfHouse",label:"Type of House",aliases:["type_of_house","typeofhouse"]},
  {key:"address",label:"Address",aliases:["address"]},
  {key:"building",label:"Building",aliases:["building"]},
  {key:"street",label:"Street",aliases:["street"]},
  {key:"area",label:"Area",aliases:["area"]},
  {key:"state",label:"State",aliases:["state"]},
  {key:"city",label:"City",aliases:["city"]},
  {key:"pincode",label:"Pincode",aliases:["pincode","pin_code","zipcode","zip"]},
  {key:"sector",label:"Sector",aliases:["area_sector","sector"]},
  {key:"subSector",label:"Sub Sector",aliases:["sub_sector","subsector"]},
  {key:"inactiveStatus",label:"Inactive Status",aliases:["inactive_status","inactivestatus"]},
  {key:"dataVerificationStatus",label:"Data Verification Status",aliases:["data_verification_status","dataverificationstatus"]},
  {key:"dataVerificationDate",label:"Data Verification Date",aliases:["data_verification_date","dataverificationdate"]},
  {key:"photoVerificationStatus",label:"Photo Verification Status",aliases:["photo_verification_status","photoverificationstatus"]},
  {key:"photoVerificationDate",label:"Photo Verification Date",aliases:["photo_verification_date","photoverificationdate"]},
  {key:"lastScannedEvent",label:"Last Scanned Event",aliases:["last_scanned_event","lastscannedevent"]},
  {key:"lastScannedPlace",label:"Last Scanned Place",aliases:["last_scanned_place","lastscannedplace"]},
  {key:"sectorInchargeItsId",label:"Sector Incharge ITSID",aliases:["sector_incharge_itsid","sector_incharge_its_id","sectorinchargeitsid"]},
  {key:"sectorInchargeName",label:"Sector Incharge Name",aliases:["sector_incharge_name","sectorinchargename"]},
  {key:"sectorInchargeFemaleItsId",label:"Sector Incharge Female ITSID",aliases:["sector_incharge_female_itsid","sector_incharge_female_its_id"]},
  {key:"sectorInchargeFemaleName",label:"Sector Incharge Female Name",aliases:["sector_incharge_female_name"]},
  {key:"subSectorInchargeItsId",label:"Sub Sector Incharge ITSID",aliases:["sub_sector_incharge_itsid","sub_sector_incharge_its_id"]},
  {key:"subSectorInchargeName",label:"Sub Sector Incharge Name",aliases:["sub_sector_incharge_name"]},
  {key:"subSectorInchargeFemaleItsId",label:"Sub Sector Incharge Female ITSID",aliases:["sub_sector_incharge_female_itsid","sub_sector_incharge_female_its_id"]},
  {key:"subSectorInchargeFemaleName",label:"Sub Sector Incharge Female Name",aliases:["sub_sector_incharge_female_name"]}
];
var REPORT_COLUMNS=FIELD_OPTIONS;
var DEFAULT_COLUMNS=["its","name","age","gender","sector","hofId","hofFmType","mobile","inactiveStatus"];
function normalizeKey(value){return String(value==null?"":value).toLowerCase().replace(/[^a-z0-9]/g,"");}
function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function rawValue(m,aliases){
  var source=m.source_data||{},pool=Object.assign({},source,m),wanted=aliases.map(normalizeKey);
  for(var i=0;i<wanted.length;i++){
    var direct=Object.keys(pool).find(function(k){return normalizeKey(k)===wanted[i];});
    if(direct!=null&&pool[direct]!==null&&pool[direct]!==undefined&&pool[direct]!=="")return pool[direct];
  }
  return "";
}
function rowValue(m,key,data){
  var field=FIELD_OPTIONS.find(function(x){return x.key===key;});
  var source=m.source_data||{},hofKey=source.HOF_ID||source.hof_id||m.HOF_ID||m.hof_id||"";
  if(key==="photo")return m.photo_url||"";
  if(key==="hofId")return hofKey;
  if(key==="hofFmType"){var type=rawValue(m,["HOF_FM_TYPE","hof_fm_type"]);return type;}
  if(key==="hofIts")return hofKey;
  if(key==="hofName"){var hof=data.find(function(x){return String(x.its_number||x.its_id||"")===String(hofKey);});return hof?hof.name:"";}
  if(key==="age"){var age=getMuminAge(m);return age===null?rawValue(m,field.aliases):age;}
  if(key==="name")return m.name||rawValue(m,field.aliases);
  if(key==="its")return m.its_number||m.its_id||rawValue(m,field.aliases);
  if(key==="gender")return m.gender||rawValue(m,field.aliases);
  if(key==="sector")return m.area_sector||rawValue(m,field.aliases);
  if(key==="mobile")return m.phone||rawValue(m,field.aliases);
  if(key==="subSector"&&m.sub_sector_id){var sub=(data._subSectors||[]).find(function(x){return String(x.id)===String(m.sub_sector_id);});if(sub)return sub.name||"";}
  return field?rawValue(m,field.aliases):"";
}
function PhotoCell({url,name}){
  var src=usePhotoUrl(url);
  var initial=(name||"?").trim().charAt(0).toUpperCase()||"?";
  var box={width:34,height:42,borderRadius:4,overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(201,168,76,.12)",color:"#c9a84c",fontWeight:600,fontSize:14};
  return <div style={box}>{src?<img src={src} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:initial}</div>;
}
function normalizeColumns(value){var allowed=REPORT_COLUMNS.map(function(x){return x.key;});var list=Array.isArray(value)?value.filter(function(x){return allowed.indexOf(x)>=0;}):[];return list.length?list:DEFAULT_COLUMNS.slice();}
function loadSaved(){try{return JSON.parse(window.localStorage.getItem(STORAGE)||"[]");}catch(e){return [];}}
export function ReportBuilderPage(){
  var ctx=useAppContext();
  var [fullMuminData,setFullMuminData]=useState(null);
  useEffect(function(){
    var active=true;
    ctx.loadReportMuminData().then(function(rows){if(active)setFullMuminData(rows||[]);}).catch(function(err){
      if(active&&ctx.showToast)ctx.showToast("Unable to load full report fields: "+(err.message||"Unknown error"),"error");
    });
    return function(){active=false;};
  },[]);
  var data=(fullMuminData||ctx.muminData||[]).filter(function(m){return !m.deleted_at;});
  var [search,setSearch]=useState(""),[startAge,setStartAge]=useState(""),[endAge,setEndAge]=useState(""),[sector,setSector]=useState(""),[gender,setGender]=useState(""),[status,setStatus]=useState(""),[hofOnly,setHofOnly]=useState(false),[hasPhone,setHasPhone]=useState(false);
  var [saved,setSaved]=useState(function(){return loadSaved();}),[savedName,setSavedName]=useState("");
  var [template,setTemplate]=useState("detailed");
  var [columns,setColumns]=useState(DEFAULT_COLUMNS.slice());
  var [columnError,setColumnError]=useState("");
  // Blank write-in columns (e.g. Signature) and a manual page-orientation override. Both apply to Print PDF.
  var [extraCols,setExtraCols]=useState([]),[layout,setLayout]=useState("");
  // Keep the photo immediately next to ITS ID wherever both are selected.
  var shownColumns=useMemo(function(){if(columns.indexOf("photo")<0||columns.indexOf("its")<0)return columns;var rest=columns.filter(function(k){return k!=="photo";});rest.splice(rest.indexOf("its")+1,0,"photo");return rest;},[columns]);
  var sectors=useMemo(function(){return Array.from(new Set(data.map(function(m){return String(m.area_sector||"").trim();}).filter(Boolean))).sort();},[data]);
  var rows=useMemo(function(){var q=search.trim().toLowerCase(),itsTokens=search.split(/[\s,;\n\r]+/).map(function(v){return v.trim();}).filter(Boolean),multipleIts=itsTokens.length>1||/[,;\n\r]/.test(search),lo=startAge===""?null:Number(startAge),hi=endAge===""?null:Number(endAge);return data.filter(function(m){
    var age=getMuminAge(m),source=m.source_data||{},its=String(m.its_number||m.its_id||"").trim(),hofIts=String(source.HOF_ID||source.hof_id||m.HOF_ID||m.hof_id||"").trim(),text=(its+" "+(m.name||"")+" "+(m.phone||"")+" "+hofIts).toLowerCase();
    if(q){if(multipleIts){if(itsTokens.indexOf(its)<0)return false;}else if(text.indexOf(q)<0)return false;}if(lo!==null&&(age===null||age<lo))return false;if(hi!==null&&(age===null||age>hi))return false;
    if(sector&&m.area_sector!==sector)return false;if(gender&&m.gender!==gender)return false;if(status&&m.status!==status)return false;
    if(hofOnly||template==="hof"){var type=String(source.HOF_FM_TYPE||source.hof_fm_type||m.HOF_FM_TYPE||m.hof_fm_type||"").toUpperCase();if(type!=="HOF"&&!(hofIts&&hofIts===its))return false;}if(hasPhone&&!String(m.phone||"").trim())return false;return true;
  });},[data,search,startAge,endAge,sector,gender,status,hofOnly,hasPhone,template]);
  var rowCtx=useMemo(function(){var c=data.slice();c._subSectors=ctx.subSectorsData||[];return c;},[data,ctx.subSectorsData]);
  function filters(){return {search:search,startAge:startAge,endAge:endAge,sector:sector,gender:gender,status:status,hofOnly:hofOnly,hasPhone:hasPhone,template:template,columns:columns,extraCols:extraCols,layout:layout};}
  function apply(f){setSearch(f.search||"");setStartAge(f.startAge||"");setEndAge(f.endAge||"");setSector(f.sector||"");setGender(f.gender||"");setStatus(f.status||"");setHofOnly(!!f.hofOnly);setHasPhone(!!f.hasPhone);setTemplate(f.template||"detailed");setColumns(normalizeColumns(f.columns));setExtraCols(Array.isArray(f.extraCols)?f.extraCols:[]);setLayout(f.layout==="portrait"||f.layout==="landscape"?f.layout:"");}
  function saveReport(){var name=savedName.trim();if(!name){alert("Enter a report name.");return;}var next=saved.filter(function(x){return x.name.toLowerCase()!==name.toLowerCase();});next.unshift({name:name,filters:filters(),updatedAt:new Date().toISOString()});next=next.slice(0,20);window.localStorage.setItem(STORAGE,JSON.stringify(next));setSaved(next);setSavedName("");}
  function removeReport(name){var next=saved.filter(function(x){return x.name!==name;});window.localStorage.setItem(STORAGE,JSON.stringify(next));setSaved(next);}
  function reset(){apply({});}
  function printReport(){ printElements(document.querySelector(".advanced-report-print-area"), "Advanced Report"); }
  // Opens a clean, self-contained A4 document with the selected columns and
  // filtered rows, then triggers the print dialog (choose "Save as PDF").
  async function printPdf(){
    if(!rows.length){alert("No records match the current filters.");return;}
    var photos=[];
    if(columns.indexOf("photo")>=0){
      try{photos=await Promise.all(rows.map(function(m){return m.photo_url?getPhotoUrl(m.photo_url):Promise.resolve(null);}));}
      catch(e){alert("Unable to prepare photos for the PDF. Please try again.");return;}
    }
    var n=shownColumns.length+extraCols.length;
    var landscape=layout==="landscape"?true:layout==="portrait"?false:n>6;
    var fontPx=n<=8?10:n<=14?8:n<=24?6.5:5.5;
    var title=template==="hof"?"HOF Names Directory":template==="compact"?"Compact Mumin Register":"Detailed Mumin Register";
    var filterBits=[];
    if(search.trim())filterBits.push("Search: "+search.trim());
    if(startAge!==""||endAge!=="")filterBits.push("Age: "+(startAge!==""?startAge:"0")+"–"+(endAge!==""?endAge:"∞"));
    if(sector)filterBits.push("Sector: "+sector);
    if(gender)filterBits.push("Gender: "+gender);
    if(status)filterBits.push("Status: "+status);
    if(hofOnly)filterBits.push("HOF only");
    if(hasPhone)filterBits.push("Has phone");
    var head=shownColumns.map(function(key){var col=REPORT_COLUMNS.find(function(x){return x.key===key;});return "<th>"+esc(col?col.label:key)+"</th>";}).join("")+extraCols.map(function(c){return "<th class='x'>"+esc(c)+"</th>";}).join("");
    var NO_SECTOR="No Sector Assigned";
    var groups={};
    rows.forEach(function(m,i){var k=String(m.area_sector||"").trim()||NO_SECTOR;(groups[k]=groups[k]||[]).push({m:m,i:i});});
    var sectorKeys=Object.keys(groups).sort(function(a,b){if(a===NO_SECTOR)return 1;if(b===NO_SECTOR)return -1;return a.localeCompare(b,undefined,{numeric:true});});
    function cellHtml(m,key,i){
      if(key==="photo"){var pu=photos[i];return "<td>"+(pu?"<img class='ph' src='"+esc(pu)+"' alt=''>":"<span class='ph e'>"+esc((m.name||"?").trim().charAt(0).toUpperCase())+"</span>")+"</td>";}
      var v=rowValue(m,key,rowCtx);return "<td>"+esc(v===""||v===null||v===undefined?"—":v)+"</td>";
    }
    // One continuous section per sector (no forced page breaks, to save paper); serial numbers restart per sector.
    var sections=sectorKeys.map(function(k){
      var g=groups[k];
      var trs=g.map(function(x,j){return "<tr><td class='sr'>"+(j+1)+"</td>"+shownColumns.map(function(key){return cellHtml(x.m,key,x.i);}).join("")+extraCols.map(function(){return "<td class='x'>&nbsp;</td>";}).join("")+"</tr>";}).join("");
      return "<section class='sec'><div class='sec-h'><span>Sector: "+esc(k)+"</span><span>"+g.length+" record"+(g.length===1?"":"s")+"</span></div><table><thead><tr><th>#</th>"+head+"</tr></thead><tbody>"+trs+"</tbody></table></section>";
    }).join("");
    var css="@page{size:A4 "+(landscape?"landscape":"portrait")+";margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff}"+
      "h1{font-size:18px;margin:0 0 2px}.sub{font-size:11px;color:#555;margin-bottom:6px}.meta{display:flex;justify-content:space-between;gap:12px;border-top:2px solid #b08a2e;border-bottom:1px solid #bbb;padding:6px 0;margin-bottom:8px;font-size:10px;color:#333}"+
      "table{width:100%;border-collapse:collapse;table-layout:auto;font-size:"+fontPx+"px}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th,td{border:1px solid #aaa;padding:3px 4px;text-align:left;vertical-align:top;word-break:break-word}th{background:#eee;font-weight:700}td.sr{color:#666;text-align:right}th.x,td.x{min-width:24mm}td.x{height:9mm}.ph{width:9mm;height:11mm;object-fit:cover;border:1px solid #ccc;border-radius:2px;display:block}.ph.e{display:flex;align-items:center;justify-content:center;background:#f4f0e7;color:#9b7625;font-weight:700}"+
      ".sec{margin-bottom:10px}.sec-h{break-after:avoid;page-break-after:avoid;display:flex;justify-content:space-between;background:#f4f0e7;border:1px solid #b08a2e;border-left:4px solid #b08a2e;padding:5px 8px;margin:0 0 4px;font-size:12px;font-weight:700}"+
      ".foot{margin-top:8px;font-size:9px;color:#666;display:flex;justify-content:space-between}@media screen{body{padding:16px}.tip{margin:0 0 12px;padding:8px 10px;background:#f4f1e6;border:1px solid #d9cfa8;font-size:12px}}@media print{.tip{display:none}}";
    var doc="<!doctype html><html><head><meta charset='utf-8'><title>"+esc(title)+" — Husaini Mohallah</title><style>"+css+"</style></head><body>"+
      "<div class='tip'>In the print dialog, choose <b>Save as PDF</b> as the destination.</div>"+
      "<h1>Husaini Mohallah Database</h1><div class='sub'>"+esc(title)+"</div>"+
      "<div class='meta'><span>Records: <b>"+rows.length+"</b> · Sectors: <b>"+sectorKeys.length+"</b></span><span>"+esc(filterBits.length?filterBits.join(" · "):"No filters applied")+"</span><span>Generated: "+esc(new Date().toLocaleString())+"</span></div>"+
      sections+
      "<div class='foot'><span>Husaini Mohallah Database · Confidential community record · Not to be shared with anyone without permission from an authorised person</span><span>"+n+" column"+(n===1?"":"s")+"</span></div>"+
      "<script>window.addEventListener('load',function(){setTimeout(function(){window.print()},300)});<\/script></body></html>";
    printHtml(title+" — Husaini Mohallah",doc);
  }
  function exportExcel(){var exportData=data.slice();exportData._subSectors=ctx.subSectorsData||[];var out=rows.map(function(m){var item={};shownColumns.forEach(function(key){var col=REPORT_COLUMNS.find(function(x){return x.key===key;});if(col)item[col.label]=key==="photo"?(m.photo_url?"Yes":""):rowValue(m,key,exportData);});return item;});var headers=shownColumns.map(function(key){var col=REPORT_COLUMNS.find(function(x){return x.key===key;});return col?col.label:key;});toXLS(out,headers,"advanced_report");}
  function toggleAllFields(all){setColumnError("");setColumns(all?REPORT_COLUMNS.map(function(c){return c.key;}):DEFAULT_COLUMNS.slice());}
  function toggleColumn(key){setColumnError("");setColumns(function(prev){if(prev.indexOf(key)>=0){if(prev.length===1){setColumnError("Select at least one column.");return prev;}return prev.filter(function(x){return x!==key;});}return prev.concat(key);});}
  return <div>
    <div className="page-hdr"><div className="page-title">Advanced Report Builder</div><div className="page-sub">Build, save and export filtered Mumin reports.</div></div>
    <AiReportBox enabled={!!ctx.canEdit} sectors={sectors} fieldOptions={FIELD_OPTIONS} onApply={apply}/>
    <div className="card"><div className="advanced-search-filters">
      <input className="input" placeholder="Search name / ITS, or enter multiple ITS separated by commas (e.g. 20309520, 30336904, 30336905)" value={search} onChange={function(e){setSearch(e.target.value);}}/>
      <input className="input" type="number" min="0" placeholder="Start Age" value={startAge} onChange={function(e){setStartAge(e.target.value);}}/>
      <input className="input" type="number" min="0" placeholder="End Age" value={endAge} onChange={function(e){setEndAge(e.target.value);}}/>
      <select className="input" value={sector} onChange={function(e){setSector(e.target.value);}}><option value="">All Sectors</option>{sectors.map(function(s){return <option key={s}>{s}</option>;})}</select>
      <select className="input" value={gender} onChange={function(e){setGender(e.target.value);}}><option value="">All Gender</option><option>Male</option><option>Female</option></select>
      <select className="input" value={status} onChange={function(e){setStatus(e.target.value);}}><option value="">All Status</option><option>Active</option><option>Inactive</option></select>
    </div><div style={{display:"flex",gap:14,flexWrap:"wrap",marginTop:12}}>
      <label><input type="checkbox" checked={hofOnly} onChange={function(e){setHofOnly(e.target.checked);}}/> HOF only</label><label><input type="checkbox" checked={hasPhone} onChange={function(e){setHasPhone(e.target.checked);}}/> Has phone</label>
      <button className="btn btn-ghost btn-sm" onClick={reset}>Reset Filters</button><button className="btn btn-primary btn-sm" onClick={exportExcel}>📊 Export Excel ({rows.length})</button><button className="btn btn-gold btn-sm no-print" onClick={printReport}>🖨 Print Report</button><button className="btn btn-gold btn-sm no-print" onClick={printPdf}>📄 Print PDF ({rows.length})</button>
    </div></div>
    <div className="card" style={{marginTop:16}}><div className="card-hdr"><span className="card-title">Printable Report Layout</span></div><div style={{padding:14,display:"flex",gap:12,flexWrap:"wrap",alignItems:"center"}}><label style={{display:"flex",gap:8,alignItems:"center"}}>Template <select className="input" value={template} onChange={function(e){setTemplate(e.target.value);}}><option value="detailed">Detailed Register</option><option value="compact">Compact Register</option><option value="hof">HOF Names Directory</option></select></label><label style={{display:"flex",gap:8,alignItems:"center"}}>Page <select className="input" value={layout} onChange={function(e){setLayout(e.target.value);}}><option value="">Auto</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>{extraCols.length>0&&<span className="muted">Blank PDF columns: <b>{extraCols.join(", ")}</b> <button className="btn btn-ghost btn-sm" onClick={function(){setExtraCols([]);}}>Clear</button></span>}<span className="muted">Choose a layout, then use Print Report or Print PDF (choose “Save as PDF” in the print dialog).</span></div></div>
    <div className="card" style={{marginTop:16}}><div className="card-hdr"><span className="card-title">Saved Reports</span><span style={{fontSize:11,color:"#6b7280"}}>{saved.length}/20</span></div>
      <div style={{padding:14,display:"flex",gap:8,flexWrap:"wrap"}}><input className="input" style={{maxWidth:320}} placeholder="Report name, e.g. Seniors - Sector A" value={savedName} onChange={function(e){setSavedName(e.target.value);}} onKeyDown={function(e){if(e.key==="Enter")saveReport();}}/><button className="btn btn-gold btn-sm" onClick={saveReport}>Save Current Report</button></div>
      {saved.length>0&&<div style={{padding:"0 14px 14px",display:"flex",gap:8,flexWrap:"wrap"}}>{saved.map(function(r){return <div key={r.name} style={{display:"flex",alignItems:"center",gap:6,border:"1px solid rgba(255,255,255,.08)",borderRadius:8,padding:"7px 9px"}}><button className="btn btn-ghost btn-sm" onClick={function(){apply(r.filters);}}>{r.name}</button><button className="btn btn-ghost btn-sm" title="Delete saved report" onClick={function(){removeReport(r.name);}}>×</button></div>;})}</div>}
    </div>
    <div className="card report-fields-card" style={{marginTop:16}}><div className="card-hdr"><span className="card-title">☰ Fields Name</span><span style={{fontSize:11,color:"#6b7280"}}>{columns.length} selected of {REPORT_COLUMNS.length}</span></div><div className="report-fields-selectall"><label><input type="checkbox" checked={columns.length===REPORT_COLUMNS.length} onChange={function(e){toggleAllFields(e.target.checked);}}/> Select all Fields</label></div><div className="report-fields-grid">{REPORT_COLUMNS.map(function(col){var selected=columns.indexOf(col.key)>=0;return <label key={col.key} className="report-field-option"><input type="checkbox" checked={selected} onChange={function(){toggleColumn(col.key);}}/><span>{col.label}</span></label>;})}</div>{columnError&&<div style={{color:"#b91c1c",fontSize:12,padding:"0 14px 12px"}}>{columnError}</div>}<div className="report-fields-footer"><span className="muted">Selected fields are used for the results table, Excel export, printed report and PDF.</span><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="btn btn-gold btn-sm" onClick={printPdf}>Print PDF</button><button className="btn btn-primary btn-sm" onClick={exportExcel}>Download Data in Excel</button></div></div></div>
    <div className="card advanced-report-print-area" style={{marginTop:16}}><div className="card-hdr"><span className="card-title">{template==="hof"?"HOF Names Directory":"Results"} ({rows.length})</span></div><div className="print-header" style={{padding:"14px 0"}}><h2 style={{margin:"0 0 4px"}}>Husaini Mohallah Database</h2><p style={{margin:0}}>{template==="hof"?"HOF Names Directory":template==="compact"?"Compact Mumin Register":"Detailed Mumin Register"} · {rows.length} records</p></div><div style={{overflowX:"auto"}}><table><thead><tr>{shownColumns.map(function(key){var col=REPORT_COLUMNS.find(function(x){return x.key===key;});return <th key={key}>{col?col.label:key}</th>;})}</tr></thead><tbody>{rows.map(function(m){return <tr key={m.id}>{shownColumns.map(function(key){if(key==="photo")return <td key={key}><PhotoCell url={m.photo_url} name={m.name}/></td>;var value=rowValue(m,key,rowCtx);return <td key={key}>{value===""||value===null?"—":value}</td>;})}</tr>;})}</tbody></table></div><div className="muted no-print" style={{padding:12}}>Showing all {rows.length} filtered results. Use Print Report or Print PDF for the selected layout.</div></div>
  </div>;
}
