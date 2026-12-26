export const portfolio='https://www.sunnyrajput.online/';
export const founder='Sunny Kumar Singh';
export const title='About PikFinder | Sunny Kumar Singh, Founder';
export const description='Meet Sunny Kumar Singh, the developer behind PikFinder. Explore the workspace for stock media, graphic design, PDF editing and Zoho document automation.';
export const story='A client approves a photo. Then they need a website banner, a square post and a PDF proposal by Friday. PikFinder brings the tools for those revisions into one creative workspace.';
export const bio='Based in Chandigarh, India, Sunny builds Zoho CRM and Creator apps, writes Deluge automations and develops WordPress websites. His work includes UHub, a custom CRM dashboard that shows each team member the targets and tasks relevant to their role.';
export const approach='That same idea shapes PikFinder. A designer can prepare the campaign images, a client can review the work, and a sales team can turn a Zoho deal into a branded quote.';
export const products=[
  ['/search','Stock media','Find a photo, video or icon. Check the source and usage rights before you publish.'],
  ['/studio','PikFinder Studio','Turn a photo into a campaign. Set the canvas size, add your typography and export a finished design.'],
  ['/pdf-editor','PDF Editor','Add notes, fill forms or sign a proposal. Download an updated copy for your client.'],
  ['/community','PikCircle','Share a work in progress, ask a specific design question and discover other creators.'],
  ['/pikfinder-for-zoho','PikFinder for Zoho','Bring deal details into a branded quote and save your team a round of copying and pasting.']
];
export const aboutGraph={
  '@context':'https://schema.org','@type':'AboutPage','@id':'https://www.pikfinder.com/about#page',
  url:'https://www.pikfinder.com/about',name:title,description,
  mainEntity:{'@type':'Organization','@id':'https://www.pikfinder.com/#organization',name:'PikFinder',url:'https://www.pikfinder.com/',
    founder:{'@type':'Person','@id':'https://www.pikfinder.com/about#founder',name:founder,url:portfolio,jobTitle:'Founder and developer',knowsAbout:['Zoho CRM','Zoho Creator','Deluge','WordPress']}}
};
