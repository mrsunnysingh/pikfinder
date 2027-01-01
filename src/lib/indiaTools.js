export const kits={
  exam:{path:'/exam-form-kit',name:'Exam Photo & Signature Kit',price:19,desc:'Prepare exact-size JPEGs and a 35 × 45 mm passport photo print sheet for exam and government forms.'},
  resume:{path:'/ats-resume-maker',name:'ATS Resume Maker',price:49,desc:'Build a single-column, selectable-text English resume with job-specific sections and a PDF download.'},
  batch:{path:'/bulk-certificates-id-cards',name:'Bulk Certificates & ID Cards',price:199,desc:'Turn an Excel roster into a print-ready PDF of certificates or ID cards for up to 100 people.'}
};
export const roles={
  'Software developer':['Technical skills','Projects','Internships','Education'],
  'Sales associate':['Sales experience','Achievements','Skills','Education'],
  'Accountant':['Accounting skills','Work experience','Education','Certifications'],
  'Graduate trainee':['Education','Projects','Internships','Skills']
};
export function validateKit(key,d){
  if(!d||!Object.hasOwn(kits,key))throw Error('Choose a tool.');
  const field=(v,n,required=true)=>{
    if(typeof v!=='string'||(required&&!v.trim())||v.length>n||/[^\x20-\x7e\n]/.test(v))throw Error('Use English text and standard punctuation within the field limits.');
  };
  if(key==='exam'){
    for(const img of [d.photo,d.signature,d.print])if(typeof img!=='string'||!img.startsWith('/9j/')||img.length>1000000)throw Error('Choose valid photo and signature files.');
  }else if(key==='resume'){
    if(!d.name?.trim()||!d.contact?.trim())throw Error('Enter your full name and contact details before checkout.');
    field(d.name,64);field(d.contact,95);field(d.role,40);
    if(!Object.hasOwn(roles,d.role))throw Error('Select a role.');
    field(d.summary,350,false);
    for(const k of roles[d.role])field(d[k],850,false);
    if(!roles[d.role].some(k=>d[k].trim()))throw Error('Complete at least one resume section.');
  }else{
    if(!d.org?.trim()||!d.event?.trim())throw Error('Enter the organisation and course or event before checkout.');
    field(d.org,65);field(d.event,70);
    if(!['Certificate','ID card'].includes(d.type)||!Array.isArray(d.rows)||!d.rows.length||d.rows.length>100)throw Error('Use 1 to 100 rows per batch.');
    for(const row of d.rows){field(row.name,60);field(row.id,30,d.type==='ID card');field(row.detail,65,false)}
  }
}
