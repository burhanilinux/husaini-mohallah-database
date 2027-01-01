import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../context/AppContext.jsx";
import { sbGet, sbInsert, sbUpdate, sbDeleteWhere } from "../lib/supabase.js";
import { getMarafiqFileUrl, downloadMarafiqFile, uploadMarafiqFile } from "../lib/marafiqFiles.js";
import "./MarafiqPage.css";
import { usePhotoUrl } from "../lib/usePhotoUrl.js";
import { getExtendedProfile } from "../lib/muminProfile.ts";
import { printHtml } from "../lib/printFrame.js";
import * as XLSX from "xlsx";

const TABS = [
  ["overview","Overview"],["mumineen","Mumineen"],["assistance","Assistance"],["reports","Report Centre"],["sectors","Sectors"],["occupations","Occupations"],["files","Files"],["activity","Activity"],["reconciliation","Reconciliation"]
];
const TABLES = {
  assistance: ["marafiq_assistance_records","id,its_no,source_full_name,sabil_no,assistance_type,assistance_item,year,hijri_year,amount,notes,source_created_at,mumin_id,workflow_status,applied_date,reviewed_date,approved_date,distributed_date,completed_date,approval_remarks,updated_at"],
  sectors: ["marafiq_sectors","id,name,masool,source_created_at"],
  occupations: ["marafiq_occupations","id,name,source_created_at"],
  files: ["marafiq_files","id,file_name,file_type,file_size,category,migration_status,migration_note,source_created_at,mumin_id,storage_path"],
  activity: ["marafiq_activity_log","id,action,details,performed_by,source_created_at,mumin_id"]
};
function fmt(value) { return value == null || value === "" ? "—" : String(value); }
function date(value) { return value ? new Date(value).toLocaleDateString() : "—"; }
function assistanceItem(row) { const value=row?.assistance_item||row?.notes; return value ? String(value).replace(/^Enayat\s*\/\s*Item Support:\s*/i,"") : "—"; }
function assistanceCategory(value) { const s=String(value||"").toLowerCase().replace(/[_\\s]+/g,"-"); if(s.includes("kaffaf")) return "kaffaf"; if(s.includes("muvasaat")) return "muvasaat"; if(s.includes("rmm")||s.includes("mustawaa")) return "rmm"; return "other"; }

export default function MarafiqPage() {
  const [tab,setTab]=useState("overview");
  const [data,setData]=useState({});
  const [mumineen,setMumineen]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [search,setSearch]=useState("");
  const [assistanceFilters,setAssistanceFilters]=useState({hijriYear:"",category:"",workflowStatus:""});
  const [reportFilters,setReportFilters]=useState({reportType:"assistance_register",hijriYear:"",category:"",workflowStatus:"",muminId:""});
  const [marafiqMuminIds,setMarafiqMuminIds]=useState([]);
  const [selectedMumin,setSelectedMumin]=useState(null);
  const app = useAppContext();
  const [showLinkMumin,setShowLinkMumin]=useState(false);
  const [linkMuminId,setLinkMuminId]=useState("");
  const [linkMuminSearch,setLinkMuminSearch]=useState("");
  const [assistanceMuminSearch,setAssistanceMuminSearch]=useState("");
  const [showAssistanceForm,setShowAssistanceForm]=useState(false);
  const [assistanceForm,setAssistanceForm]=useState({mumin_id:"",assistance_type:"rmm",assistance_item:"",year:new Date().getFullYear(),hijri_year:"1448",amount:"",notes:""});
  const [workflowRecordId,setWorkflowRecordId]=useState("");
  const [workflowForm,setWorkflowForm]=useState({workflow_status:"Applied",applied_date:"",reviewed_date:"",approved_date:"",distributed_date:"",completed_date:"",approval_remarks:""});
  const [showSimpleForm,setShowSimpleForm]=useState(false);
  const [simpleForm,setSimpleForm]=useState({name:"",masool:""});
  const [fileForm,setFileForm]=useState({mumin_id:"",category:"general"});
  const [savingEntry,setSavingEntry]=useState(false);

  async function load() {
    setLoading(true); setError("");
    try {
      const [mumin, links, ...results] = await Promise.all([
        sbGet("mumin_data","select=id,its_number,its_id,name,sabil_no,age,gender,phone,email,address,dob,status,photo_url,area_sector,sub_sector_id,family_id,spouse_its_id,ashara_mubaraka,occupation,sub_occupation,qualification,languages,hunars,marital_status,blood_group,misaq,city,vatan,nationality,whatsapp_no,housing,type_of_house,data_verification_status,photo_verification_status,quran_sanad,qadambosi_sharaf,raudat_tahera_ziyarat,karbala_ziyarat,warakatul_tarkhis,last_scanned_event,last_scanned_place,school_institute,source_data&deleted_at=is.null&order=name.asc"),
        sbGet("marafiq_mumin_links","select=mumin_id,its_no,match_status&order=its_no.asc"),
        ...Object.values(TABLES).map(([table,cols])=>sbGet(table,"select="+cols+"&order=source_created_at.desc"))
      ]);
      setMumineen(mumin||[]);
      setMarafiqMuminIds((links||[]).map(link=>String(link.mumin_id)));
      const next={}; Object.keys(TABLES).forEach((key,i)=>next[key]=results[i]||[]);
      setData(next);
    } catch(e) { setError(e.message||"Unable to load Marafiq data. Check module access and try again."); }
    finally { setLoading(false); }
  }
  useEffect(()=>{load();},[]);
  const muminById=useMemo(()=>new Map(mumineen.map(m=>[String(m.id),m])),[mumineen]);
  const linked=(id)=>muminById.get(String(id));
  const rows=data[tab]||[];
  const muminRows=mumineen.filter(m=>marafiqMuminIds.includes(String(m.id)));
  const filtered=tab==="mumineen" ? muminRows.filter(m=>JSON.stringify(m).toLowerCase().includes(search.toLowerCase())) : rows.filter(row=>JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
  const hijriYearOptions=[...new Set((data.assistance||[]).map(r=>r.hijri_year).filter(v=>v!==null&&v!==undefined&&v!=="").map(Number))].sort((a,b)=>b-a);
  const displayedRows=tab==="assistance" ? filtered.filter(r=>(!assistanceFilters.hijriYear||(assistanceFilters.hijriYear==="__unset"?(r.hijri_year==null||r.hijri_year===""):String(r.hijri_year)===assistanceFilters.hijriYear))&&(!assistanceFilters.category||assistanceCategory(r.assistance_type)===assistanceFilters.category)&&(!assistanceFilters.workflowStatus||(r.workflow_status||"Not Set")===assistanceFilters.workflowStatus)) : filtered;
  const selectedFiles=selectedMumin ? (data.files||[]).filter(file=>String(file.mumin_id)===String(selectedMumin.id)) : [];
  const selectedAssistance=selectedMumin ? (data.assistance||[]).filter(record=>String(record.mumin_id)===String(selectedMumin.id)) : [];
  const selectedMuminActivity=selectedMumin ? (data.activity||[]).filter(item=>String(item.mumin_id)===String(selectedMumin.id)).slice().sort((a,b)=>new Date(b.source_created_at||0)-new Date(a.source_created_at||0)) : [];
  const selectedHijriHistory=selectedAssistance.reduce((groups,record)=>{const year=record.hijri_year?String(record.hijri_year)+" AH":"Not recorded";const category=assistanceCategory(record.assistance_type).toUpperCase();const key=year+" · "+category;const item=groups[key]||{year,category,count:0,amount:0};item.count+=1;item.amount+=Number(record.amount||0);groups[key]=item;return groups;},{});
  const selectedPhotoUrl=usePhotoUrl(selectedMumin?.photo_url);
  const selectedExtendedProfile=getExtendedProfile(selectedMumin);
  const total=(key)=>(data[key]||[]).length;

  const canEdit = app.canEdit;
  const unlinkedMumineen = mumineen.filter(m=>!marafiqMuminIds.includes(String(m.id)));
  const linkMuminOptions = unlinkedMumineen.filter(m=>[m.name,m.its_number,m.its_id,m.sabil_no].some(v=>String(v||"").toLowerCase().includes(linkMuminSearch.toLowerCase())));
  const assistanceMuminOptions = muminRows.filter(m=>[m.name,m.its_number,m.its_id,m.sabil_no].some(v=>String(v||"").toLowerCase().includes(assistanceMuminSearch.toLowerCase())));
  function printMarafiq(target) {
    const escPrint=(value)=>String(value==null||value===""?"—":value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
    const printedAt=new Date().toLocaleString();
    if(target==="profile"){
      if(!selectedMumin){window.alert("Open a Mumin profile before printing.");return;}
      const profileFields=[
        ["Mumin Name",selectedMumin.name],["ITS Number",selectedMumin.its_number||selectedMumin.its_id],["Sabil Number",selectedMumin.sabil_no],
        ["Age",selectedMumin.age],["Gender",selectedMumin.gender],["Date of Birth",selectedMumin.dob],["Status",selectedMumin.status],
        ["Mobile",selectedMumin.phone],["WhatsApp",selectedExtendedProfile?.whatsapp],["Email",selectedMumin.email],["Address",selectedMumin.address],
        ["Sector",selectedMumin.area_sector],["City",selectedExtendedProfile?.city],["Vatan",selectedExtendedProfile?.vatan],["Nationality",selectedExtendedProfile?.nationality],
        ["Occupation",selectedExtendedProfile?.occupation],["Sub-occupation",selectedExtendedProfile?.subOccupation],["Qualification",selectedExtendedProfile?.qualification],
        ["Languages",selectedExtendedProfile?.languages],["Hunars",selectedExtendedProfile?.hunars],["Marital Status",selectedExtendedProfile?.maritalStatus],
        ["Blood Group",selectedExtendedProfile?.bloodGroup],["Misaq",selectedExtendedProfile?.misaq],["Ashara Mubaraka",selectedExtendedProfile?.asharaMubaraka],
        ["Housing",selectedExtendedProfile?.housing],["Type of House",selectedExtendedProfile?.typeOfHouse],["School / Institute",selectedMumin.school_institute]
      ];
      const detailRows=profileFields.map(([label,value])=>"<tr><th>"+escPrint(label)+"</th><td>"+escPrint(value)+"</td></tr>").join("");
      const assistanceRows=selectedAssistance.length?selectedAssistance.map((r,i)=>"<tr><td>"+(i+1)+"</td><td>"+escPrint(r.assistance_type)+"</td><td>"+escPrint(assistanceItem(r))+"</td><td>"+escPrint(r.hijri_year?r.hijri_year+" AH":"Not recorded")+"</td><td>"+escPrint(r.workflow_status||"Not Set")+"</td><td>"+escPrint(r.amount==null?"—":Number(r.amount).toLocaleString())+"</td><td>"+escPrint(r.notes&&r.notes!==r.assistance_item?r.notes:"—")+"</td><td>"+escPrint(date(r.source_created_at))+"</td></tr>").join(""):"<tr><td colspan='8'>No assistance records.</td></tr>";
      const hijriRows=Object.values(selectedHijriHistory).sort((a,b)=>b.year.localeCompare(a.year,undefined,{numeric:true})).map((r,i)=>"<tr><td>"+(i+1)+"</td><td>"+escPrint(r.year)+"</td><td>"+escPrint(r.category)+"</td><td>"+r.count+"</td><td>"+escPrint(Number(r.amount).toLocaleString())+"</td></tr>").join("")||"<tr><td colspan='5'>No Hijri-year history recorded.</td></tr>";
      const activityRows=selectedMuminActivity.map((item,i)=>"<tr><td>"+(i+1)+"</td><td>"+escPrint(item.action)+"</td><td>"+escPrint(typeof item.details==="string"?item.details:JSON.stringify(item.details||{}))+"</td><td>"+escPrint(item.performed_by)+"</td><td>"+escPrint(date(item.source_created_at))+"</td></tr>").join("")||"<tr><td colspan='5'>No linked activity history.</td></tr>";
      const fileRows=selectedFiles.length?selectedFiles.map((file,i)=>"<tr><td>"+(i+1)+"</td><td>"+escPrint(file.file_name)+"</td><td>"+escPrint(file.category)+"</td><td>"+escPrint(file.file_type)+"</td><td>"+escPrint(file.file_size?Math.round(file.file_size/1024)+" KB":"—")+"</td></tr>").join(""):"<tr><td colspan='5'>No attached files.</td></tr>";
      const photo=selectedPhotoUrl?"<img class='photo' src='"+escPrint(selectedPhotoUrl)+"' alt='Mumin profile photo'>":"";
      const css="@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#171717;background:#fff;font-size:10px}header{display:flex;align-items:center;gap:14px;border-bottom:2px solid #b08a2e;padding-bottom:9px;margin-bottom:12px}.photo{width:76px;height:76px;object-fit:cover;border:1px solid #bbb;border-radius:5px}h1{font-size:19px;margin:0 0 4px}.sub{font-size:10px;color:#555;margin:0}.meta{font-size:9px;color:#555;margin:8px 0 12px}h2{font-size:13px;margin:15px 0 6px;color:#6c531a}table{width:100%;border-collapse:collapse;font-size:9px}th,td{border:1px solid #aaa;padding:5px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#f1eee7;font-weight:700}.details th{width:29%}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}.foot{margin-top:12px;padding-top:6px;border-top:1px solid #bbb;font-size:8px;color:#666}";
      const html="<!doctype html><html><head><meta charset='utf-8'><title>"+escPrint(selectedMumin.name||"Mumin Profile")+"</title><style>"+css+"</style></head><body><header>"+photo+"<div><h1>Husaini Mohallah Database</h1><p class='sub'>Marafiq Module · Mumin Profile</p><p class='sub'>"+escPrint(selectedMumin.name||"")+"</p></div></header><div class='meta'>Printed: "+escPrint(printedAt)+" · ITS: "+escPrint(selectedMumin.its_number||selectedMumin.its_id)+" · Sabil: "+escPrint(selectedMumin.sabil_no)+"</div><h2>Mumin Details</h2><table class='details'><tbody>"+detailRows+"</tbody></table><h2>Hijri Year Summary</h2><table><thead><tr><th>#</th><th>Hijri Year</th><th>Category</th><th>Records</th><th>Total Amount</th></tr></thead><tbody>"+hijriRows+"</tbody></table><h2>Marafiq Assistance History ("+selectedAssistance.length+")</h2><table><thead><tr><th>#</th><th>Category</th><th>Item / Support</th><th>Hijri Year</th><th>Workflow Status</th><th>Amount</th><th>Notes</th><th>Date</th></tr></thead><tbody>"+assistanceRows+"</tbody></table><h2>Activity Timeline ("+selectedMuminActivity.length+")</h2><table><thead><tr><th>#</th><th>Activity</th><th>Details</th><th>Performed By</th><th>Date</th></tr></thead><tbody>"+activityRows+"</tbody></table><h2>Attached Files ("+selectedFiles.length+")</h2><table><thead><tr><th>#</th><th>File Name</th><th>Category</th><th>File Type</th><th>Size</th></tr></thead><tbody>"+fileRows+"</tbody></table><footer class='foot'>Marafiq Module · Mumin Profile · "+escPrint(selectedMumin.name||"")+"</footer></body></html>";
      printHtml("Mumin Profile",html);
      return;
    }
    let title="",subtitle="",columns=[],records=[],groupFor=null;
    if(target==="list"){
      title="Marafiq Mumineen";
      subtitle="Mumin Directory";
      records=filtered.slice();
      columns=[["name","Mumin Name",m=>m.name],["its","ITS No.",m=>m.its_number||m.its_id],["sabil","Sabil No.",m=>m.sabil_no],["phone","Phone",m=>m.phone],["sector","Sector",m=>m.area_sector],["status","Status",m=>m.status],["files","Files",m=>(data.files||[]).filter(file=>String(file.mumin_id)===String(m.id)).length]];
      groupFor=m=>String(m.area_sector||"").trim()||"No Sector Assigned";
    }else if(tab==="assistance"){
      title="Marafiq Assistance";
      subtitle="Assistance Register";
      records=displayedRows.slice();
      columns=[["mumin","Mumin Name",r=>linked(r.mumin_id)?.name||r.source_full_name||"Unlinked"],["its","ITS No.",r=>r.its_no],["sabil","Sabil No.",r=>r.sabil_no],["type","Assistance Category",r=>r.assistance_type],["item","Item / Support",r=>assistanceItem(r)],["hijri","Hijri Year",r=>r.hijri_year?r.hijri_year+" AH":"Not recorded"],["status","Workflow Status",r=>r.workflow_status||"Not Set"],["applied","Applied",r=>date(r.applied_date)],["approved","Approved",r=>date(r.approved_date)],["distributed","Distributed",r=>date(r.distributed_date)],["completed","Completed",r=>date(r.completed_date)],["amount","Amount",r=>r.amount==null?"—":Number(r.amount).toLocaleString()],["remarks","Approval Remarks",r=>r.approval_remarks||"—"],["notes","Notes",r=>r.notes&&r.notes!==r.assistance_item?r.notes:"—"],["date","Created",r=>date(r.source_created_at)]];
      groupFor=r=>String(r.assistance_type||"Other").trim()||"Other";
    }else{
      title="Marafiq "+tab.charAt(0).toUpperCase()+tab.slice(1);
      subtitle=title+" Register";
      records=displayedRows.slice();
      columns=tab==="sectors"?[["name","Sector",r=>r.name],["masool","Masool",r=>r.masool],["date","Created",r=>date(r.source_created_at)]]:tab==="occupations"?[["name","Occupation",r=>r.name],["date","Created",r=>date(r.source_created_at)]]:tab==="files"?[["file","File",r=>r.file_name],["category","Category",r=>r.category],["type","File Type",r=>r.file_type],["size","Size",r=>r.file_size?Math.round(r.file_size/1024)+" KB":"—"]]:[["action","Action",r=>r.action],["by","Performed By",r=>r.performed_by],["date","Date",r=>date(r.source_created_at)]];
    }
    if(!records.length){window.alert("No records to print.");return;}
    const groups={};
    records.forEach((record)=>{const key=groupFor?groupFor(record):"All Records";(groups[key]=groups[key]||[]).push(record);});
    const groupNames=Object.keys(groups).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
    const head="<th>#</th>"+columns.map(c=>"<th>"+escPrint(c[1])+"</th>").join("");
    const sections=groupNames.map((group)=>"<section class='sec'><div class='sec-h'><strong>"+escPrint(group)+"</strong><span>"+groups[group].length+" record"+(groups[group].length===1?"":"s")+"</span></div><table><thead><tr>"+head+"</tr></thead><tbody>"+groups[group].map((record,index)=>"<tr><td class='sr'>"+(index+1)+"</td>"+columns.map(c=>"<td>"+escPrint(c[2](record))+"</td>").join("")+"</tr>").join("")+"</tbody></table></section>").join("");
    const filterMeta=target==="list"?(search.trim()?"Search: "+search.trim():"All linked Mumineen"):("Records: "+records.length+(assistanceFilters.hijriYear?" · Hijri year: "+(assistanceFilters.hijriYear==="__unset"?"Not recorded":assistanceFilters.hijriYear+" AH"):"")+(assistanceFilters.category?" · Category: "+assistanceFilters.category.toUpperCase():""));
    const css="@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff}h1{font-size:19px;margin:0 0 3px}.sub{font-size:11px;color:#555;margin:0 0 8px}.meta{display:flex;justify-content:space-between;gap:12px;border-top:2px solid #b08a2e;border-bottom:1px solid #bbb;padding:7px 0;margin-bottom:10px;font-size:10px;color:#333}.sec{margin:0 0 10px}.sec-h{break-after:avoid;page-break-after:avoid;display:flex;justify-content:space-between;gap:12px;background:#f4f0e7;border:1px solid #b08a2e;border-left:4px solid #b08a2e;padding:6px 8px;margin:0 0 4px;font-size:11px}table{width:100%;border-collapse:collapse;table-layout:auto;font-size:9px}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th,td{border:1px solid #aaa;padding:4px 5px;text-align:left;vertical-align:top;word-break:break-word}th{background:#eee;font-weight:700}td.sr{color:#666;text-align:right;width:7mm}.foot{margin-top:9px;padding-top:5px;border-top:1px solid #bbb;font-size:9px;color:#666;display:flex;justify-content:space-between}@media screen{body{padding:16px}}";
    const html="<!doctype html><html><head><meta charset='utf-8'><title>"+escPrint(title)+"</title><style>"+css+"</style></head><body><header><h1>Husaini Mohallah Database</h1><p class='sub'>"+escPrint(subtitle)+"</p></header><div class='meta'><span>"+escPrint(filterMeta)+" · "+records.length+" records</span><span>Printed: "+escPrint(printedAt)+"</span></div>"+sections+"<footer class='foot'><span>Marafiq Module · "+escPrint(title)+"</span><span>"+records.length+" records</span></footer></body></html>";
    printHtml(title,html);
  }

  function getMarafiqReportRows() {
    const type=reportFilters.reportType;
    const forcedCategory=type==="rmm"?"rmm":type==="kaffaf"?"kaffaf":type==="muvasaat"?"muvasaat":"";
    return (data.assistance||[]).filter(record=>{
      if(reportFilters.hijriYear&&String(record.hijri_year||"")!==reportFilters.hijriYear)return false;
      const category=forcedCategory||reportFilters.category;
      if(category&&assistanceCategory(record.assistance_type)!==category)return false;
      if(reportFilters.workflowStatus&&(record.workflow_status||"Not Set")!==reportFilters.workflowStatus)return false;
      if(reportFilters.muminId&&String(record.mumin_id||"")!==String(reportFilters.muminId))return false;
      return true;
    });
  }
  function downloadMarafiqReportXls() {
    const type=reportFilters.reportType;
    const labels={assistance_register:"Assistance Register",rmm:"RMM Assistance Report",kaffaf:"Kaffaf Assistance Report",muvasaat:"Muvasaat Assistance Report",sector_assistance:"Sector-wise Assistance Report",mumin_history:"Mumin Assistance History",hijri_summary:"Hijri Year Summary",workflow_summary:"Workflow Status Summary"};
    const title=labels[type]||"Marafiq Report";
    const records=getMarafiqReportRows();
    if(type==="mumin_history"&&!reportFilters.muminId){window.alert("Select a Mumin for the individual history report.");return;}
    if(!records.length){window.alert("No assistance records match the selected report filters.");return;}
    const person=r=>linked(r.mumin_id);
    const totalAmount=records.reduce((sum,r)=>sum+Number(r.amount||0),0);
    let rows=[],headers=[];
    const summaryCounts=items=>({
      records:items.length,
      totalAmount:items.reduce((sum,r)=>sum+Number(r.amount||0),0),
      approved:items.filter(r=>["Approved","Distributed","Completed"].includes(r.workflow_status)).length,
      distributed:items.filter(r=>["Distributed","Completed"].includes(r.workflow_status)).length,
      completed:items.filter(r=>r.workflow_status==="Completed").length
    });
    if(type==="sector_assistance"||type==="hijri_summary"||type==="workflow_summary"){
      const groups={};
      records.forEach(r=>{
        const key=type==="sector_assistance"?String(person(r)?.area_sector||"Not assigned").trim()||"Not assigned":type==="hijri_summary"?String(r.hijri_year||"Not recorded")+"|"+assistanceCategory(r.assistance_type):String(r.workflow_status||"Not Set");
        (groups[key]=groups[key]||[]).push(r);
      });
      rows=Object.keys(groups).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(key=>{
        const items=groups[key],stats=summaryCounts(items);
        if(type==="sector_assistance")return {"Sector":key,"Records":stats.records,"Total Amount":stats.totalAmount,"Approved+":stats.approved,"Distributed+":stats.distributed,"Completed":stats.completed};
        if(type==="hijri_summary"){const [year,category]=key.split("|");return {"Hijri Year":year==="Not recorded"?year:year+" AH","Category":category.toUpperCase(),"Records":stats.records,"Total Amount":stats.totalAmount,"Approved+":stats.approved,"Distributed+":stats.distributed,"Completed":stats.completed};}
        return {"Workflow Status":key,"Records":stats.records,"Total Amount":stats.totalAmount};
      });
    }else{
      rows=records.slice().sort((a,b)=>new Date(a.source_created_at||0)-new Date(b.source_created_at||0)).map(r=>({
        "Mumin":person(r)?.name||r.source_full_name||"Unlinked",
        "ITS No.":r.its_no||"",
        "Sabil No.":r.sabil_no||"",
        "Category":r.assistance_type||"",
        "Item / Support":assistanceItem(r),
        "Hijri Year":r.hijri_year?r.hijri_year+" AH":"Not recorded",
        "Status":r.workflow_status||"Not Set",
        "Applied":r.applied_date||"",
        "Approved":r.approved_date||"",
        "Distributed":r.distributed_date||"",
        "Completed":r.completed_date||"",
        "Amount":r.amount==null?"":Number(r.amount),
        "Approval Remarks":r.approval_remarks||"",
        "Notes":r.notes&&r.notes!==r.assistance_item?r.notes:"",
        "Created":r.source_created_at||""
      }));
    }
    if(rows.length) headers=Object.keys(rows[0]);
    const dataRows=rows.map((row,index)=>({"#":index+1,...row}));
    const worksheet=XLSX.utils.json_to_sheet(dataRows,{header:["#",...headers]});
    worksheet["!cols"]=[{wch:6},...headers.map(h=>({wch:Math.min(34,Math.max(13,String(h).length+5))}))];
    worksheet["!autofilter"]={ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:dataRows.length,c:headers.length}})};
    const info=XLSX.utils.aoa_to_sheet([
      ["Husaini Mohallah Database · Marafiq Module"],
      ["Report",title],
      ["Hijri Year",reportFilters.hijriYear?reportFilters.hijriYear+" AH":"All"],
      ["Category",reportFilters.category||"All"],
      ["Workflow Status",reportFilters.workflowStatus||"All"],
      ["Mumin",reportFilters.muminId?(person(records[0])?.name||"Selected Mumin"):"All"],
      ["Source Assistance Records",records.length],
      ["Total Amount",totalAmount],
      ["Generated",new Date().toLocaleString()]
    ]);
    info["!cols"]=[{wch:28},{wch:38}];
    const workbook=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook,worksheet,"Report");
    XLSX.utils.book_append_sheet(workbook,info,"Report Info");
    const safeName=title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"marafiq-report";
    XLSX.writeFile(workbook,"marafiq-"+safeName+".xls",{bookType:"biff8"});
  }
  function printMarafiqReport() {
    const type=reportFilters.reportType;
    const labels={assistance_register:"Assistance Register",rmm:"RMM Assistance Report",kaffaf:"Kaffaf Assistance Report",muvasaat:"Muvasaat Assistance Report",sector_assistance:"Sector-wise Assistance Report",mumin_history:"Mumin Assistance History",hijri_summary:"Hijri Year Summary",workflow_summary:"Workflow Status Summary"};
    const title=labels[type]||"Marafiq Report";
    const records=getMarafiqReportRows();
    if(type==="mumin_history"&&!reportFilters.muminId){window.alert("Select a Mumin for the individual history report.");return;}
    if(!records.length){window.alert("No assistance records match the selected report filters.");return;}
    const esc=value=>String(value==null||value===""?"—":value).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
    const amount=value=>Number(value||0).toLocaleString("en-IN",{maximumFractionDigits:2});
    const person=r=>linked(r.mumin_id);
    let columns=[],rows=[];
    if(type==="sector_assistance"){
      const groups={};
      records.forEach(r=>{const key=String(person(r)?.area_sector||"Not assigned").trim()||"Not assigned";(groups[key]=groups[key]||[]).push(r);});
      rows=Object.keys(groups).sort((a,b)=>a.localeCompare(b)).map(sector=>{const items=groups[sector];return {sector,count:items.length,amount:items.reduce((sum,r)=>sum+Number(r.amount||0),0),approved:items.filter(r=>["Approved","Distributed","Completed"].includes(r.workflow_status)).length,distributed:items.filter(r=>["Distributed","Completed"].includes(r.workflow_status)).length,completed:items.filter(r=>r.workflow_status==="Completed").length};});
      columns=[["Sector",r=>r.sector],["Records",r=>r.count],["Total Amount",r=>amount(r.amount)],["Approved+",r=>r.approved],["Distributed+",r=>r.distributed],["Completed",r=>r.completed]];
    }else if(type==="hijri_summary"){
      const groups={};
      records.forEach(r=>{const key=String(r.hijri_year||"Not recorded")+"|"+assistanceCategory(r.assistance_type);(groups[key]=groups[key]||[]).push(r);});
      rows=Object.keys(groups).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(key=>{const [year,category]=key.split("|");const items=groups[key];return {year:year==="Not recorded"?year:year+" AH",category:category.toUpperCase(),count:items.length,amount:items.reduce((sum,r)=>sum+Number(r.amount||0),0),approved:items.filter(r=>["Approved","Distributed","Completed"].includes(r.workflow_status)).length,distributed:items.filter(r=>["Distributed","Completed"].includes(r.workflow_status)).length,completed:items.filter(r=>r.workflow_status==="Completed").length};});
      columns=[["Hijri Year",r=>r.year],["Category",r=>r.category],["Records",r=>r.count],["Total Amount",r=>amount(r.amount)],["Approved+",r=>r.approved],["Distributed+",r=>r.distributed],["Completed",r=>r.completed]];
    }else if(type==="workflow_summary"){
      const groups={};
      records.forEach(r=>{const key=String(r.workflow_status||"Not Set");(groups[key]=groups[key]||[]).push(r);});
      rows=Object.keys(groups).sort().map(status=>{const items=groups[status];return {status,count:items.length,amount:items.reduce((sum,r)=>sum+Number(r.amount||0),0)};});
      columns=[["Workflow Status",r=>r.status],["Records",r=>r.count],["Total Amount",r=>amount(r.amount)]];
    }else{
      rows=records.slice().sort((a,b)=>new Date(a.source_created_at||0)-new Date(b.source_created_at||0));
      columns=[["Mumin",r=>person(r)?.name||r.source_full_name||"Unlinked"],["ITS No.",r=>r.its_no],["Sabil No.",r=>r.sabil_no],["Category",r=>r.assistance_type],["Item / Support",r=>assistanceItem(r)],["Hijri Year",r=>r.hijri_year?r.hijri_year+" AH":"Not recorded"],["Status",r=>r.workflow_status||"Not Set"],["Applied",r=>date(r.applied_date)],["Approved",r=>date(r.approved_date)],["Distributed",r=>date(r.distributed_date)],["Completed",r=>date(r.completed_date)],["Amount",r=>amount(r.amount)],["Approval Remarks",r=>r.approval_remarks],["Notes",r=>r.notes&&r.notes!==r.assistance_item?r.notes:"—"]];
    }
    const totalAmount=records.reduce((sum,r)=>sum+Number(r.amount||0),0);
    const filterText=[reportFilters.hijriYear?"Hijri Year: "+reportFilters.hijriYear+"H":"All Hijri Years",reportFilters.category?"Category: "+reportFilters.category.toUpperCase():"All Categories",reportFilters.workflowStatus?"Status: "+reportFilters.workflowStatus:"All Statuses",reportFilters.muminId?"Mumin: "+(person(records[0])?.name||"Selected Mumin"):"All Mumineen"].join(" · ");
    const head="<th>#</th>"+columns.map(c=>"<th>"+esc(c[0])+"</th>").join("");
    const body=rows.map((r,i)=>"<tr><td>"+(i+1)+"</td>"+columns.map(c=>"<td>"+esc(c[1](r))+"</td>").join("")+"</tr>").join("");
    const css="@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#171717;background:#fff;font-size:10px;line-height:1.45}header{border-bottom:2px solid #b08a2e;padding-bottom:12px;margin-bottom:16px}h1{font-size:19px;margin:0 0 5px}.sub{font-size:11px;color:#555;margin:0}.meta{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid #bbb;margin-bottom:16px;font-size:9px;color:#444}.stats{display:flex;gap:24px;margin:0 0 16px;padding:12px 14px;background:#f4f0e7;border:1px solid #d5c7a3}.stats strong{font-size:12px}table{width:100%;border-collapse:collapse;font-size:9px;line-height:1.4}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th,td{border:1px solid #aaa;padding:8px 9px;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#eee}.foot{margin-top:10px;padding-top:6px;border-top:1px solid #bbb;color:#666;font-size:8px}";
    const html="<!doctype html><html><head><meta charset='utf-8'><title>"+esc(title)+"</title><style>"+css+"</style></head><body><header><h1>Husaini Mohallah Database</h1><p class='sub'>Marafiq Module · "+esc(title)+"</p></header><div class='meta'><span>"+esc(filterText)+"</span><span>Printed: "+esc(new Date().toLocaleString())+"</span></div><div class='stats'><span><strong>"+records.length+"</strong> Assistance Records</span><span><strong>"+amount(totalAmount)+"</strong> Total Amount</span><span><strong>"+rows.length+"</strong> Report Rows</span></div><table><thead><tr>"+head+"</tr></thead><tbody>"+body+"</tbody></table><footer class='foot'>Marafiq Module · "+esc(title)+" · "+records.length+" source records</footer></body></html>";
    printHtml(title,html);
  }
  async function linkMumin() {
    if(!linkMuminId) return;
    const m=muminById.get(String(linkMuminId));
    if(!m) return;
    setSavingEntry(true);
    try {
      await sbInsert("marafiq_mumin_links",{source_mumin_id:crypto.randomUUID(),mumin_id:m.id,its_no:String(m.its_number||m.its_id||""),match_status:"linked",match_note:"Linked from Marafiq Module",linked_at:new Date().toISOString()});
      await load(); setLinkMuminId(""); setLinkMuminSearch(""); setShowLinkMumin(false); setError("");
    } catch(e){setError(e.message||"Could not link Mumin.");}
    finally{setSavingEntry(false);}
  }
  async function removeMuminFromMarafiq(m) {
    if (!m || !app.isAdmin) return;
    const its = String(m.its_number || m.its_id || "");
    const confirmed = window.confirm("Remove " + (m.name || "this Mumin") + (its ? " (ITS " + its + ")" : "") + " from Marafiq?\n\nThis only removes the Marafiq link. The Husaini Mumin profile, assistance records, and attached files will not be deleted.");
    if (!confirmed) return;
    setSavingEntry(true);
    try {
      await sbDeleteWhere("marafiq_mumin_links", "mumin_id=eq." + encodeURIComponent(m.id));
      setSelectedMumin(null);
      await load();
      setError("");
    } catch (e) {
      setError(e.message || "Could not remove the Mumin from Marafiq.");
    } finally {
      setSavingEntry(false);
    }
  }
  async function saveAssistance(e) {
    e.preventDefault();
    const m=muminById.get(String(assistanceForm.mumin_id));
    if(!m || !assistanceForm.assistance_type.trim() || !String(assistanceForm.hijri_year||"").trim()){setError("Select a Mumin, assistance type and Hijri year.");return;}
    setSavingEntry(true);
    try {
      await sbInsert("marafiq_assistance_records",{id:crypto.randomUUID(),mumin_id:m.id,its_no:String(m.its_number||m.its_id||""),source_full_name:m.name||"",sabil_no:m.sabil_no||"",assistance_type:assistanceForm.assistance_type,assistance_item:assistanceForm.assistance_item.trim()||null,year:Number(assistanceForm.year),hijri_year:Number(assistanceForm.hijri_year),amount:assistanceForm.amount===""?null:Number(assistanceForm.amount),notes:assistanceForm.notes||null,workflow_status:"Applied",applied_date:(()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");})(),source_created_at:new Date().toISOString()});
      setAssistanceForm({mumin_id:"",assistance_type:"rmm",assistance_item:"",year:new Date().getFullYear(),hijri_year:"1448",amount:"",notes:""});setAssistanceMuminSearch("");setShowAssistanceForm(false);await load();
    } catch(err){setError(err.message||"Could not save assistance record.");}
    finally{setSavingEntry(false);}
  }

  function openWorkflowEditor(record) {
    setWorkflowRecordId(record.id);
    setWorkflowForm({workflow_status:record.workflow_status||"Not Set",applied_date:record.applied_date||"",reviewed_date:record.reviewed_date||"",approved_date:record.approved_date||"",distributed_date:record.distributed_date||"",completed_date:record.completed_date||"",approval_remarks:record.approval_remarks||""});
  }
  function changeWorkflowStatus(nextStatus) {
    const d=new Date(); const today=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
    setWorkflowForm(current=>{
      const next={...current,workflow_status:nextStatus};
      const dateField={"Applied":"applied_date","Under Review":"reviewed_date","Approved":"approved_date","Distributed":"distributed_date","Completed":"completed_date"}[nextStatus];
      if(dateField&&!next[dateField]) next[dateField]=today;
      return next;
    });
  }
  async function saveAssistanceWorkflow(e) {
    e.preventDefault();
    if(!workflowRecordId)return;
    setSavingEntry(true);
    try {
      await sbUpdate("marafiq_assistance_records",workflowRecordId,{...workflowForm,updated_at:new Date().toISOString()});
      setWorkflowRecordId("");
      await load();
    } catch(err) {setError(err.message||"Could not update assistance workflow.");}
    finally {setSavingEntry(false);}
  }
  async function saveSimple(e) {
    e.preventDefault();
    if(!simpleForm.name.trim()){setError("Name is required.");return;}
    setSavingEntry(true);
    try {
      const table=tab==="sectors"?"marafiq_sectors":"marafiq_occupations";
      const payload={id:crypto.randomUUID(),name:simpleForm.name.trim(),source_created_at:new Date().toISOString()};
      if(tab==="sectors") payload.masool=simpleForm.masool.trim()||null;
      await sbInsert(table,payload);setSimpleForm({name:"",masool:""});setShowSimpleForm(false);await load();
    } catch(err){setError(err.message||"Could not save record.");}
    finally{setSavingEntry(false);}
  }
  async function saveAttachedFile(e) {
    e.preventDefault();
    const input=e.currentTarget.elements.namedItem("marafiq-upload");
    const file=input&&input.files&&input.files[0];
    const m=muminById.get(String(fileForm.mumin_id));
    if(!file||!m){setError("Choose a Mumin and a file.");return;}
    setSavingEntry(true);
    try {
      const storagePath=await uploadMarafiqFile(file,m.id);
      await sbInsert("marafiq_files",{id:crypto.randomUUID(),mumin_id:m.id,file_name:file.name,source_file_path:storagePath,storage_path:storagePath,file_type:file.type||"application/octet-stream",file_size:file.size,category:fileForm.category||"general",uploaded_by:app.getUserEmail?app.getUserEmail():"",source_created_at:new Date().toISOString(),migration_status:"copied",migration_note:"Uploaded from Marafiq Module"});
      setFileForm({mumin_id:"",category:"general"});input.value="";await load();
    } catch(err){setError(err.message||"Could not upload attachment.");}
    finally{setSavingEntry(false);}
  }

  async function viewFile(file) {
    var win = window.open("", "_blank");
    if (!win) { setError("Allow pop-ups to open Marafiq files."); return; }
    try { win.location.href = await getMarafiqFileUrl(file); }
    catch (e) { try { win.close(); } catch (_e) {} setError(e.message || "Could not open the Marafiq file."); }
  }

  async function downloadFile(file) {
    try { await downloadMarafiqFile(file); }
    catch (e) { setError(e.message || "Could not download the Marafiq file."); }
  }

  return <div>
    <div className="page-hdr" style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}>
      <div><div className="page-title">Marafiq Module</div><div className="page-sub">Marafiq assistance and operational records · Mumin profiles are read from Husaini Mumin Data</div></div>
      <button className="btn btn-ghost btn-sm" onClick={load}>↻ Refresh</button>
    </div>
    {error&&<div className="err-banner" role="alert">{error}</div>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:12,marginBottom:20}}>
      {[["Mumin links",marafiqMuminIds.length],["Assistance",total("assistance")],["Sectors",total("sectors")],["Occupations",total("occupations")],["Files",total("files")],["Activity",total("activity")]].map(([label,value])=><div className="card" key={label} style={{padding:16}}><div style={{fontSize:11,color:"#8b929e"}}>{label}</div><div style={{fontSize:25,fontWeight:700,color:"#e2d9c9",marginTop:5}}>{loading?"…":value}</div></div>)}
    </div>
    <div className="card" style={{padding:12,marginBottom:16,display:"flex",gap:8,flexWrap:"wrap"}}>
      {TABS.map(([id,label])=><button key={id} className={"btn btn-sm "+(tab===id?"btn-primary":"btn-ghost")} onClick={()=>{setTab(id);setSearch("");}}>{label}</button>)}
    </div>
    {tab==="reports"&&<section className="marafiq-report-centre card">
      <div className="marafiq-report-heading"><div><h3>Marafiq Report Centre</h3><p>Generate printable, filter-based assistance reports using live Marafiq records.</p></div><span className="marafiq-year-chip">Current Module Year · 1448H</span></div>
      <div className="marafiq-report-filters">
        <label>Report Type<select value={reportFilters.reportType} onChange={e=>setReportFilters(f=>({...f,reportType:e.target.value}))}><option value="assistance_register">Assistance Register</option><option value="rmm">RMM Assistance</option><option value="kaffaf">Kaffaf Assistance</option><option value="muvasaat">Muvasaat Assistance</option><option value="sector_assistance">Sector-wise Assistance</option><option value="mumin_history">Individual Mumin History</option><option value="hijri_summary">Hijri Year Summary</option><option value="workflow_summary">Workflow Status Summary</option></select></label>
        <label>Hijri Year<select value={reportFilters.hijriYear} onChange={e=>setReportFilters(f=>({...f,hijriYear:e.target.value}))}><option value="">All Hijri Years</option>{hijriYearOptions.map(y=><option key={y} value={String(y)}>{y} AH</option>)}</select></label>
        <label>Category<select disabled={["rmm","kaffaf","muvasaat"].includes(reportFilters.reportType)} value={reportFilters.category} onChange={e=>setReportFilters(f=>({...f,category:e.target.value}))}><option value="">All Categories</option><option value="rmm">RMM</option><option value="kaffaf">Kaffaf</option><option value="muvasaat">Muvasaat</option><option value="other">Other</option></select></label>
        <label>Workflow Status<select value={reportFilters.workflowStatus} onChange={e=>setReportFilters(f=>({...f,workflowStatus:e.target.value}))}><option value="">All Statuses</option>{["Not Set","Applied","Under Review","Approved","Distributed","Completed"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
        <label className="marafiq-report-mumin">Mumin<select value={reportFilters.muminId} onChange={e=>setReportFilters(f=>({...f,muminId:e.target.value}))}><option value="">All Mumineen</option>{muminRows.slice().sort((a,b)=>String(a.name||"").localeCompare(String(b.name||""))).map(m=><option key={m.id} value={m.id}>{m.name} · ITS {m.its_number||m.its_id||"—"}</option>)}</select></label>
      </div>
      <div className="marafiq-report-summary">
        <div><span>Matching Assistance</span><strong>{getMarafiqReportRows().length}</strong></div>
        <div><span>Total Amount</span><strong>{getMarafiqReportRows().reduce((sum,r)=>sum+Number(r.amount||0),0).toLocaleString("en-IN",{maximumFractionDigits:2})}</strong></div>
        <div><span>Report Rows</span><strong>{reportFilters.reportType==="sector_assistance"?new Set(getMarafiqReportRows().map(r=>String(linked(r.mumin_id)?.area_sector||"Not assigned"))).size:reportFilters.reportType==="hijri_summary"?new Set(getMarafiqReportRows().map(r=>String(r.hijri_year||"Not recorded")+"|"+assistanceCategory(r.assistance_type))).size:reportFilters.reportType==="workflow_summary"?new Set(getMarafiqReportRows().map(r=>r.workflow_status||"Not Set")).size:getMarafiqReportRows().length}</strong></div>
      </div>
      <div className="marafiq-report-actions"><button className="btn btn-ghost btn-sm" onClick={()=>setReportFilters({reportType:"assistance_register",hijriYear:"",category:"",workflowStatus:"",muminId:""})}>Reset Filters</button><button className="btn btn-ghost" onClick={downloadMarafiqReportXls}>Download .xls</button><button className="btn btn-primary" onClick={printMarafiqReport}>Generate Report / Print</button></div>
      <p className="marafiq-report-note">Reports use the currently loaded Marafiq records. Financial totals include only amounts entered in Assistance records; blank amounts count as zero.</p>
    </section>}
    {tab==="overview"&&<div className="marafiq-dashboard">
      <div className="marafiq-dashboard-heading">
        <div><h3>Marafiq Dashboard</h3><p>Live summary of linked Mumineen, assistance, sectors and recent activity.</p></div>
        <span className="marafiq-year-chip">Hijri Year · 1448H</span>
      </div>
      <div className="marafiq-dashboard-stats">
        <div className="marafiq-stat"><span>Linked Mumineen</span><strong>{loading?"…":muminRows.length}</strong><small>Husaini Mumin profiles linked to Marafiq</small></div>
        <div className="marafiq-stat"><span>Assistance Records</span><strong>{loading?"…":total("assistance")}</strong><small>All recorded assistance entries</small></div>
        <div className="marafiq-stat"><span>1448H Assistance</span><strong>{loading?"…":(data.assistance||[]).filter(r=>Number(r.hijri_year)===1448).length}</strong><small>Entries assigned to the current module year</small></div>
        <div className="marafiq-stat"><span>Sectors</span><strong>{loading?"…":total("sectors")}</strong><small>Configured Marafiq sectors</small></div>
        <div className="marafiq-stat"><span>Attached Files</span><strong>{loading?"…":total("files")}</strong><small>File metadata records</small></div>
      </div>
      <div className="marafiq-dashboard-grid">
        <section className="marafiq-dashboard-panel">
          <h4>Assistance by Category</h4>
          {["rmm","kaffaf","muvasaat","other"].map(key=>{const count=(data.assistance||[]).filter(r=>assistanceCategory(r.assistance_type)===key).length;const label=key==="rmm"?"RMM":key==="kaffaf"?"Kaffaf":key==="muvasaat"?"Muvasaat":"Other";const pct=total("assistance")?Math.round(count/total("assistance")*100):0;return <div className="marafiq-breakdown-row" key={key}><div><span>{label}</span><strong>{count}</strong></div><div className="marafiq-breakdown-track"><i style={{width:pct+"%"}}/></div></div>;})}
        </section>
        <section className="marafiq-dashboard-panel">
          <h4>Sector-wise Mumineen</h4>
          {(()=>{const counts=muminRows.reduce((acc,m)=>{const key=String(m.area_sector||"Not assigned").trim()||"Not assigned";acc[key]=(acc[key]||0)+1;return acc;},{});const entries=Object.entries(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));return entries.length?entries.map(([name,count])=><div className="marafiq-sector-row" key={name}><span>{name}</span><strong>{count}</strong></div>):<p className="marafiq-empty">No linked Mumineen yet.</p>;})()}
        </section>
      </div>
      <section className="marafiq-dashboard-panel marafiq-recent-panel">
        <div className="marafiq-panel-heading"><h4>Recent Activity</h4><span>{Math.min(8,total("activity"))} latest entries</span></div>
        {(data.activity||[]).slice().sort((a,b)=>new Date(b.source_created_at||0)-new Date(a.source_created_at||0)).slice(0,8).length? (data.activity||[]).slice().sort((a,b)=>new Date(b.source_created_at||0)-new Date(a.source_created_at||0)).slice(0,8).map(item=><div className="marafiq-activity-row" key={item.id}><div><strong>{fmt(item.action)}</strong><span>{linked(item.mumin_id)?.name||"Marafiq record"}{item.performed_by?" · "+item.performed_by:""}</span></div><time>{date(item.source_created_at)}</time></div>):<p className="marafiq-empty">No activity has been recorded yet.</p>}
      </section>
    </div>}
    {selectedMumin&&tab==="mumineen"&&<div className="card marafiq-profile-print-area" style={{padding:20,marginTop:16}}>
      <div className="marafiq-print-heading"><h2>Mumin Profile — {selectedMumin.name}</h2><p>Husaini Mohallah · Printed {new Date().toLocaleString()}</p></div>
      <div className="marafiq-actions no-print"><button className="btn btn-ghost btn-sm" onClick={()=>printMarafiq("profile")}>Print Mumin Profile</button>{app.isAdmin&&<button className="btn btn-ghost btn-sm" style={{color:"#fca5a5",borderColor:"rgba(248,113,113,.35)"}} disabled={savingEntry} onClick={()=>removeMuminFromMarafiq(selectedMumin)}>{savingEntry?"Please wait…":"Remove from Marafiq"}</button>}</div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          {selectedPhotoUrl&&<img src={selectedPhotoUrl} alt="" style={{width:76,height:76,objectFit:"cover",borderRadius:12}} />}
          <div><h3 style={{margin:"0 0 5px",color:"#e2d9c9"}}>{selectedMumin.name||"Mumin Profile"}</h3><div style={{color:"#9ca3af",fontSize:12}}>ITS {fmt(selectedMumin.its_number||selectedMumin.its_id)} · Sabil {fmt(selectedMumin.sabil_no)}</div></div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={()=>setSelectedMumin(null)}>Close profile ✕</button>
      </div>
      <h4 style={{color:"#e2d9c9"}}>Mumin Details</h4>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12}}>
        {[
          ["Age",selectedMumin.age],["Gender",selectedMumin.gender],["Date of Birth",selectedMumin.dob],["Status",selectedMumin.status],
          ["Mobile",selectedMumin.phone],["WhatsApp",selectedExtendedProfile?.whatsapp],["Email",selectedMumin.email],["Address",selectedMumin.address],
          ["Sector",selectedMumin.area_sector],["City",selectedExtendedProfile?.city],["Vatan",selectedExtendedProfile?.vatan],["Nationality",selectedExtendedProfile?.nationality],
          ["Occupation",selectedExtendedProfile?.occupation],["Sub-occupation",selectedExtendedProfile?.subOccupation],["Qualification",selectedExtendedProfile?.qualification],["Languages",selectedExtendedProfile?.languages],
          ["Hunars",selectedExtendedProfile?.hunars],["Marital Status",selectedExtendedProfile?.maritalStatus],["Blood Group",selectedExtendedProfile?.bloodGroup],["Misaq",selectedExtendedProfile?.misaq],
          ["Ashara Mubaraka",selectedExtendedProfile?.asharaMubaraka],["Housing",selectedExtendedProfile?.housing],["Type of House",selectedExtendedProfile?.typeOfHouse],["School / Institute",selectedMumin.school_institute]
        ].map(([label,value])=><div key={label} style={{padding:"9px 11px",background:"rgba(255,255,255,.035)",borderRadius:8}}><div style={{fontSize:11,color:"#9ca3af",marginBottom:4}}>{label}</div><div style={{fontSize:13,color:"#e5e7eb",overflowWrap:"anywhere"}}>{fmt(value)}</div></div>)}
      </div>
      <h4 style={{color:"#e2d9c9",marginTop:22}}>Hijri Year History</h4>
      {Object.keys(selectedHijriHistory).length===0?<div style={{color:"#9ca3af",fontSize:13}}>No Hijri-year history recorded for this Mumin.</div>:
        <div className="marafiq-profile-history-grid">{Object.values(selectedHijriHistory).sort((a,b)=>b.year.localeCompare(a.year,undefined,{numeric:true})).map(item=><div key={item.year+"-"+item.category}><span>{item.year} · {item.category}</span><strong>{item.count} record{item.count===1?"":"s"}</strong><small>Total amount: {item.amount.toLocaleString("en-IN",{maximumFractionDigits:2})}</small></div>)}</div>}
      <h4 style={{color:"#e2d9c9",marginTop:22}}>Marafiq Assistance History ({selectedAssistance.length})</h4>
      {selectedAssistance.length===0?<div style={{color:"#9ca3af",fontSize:13}}>No assistance records for this Mumin.</div>:
        <div style={{overflowX:"auto"}}><table style={{width:"100%",fontSize:12,borderCollapse:"collapse"}}><thead><tr>{["Type","Item / Support","Hijri Year","Status","Amount","Notes","Date"].map(h=><th key={h} style={{textAlign:"left",padding:9,color:"#9ca3af"}}>{h}</th>)}</tr></thead><tbody>{selectedAssistance.map(record=><tr key={record.id}><td style={{padding:9}}>{fmt(record.assistance_type)}</td><td>{assistanceItem(record)}</td><td>{record.hijri_year?record.hijri_year+" AH":"Not recorded"}</td><td><span className={"marafiq-status marafiq-status-"+String(record.workflow_status||"not-set").toLowerCase().replace(/[^a-z]+/g,"-")}>{fmt(record.workflow_status||"Not Set")}</span></td><td>{record.amount==null?"—":Number(record.amount).toLocaleString()}</td><td>{record.notes&&record.notes!==record.assistance_item?fmt(record.notes):"—"}</td><td>{date(record.source_created_at)}</td></tr>)}</tbody></table></div>}
      <h4 style={{color:"#e2d9c9",marginTop:22}}>Attached Files ({selectedFiles.length})</h4>
      {selectedFiles.length===0?<div style={{color:"#9ca3af",fontSize:13}}>No files attached to this Mumin.</div>:
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:10}}>
          {selectedFiles.map(file=><div key={file.id} style={{padding:12,border:"1px solid rgba(255,255,255,.09)",borderRadius:10,display:"flex",justifyContent:"space-between",gap:10,alignItems:"center"}}>
            <div style={{minWidth:0}}><div style={{fontSize:13,color:"#e5e7eb",overflowWrap:"anywhere"}}>{fmt(file.file_name)}</div><div style={{fontSize:11,color:"#9ca3af",marginTop:4}}>{fmt(file.category)} · {file.file_size?Math.round(file.file_size/1024)+" KB":"—"}</div></div>
            <div style={{display:"flex",gap:6,flexShrink:0}}><button className="btn btn-ghost btn-sm" onClick={()=>viewFile(file)}>View</button><button className="btn btn-ghost btn-sm" onClick={()=>downloadFile(file)}>↓</button></div>
          </div>)}
        </div>}
      <h4 style={{color:"#e2d9c9",marginTop:22}}>Activity Timeline ({selectedMuminActivity.length})</h4>
      {selectedMuminActivity.length===0?<div style={{color:"#9ca3af",fontSize:13}}>No activity entries are linked to this Mumin.</div>:
        <div className="marafiq-profile-timeline">{selectedMuminActivity.map(item=><div key={item.id}><div><strong>{fmt(item.action)}</strong><time>{date(item.source_created_at)}</time></div><p>{typeof item.details==="string"?item.details:JSON.stringify(item.details||{})}</p>{item.performed_by&&<small>By {item.performed_by}</small>}</div>)}</div>}
      <div style={{marginTop:12,fontSize:11,color:"#9ca3af"}}>Profile information is read-only and sourced from Husaini Mumin Data. Attached files are opened securely from the private Marafiq storage bucket.</div>
    </div>}
    {tab==="mumineen"&&<div className="card marafiq-list-print-area" style={{padding:16}}>
      <div className="marafiq-print-heading"><h2>Marafiq Mumineen</h2><p>Husaini Mohallah · Printed {new Date().toLocaleString()}</p></div>
      {canEdit&&<div className="marafiq-actions no-print"><button className="btn btn-primary btn-sm" onClick={()=>app.openModal("mumin","add")}>+ Add New Mumin</button><span className="marafiq-hint">After saving, click Refresh, then use “Link Existing Mumin” to add the new profile to this module.</span><button className="btn btn-ghost btn-sm" onClick={()=>setShowLinkMumin(v=>!v)}>Link Existing Mumin</button></div>}<div className="marafiq-actions no-print"><button className="btn btn-gold btn-sm" onClick={()=>printMarafiq("list")}>Print Mumineen</button></div>
      {showLinkMumin&&<div className="marafiq-entry-panel no-print"><label>Search Mumin to link<input value={linkMuminSearch} onChange={e=>setLinkMuminSearch(e.target.value)} placeholder="Search name, ITS or Sabil number…"/></label><label>Matching Mumineen<select value={linkMuminId} onChange={e=>setLinkMuminId(e.target.value)}><option value="">Choose Mumin to link…</option>{linkMuminOptions.map(m=><option key={m.id} value={m.id}>{m.name} · ITS {m.its_number||m.its_id||"—"}</option>)}</select></label><button className="btn btn-primary btn-sm" disabled={savingEntry||!linkMuminId} onClick={linkMumin}>{savingEntry?"Linking…":"Link to Marafiq"}</button></div>}
      <div style={{display:"flex",gap:12,justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",marginBottom:14}}>
        <strong style={{color:"#e2d9c9"}}>Marafiq Mumineen ({filtered.length})</strong>
        <input className="no-print" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, ITS or Sabil…" style={{maxWidth:280}} />
      </div>
      {loading?<div style={{padding:24,color:"#9ca3af"}}>Loading Mumineen…</div>:filtered.length===0?<div style={{padding:24,color:"#9ca3af"}}>No linked Mumineen found.</div>:
      <div style={{overflowX:"auto"}}><table style={{width:"100%",fontSize:12,borderCollapse:"collapse",minWidth:650}}><thead><tr>{["Name","ITS No.","Sabil No.","Phone","Sector","Status","Files"].map(h=><th key={h} style={{textAlign:"left",padding:10,color:"#9ca3af",borderBottom:"1px solid rgba(255,255,255,.1)"}}>{h}</th>)}</tr></thead>
      <tbody>{filtered.map(m=><tr key={m.id} onClick={()=>setSelectedMumin(m)} style={{borderBottom:"1px solid rgba(255,255,255,.05)",cursor:"pointer"}}>
        <td style={{padding:10,color:"#e2d9c9",fontWeight:600}}><button type="button" className="btn btn-ghost btn-sm" onClick={()=>setSelectedMumin(m)} aria-label={"Open profile for "+(m.name||"Mumin")} style={{padding:"4px 6px",textAlign:"left",fontWeight:700}}>{m.name||"View profile"}</button></td><td>{fmt(m.its_number||m.its_id)}</td><td>{fmt(m.sabil_no)}</td><td>{fmt(m.phone)}</td><td>{fmt(m.area_sector)}</td><td>{fmt(m.status)}</td><td>{(data.files||[]).filter(file=>String(file.mumin_id)===String(m.id)).length}</td>
      </tr>)}</tbody></table></div>}
    </div>}

    {tab==="reconciliation"&&<div className="card" style={{padding:20}}>
      <h3 style={{marginTop:0}}>Mumin reconciliation</h3>
      <p style={{color:"#9ca3af"}}>Assistance records without a resolved Husaini Mumin profile are retained; no profile is created automatically.</p>
      {(data.assistance||[]).filter(r=>!r.mumin_id).map(r=><div key={r.id} style={{padding:"10px 0",borderTop:"1px solid rgba(255,255,255,.06)"}}><strong>{fmt(r.source_full_name)}</strong><span style={{color:"#9ca3af",marginLeft:12}}>ITS {fmt(r.its_no)} · Sabil {fmt(r.sabil_no)}</span></div>)}
      {(data.assistance||[]).every(r=>r.mumin_id)&&<div style={{color:"#34d399"}}>All assistance records are linked to a Husaini Mumin profile.</div>}
    </div>}
    {TABLES[tab]&&<div className="card marafiq-table-print-area" style={{padding:16}}>
      <div className="marafiq-print-heading"><h2>Marafiq {tab.charAt(0).toUpperCase()+tab.slice(1)}</h2><p>Husaini Mohallah · Printed {new Date().toLocaleString()}</p></div>
      <div className="marafiq-actions no-print">
        {canEdit&&tab==="assistance"&&<button className="btn btn-primary btn-sm" onClick={()=>setShowAssistanceForm(v=>!v)}>+ Add Assistance</button>}
        {canEdit&&(tab==="sectors"||tab==="occupations")&&<button className="btn btn-primary btn-sm" onClick={()=>setShowSimpleForm(v=>!v)}>+ Add {tab==="sectors"?"Sector":"Occupation"}</button>}
        {canEdit&&tab==="files"&&<button className="btn btn-primary btn-sm" onClick={()=>setShowSimpleForm(v=>!v)}>+ Upload Attachment</button>}
        <button className="btn btn-ghost btn-sm" onClick={()=>printMarafiq("table")}>Print {tab}</button>
      </div>
      {workflowRecordId&&tab==="assistance"&&<form className="marafiq-entry-panel marafiq-workflow-form no-print" onSubmit={saveAssistanceWorkflow}>
        <div className="marafiq-workflow-title"><strong>Update Assistance Workflow</strong><span>{(()=>{const r=(data.assistance||[]).find(x=>String(x.id)===String(workflowRecordId));return r?(linked(r.mumin_id)?.name||r.source_full_name||"Assistance record")+(r.its_no?" · ITS "+r.its_no:""):"Selected assistance record";})()}</span></div>
        <label>Workflow Status<select value={workflowForm.workflow_status} onChange={e=>changeWorkflowStatus(e.target.value)}>{["Not Set","Applied","Under Review","Approved","Distributed","Completed"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
        <label>Application Date<input type="date" value={workflowForm.applied_date} onChange={e=>setWorkflowForm(f=>({...f,applied_date:e.target.value}))}/></label>
        <label>Review Date<input type="date" value={workflowForm.reviewed_date} onChange={e=>setWorkflowForm(f=>({...f,reviewed_date:e.target.value}))}/></label>
        <label>Approval Date<input type="date" value={workflowForm.approved_date} onChange={e=>setWorkflowForm(f=>({...f,approved_date:e.target.value}))}/></label>
        <label>Distribution Date<input type="date" value={workflowForm.distributed_date} onChange={e=>setWorkflowForm(f=>({...f,distributed_date:e.target.value}))}/></label>
        <label>Completion Date<input type="date" value={workflowForm.completed_date} onChange={e=>setWorkflowForm(f=>({...f,completed_date:e.target.value}))}/></label>
        <label className="marafiq-wide">Approval / Review Remarks<textarea value={workflowForm.approval_remarks} onChange={e=>setWorkflowForm(f=>({...f,approval_remarks:e.target.value}))} placeholder="Record decision, approval notes or follow-up details…"/></label>
        <div className="marafiq-workflow-actions"><button className="btn btn-primary btn-sm" disabled={savingEntry}>{savingEntry?"Saving…":"Save Workflow"}</button><button type="button" className="btn btn-ghost btn-sm" onClick={()=>setWorkflowRecordId("")}>Cancel</button></div>
      </form>}
      {showAssistanceForm&&tab==="assistance"&&<form className="marafiq-entry-panel no-print" onSubmit={saveAssistance}><label>Search Mumin<input value={assistanceMuminSearch} onChange={e=>setAssistanceMuminSearch(e.target.value)} placeholder="Search name, ITS or Sabil number…"/></label><label>Matching Mumineen<select required value={assistanceForm.mumin_id} onChange={e=>setAssistanceForm(f=>({...f,mumin_id:e.target.value}))}><option value="">Choose Mumin…</option>{assistanceMuminOptions.map(m=><option key={m.id} value={m.id}>{m.name} · ITS {m.its_number||m.its_id||"—"}</option>)}</select></label><label>Assistance Type<select required value={assistanceForm.assistance_type} onChange={e=>setAssistanceForm(f=>({...f,assistance_type:e.target.value}))}><option value="kaffaf">Kaffaf</option><option value="tanzeem-muvasaat">Tanzeem Muvasaat</option><option value="rmm">Rafe’ Mustawaa Ma’ishat al-Mumineen (RMM)</option></select></label><label>Item / Support<input value={assistanceForm.assistance_item} onChange={e=>setAssistanceForm(f=>({...f,assistance_item:e.target.value}))} placeholder="e.g. Washing Machine, Refrigerator, Sewing Machine"/></label><label>Hijri Year<input type="number" min="1300" max="1600" required placeholder="e.g. 1448" value={assistanceForm.hijri_year} onChange={e=>setAssistanceForm(f=>({...f,hijri_year:e.target.value}))}/></label><label>Amount<input type="number" min="0" step="0.01" value={assistanceForm.amount} onChange={e=>setAssistanceForm(f=>({...f,amount:e.target.value}))}/></label><label className="marafiq-wide">Notes<textarea value={assistanceForm.notes} onChange={e=>setAssistanceForm(f=>({...f,notes:e.target.value}))}/></label><button className="btn btn-primary btn-sm" disabled={savingEntry}>{savingEntry?"Saving…":"Save Assistance"}</button></form>}
      {showSimpleForm&&(tab==="sectors"||tab==="occupations")&&<form className="marafiq-entry-panel no-print" onSubmit={saveSimple}><label>{tab==="sectors"?"Sector Name":"Occupation Name"}<input required value={simpleForm.name} onChange={e=>setSimpleForm(f=>({...f,name:e.target.value}))}/></label>{tab==="sectors"&&<label>Masool<input value={simpleForm.masool} onChange={e=>setSimpleForm(f=>({...f,masool:e.target.value}))}/></label>}<button className="btn btn-primary btn-sm" disabled={savingEntry}>{savingEntry?"Saving…":"Save"}</button></form>}
      {showSimpleForm&&tab==="files"&&<form className="marafiq-entry-panel no-print" onSubmit={saveAttachedFile}><label>Mumin<select required value={fileForm.mumin_id} onChange={e=>setFileForm(f=>({...f,mumin_id:e.target.value}))}><option value="">Select Mumin…</option>{muminRows.map(m=><option key={m.id} value={m.id}>{m.name} · ITS {m.its_number||m.its_id||"—"}</option>)}</select></label><label>Category<select value={fileForm.category} onChange={e=>setFileForm(f=>({...f,category:e.target.value}))}><option value="general">General</option><option value="identity">Identity</option><option value="assistance">Assistance</option><option value="medical">Medical</option><option value="other">Other</option></select></label><label className="marafiq-wide">File<input name="marafiq-upload" type="file" required/></label><button className="btn btn-primary btn-sm" disabled={savingEntry}>{savingEntry?"Uploading…":"Upload & Save"}</button></form>}
      {tab==="assistance"&&<div className="marafiq-actions no-print" style={{margin:"12px 0",display:"flex",gap:10,flexWrap:"wrap",alignItems:"end"}}>
        <label>Hijri Year<select value={assistanceFilters.hijriYear} onChange={e=>setAssistanceFilters(f=>({...f,hijriYear:e.target.value}))}><option value="">All Hijri Years</option>{hijriYearOptions.map(y=><option key={y} value={String(y)}>{y} AH</option>)}<option value="__unset">Hijri year not recorded</option></select></label>
        <label>Assistance Category<select value={assistanceFilters.category} onChange={e=>setAssistanceFilters(f=>({...f,category:e.target.value}))}><option value="">All Categories</option><option value="rmm">RMM</option><option value="kaffaf">Kaffaf</option><option value="muvasaat">Muvasaat</option><option value="other">Other</option></select></label>
        <label>Workflow Status<select value={assistanceFilters.workflowStatus} onChange={e=>setAssistanceFilters(f=>({...f,workflowStatus:e.target.value}))}><option value="">All Workflow Statuses</option>{["Not Set","Applied","Under Review","Approved","Distributed","Completed"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
        <button type="button" className="btn btn-ghost btn-sm" onClick={()=>setAssistanceFilters({hijriYear:"",category:"",workflowStatus:""})}>Clear filters</button>
      </div>}
      <div style={{display:"flex",gap:12,justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",marginBottom:14}}>
        <strong style={{color:"#e2d9c9",textTransform:"capitalize"}}>{tab} ({displayedRows.length})</strong>
        <input className="no-print" value={search} onChange={e=>setSearch(e.target.value)} placeholder={"Search "+tab+"…"} style={{maxWidth:280}} />
      </div>
      {loading?<div style={{padding:24,color:"#9ca3af"}}>Loading Marafiq records…</div>:displayedRows.length===0?<div style={{padding:24,color:"#9ca3af"}}>No records found.</div>:
      <div style={{overflowX:"auto"}}><table style={{width:"100%",fontSize:12,borderCollapse:"collapse",minWidth:650}}><thead><tr>{(tab==="assistance"?["Mumin","ITS","Sabil","Type","Item / Support","Hijri Year","Workflow Status","Amount","Notes","Date","Actions"]:tab==="sectors"?["Sector","Masool","Created"]:tab==="occupations"?["Occupation","Created"]:tab==="files"?["File","Category","Type","Size","Copy status","Actions"]:["Action","Performed by","Mumin","Date"]).map(h=><th key={h} style={{textAlign:"left",padding:10,color:"#9ca3af",borderBottom:"1px solid rgba(255,255,255,.1)"}}>{h}</th>)}</tr></thead>
      <tbody>{displayedRows.map(row=><tr key={row.id} style={{borderBottom:"1px solid rgba(255,255,255,.05)"}}>
        {tab==="assistance"&&<><td style={{padding:10}}>{linked(row.mumin_id)?.name||row.source_full_name||"Unlinked"}</td><td>{fmt(row.its_no)}</td><td>{fmt(row.sabil_no)}</td><td>{fmt(row.assistance_type)}</td><td>{assistanceItem(row)}</td><td>{row.hijri_year?fmt(row.hijri_year)+" AH":"Not set"}</td><td><span className={"marafiq-status marafiq-status-"+String(row.workflow_status||"not-set").toLowerCase().replace(/[^a-z]+/g,"-")}>{row.workflow_status||"Not Set"}</span></td><td>{row.amount==null?"—":Number(row.amount).toLocaleString()}</td><td>{row.notes&&row.notes!==row.assistance_item?fmt(row.notes):"—"}</td><td>{date(row.source_created_at)}</td><td><button className="btn btn-ghost btn-sm no-print" onClick={()=>openWorkflowEditor(row)} disabled={!canEdit}>Update Workflow</button></td></>}
        {tab==="sectors"&&<><td style={{padding:10}}>{fmt(row.name)}</td><td>{fmt(row.masool)}</td><td>{date(row.source_created_at)}</td></>}
        {tab==="occupations"&&<><td style={{padding:10}}>{fmt(row.name)}</td><td>{date(row.source_created_at)}</td></>}
        {tab==="files"&&<><td style={{padding:10}}>{fmt(row.file_name)}</td><td>{fmt(row.category)}</td><td>{fmt(row.file_type)}</td><td>{row.file_size?Math.round(row.file_size/1024)+" KB":"—"}</td><td>{fmt(row.migration_status)}</td><td style={{whiteSpace:"nowrap"}}>{row.storage_path ? <><button className="btn btn-ghost btn-sm" onClick={()=>viewFile(row)}>View</button> <button className="btn btn-ghost btn-sm" onClick={()=>downloadFile(row)}>Download</button></> : <span style={{color:"#9ca3af"}}>No stored file</span>}</td></>}
        {tab==="activity"&&<><td style={{padding:10}}>{fmt(row.action)}</td><td>{fmt(row.performed_by)}</td><td>{linked(row.mumin_id)?.name||"—"}</td><td>{date(row.source_created_at)}</td></>}
      </tr>)}</tbody></table></div>}
    </div>}
  </div>;
}
